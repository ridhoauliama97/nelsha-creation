<?php

namespace App\Http\Controllers;

use App\Models\BankAccount;
use App\Models\Customer;
use App\Models\Product;
use App\Models\Setting;
use App\Models\Transaction;
use App\Models\TransactionDetail;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Inertia\Inertia;
use Inertia\Response;

class StoreCheckoutController extends Controller
{
    /**
     * Session cart structure: ['store_cart' => [product_id => ['qty' => n]]]
     */
    private function cartCount(): int
    {
        return count(session()->get('store_cart', []));
    }

    /**
     * Display the cart page.
     */
    public function cartIndex(): Response
    {
        [$items, $subtotal] = $this->resolveCartItems();

        return Inertia::render('Store/Cart', [
            'cartItems' => $items,
            'subtotal' => $subtotal,
        ]);
    }

    /**
     * Display the checkout page.
     */
    public function index(): Response
    {
        [$items, $subtotal] = $this->resolveCartItems();

        if (empty($items)) {
            return redirect()->route('store.cart.index');
        }

        $banks = BankAccount::active()->ordered()->get([
            'id', 'bank_name', 'account_number', 'account_name', 'logo_url',
        ]);

        // Get store WhatsApp number for payment proof
        $waNumber = Setting::get('store_whatsapp_number', '');

        return Inertia::render('Store/Checkout', [
            'cartItems' => $items,
            'subtotal' => $subtotal,
            'banks' => $banks,
            'waNumber' => $waNumber,
        ]);
    }

    /**
     * Add item to cart, capped at the product's global stock.
     */
    public function addToCart(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'product_id' => 'required|exists:products,id',
            'qty' => 'required|integer|min:1|max:999',
        ]);

        $product = Product::published()->findOrFail($validated['product_id']);

        // Composite products are kits assembled in-store; the online store flow
        // decrements a single product's stock, so they are kept off the store.
        if ($product->is_composite) {
            abort(404);
        }

        $cart = session()->get('store_cart', []);
        $productId = $product->id;
        $current = (int) ($cart[$productId]['qty'] ?? 0);
        $requested = $current + $validated['qty'];
        $stock = (int) $product->stock;

        if ($stock <= 0) {
            return back()->with('error', trans('store.cart.soldOut'));
        }

        if ($requested > $stock) {
            $qty = max(0, $stock - $current);
            if ($qty === 0) {
                return back()->with('error', trans('store.cart.stockCapped', [
                    'title' => $product->title,
                    'stock' => $stock,
                ]));
            }

            $cart[$productId] = ['qty' => $qty, 'added_at' => now()->toDateTimeString()];
            session()->put('store_cart', $cart);

            return back()->with('warning', trans('store.cart.stockPartial', [
                'title' => $product->title,
                'qty' => $qty,
            ]));
        }

        if ($current > 0) {
            $cart[$productId]['qty'] = $requested;
        } else {
            $cart[$productId] = ['qty' => $validated['qty'], 'added_at' => now()->toDateTimeString()];
        }

        session()->put('store_cart', $cart);

        return back()->with('success', trans('store.cart.added', ['title' => $product->title]));
    }

    /**
     * Set the quantity of a cart item (0 removes it).
     */
    public function updateCart(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'product_id' => 'required|exists:products,id',
            'qty' => 'required|integer|min:0|max:999',
        ]);

        $cart = session()->get('store_cart', []);
        $productId = (int) $validated['product_id'];

        if (! isset($cart[$productId])) {
            return back();
        }

        $product = Product::published()->find($productId);
        $stock = (int) ($product?->stock ?? 0);

        if ($validated['qty'] > $stock) {
            return back()->with('error', trans('store.cart.stockCapped', [
                'title' => $product?->title ?? '#'.$productId,
                'stock' => $stock,
            ]));
        }

        if ($validated['qty'] === 0) {
            unset($cart[$productId]);
        } else {
            $cart[$productId]['qty'] = $validated['qty'];
        }

        session()->put('store_cart', $cart);

        return back();
    }

    /**
     * Remove item from cart.
     */
    public function removeFromCart(int $productId): RedirectResponse
    {
        $cart = session()->get('store_cart', []);
        unset($cart[$productId]);
        session()->put('store_cart', $cart);

        return back();
    }

    /**
     * Clear cart.
     */
    public function clearCart(): RedirectResponse
    {
        session()->forget('store_cart');

        return redirect()->route('store.cart.index');
    }

    /**
     * Process the checkout.
     */
    public function store(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'name' => 'required|string|max:255',
            'email' => 'required|email|max:255',
            'phone' => 'required|string|max:20',
            'address' => 'required|string|max:500',
            'bank_account_id' => 'required|exists:bank_accounts,id',
            'note' => 'nullable|string|max:500',
        ]);

        $cart = session()->get('store_cart', []);

        if (empty($cart)) {
            return redirect()->route('store.cart.index')->with('error', trans('store.cart.emptyCart'));
        }

        $user = auth()->user();

        // Get or create customer: an existing customer record is refreshed with
        // the checkout form so self-service edits are not silently dropped.
        $customer = $user->customer;

        $customerPayload = [
            'name' => $validated['name'],
            'no_telp' => $validated['phone'],
            'address' => $validated['address'],
        ];

        if (! $customer) {
            $customer = Customer::create($customerPayload + ['user_id' => $user->id]);
        } else {
            $customer->update($customerPayload);
        }

        [$items, $subtotal] = $this->resolveCartItems();

        // Stock guard: the counter can be emptied between add and checkout.
        foreach ($items as $item) {
            if ($item['available'] < $item['qty']) {
                return redirect()
                    ->route('store.cart.index')
                    ->with('error', trans('store.cart.stockCapped', [
                        'title' => $item['title'],
                        'stock' => $item['available'],
                    ]));
            }
        }

        $warehouseId = Setting::getInt('setup_warehouse_id', 1);

        $invoice = 'TRX-STORE-'.strtoupper(Str::random(8));
        $bankAccount = BankAccount::findOrFail($validated['bank_account_id']);

        $transaction = DB::transaction(function () use ($user, $customer, $invoice, $subtotal, $items, $warehouseId, $bankAccount, $validated) {
            $transaction = Transaction::create([
                'cashier_id' => $user->id,
                'warehouse_id' => $warehouseId,
                'customer_id' => $customer->id,
                'invoice' => $invoice,
                'cash' => 0,
                'change' => 0,
                'discount' => 0,
                'grand_total' => $subtotal,
                'payment_method' => 'bank_transfer',
                // Mirrors the POS convention: non-cash orders start as `pending`
                // so the admin can confirm payment on the same endpoint.
                'payment_status' => 'pending',
                'order_type' => 'online',
                'status' => 'pending',
                'note' => $validated['note'] ?? null,
                'bank_account_id' => $bankAccount->id,
                'tax_rate' => 0,
                'tax_total' => 0,
            ]);

            // Create transaction details and decrement stock. The inventory model
            // requires both stock writes in the same transaction with lockForUpdate
            // on the affected pivot rows — the same dual-write rule the POS follows.
            foreach ($items as $item) {
                $product = $item['product'];

                TransactionDetail::create([
                    'transaction_id' => $transaction->id,
                    'product_id' => $product->id,
                    'qty' => $item['qty'],
                    'price' => $item['price'],
                ]);

                $filled = $product->warehouses()
                    ->wherePivot('warehouse_id', $warehouseId)
                    ->lockForUpdate()
                    ->first();

                $product->decrement('stock', $item['qty']);

                if ($filled) {
                    $filled->pivot->decrement('stock', $item['qty']);
                }

                $product->increment('sold_count', $item['qty']);
            }

            return $transaction;
        });

        // Clear cart
        session()->forget('store_cart');

        // Redirect to success page with WhatsApp link
        return redirect()->route('store.order.success', ['invoice' => $transaction->invoice]);
    }

    /**
     * Display order success page with WhatsApp payment proof link.
     */
    public function success(string $invoice): Response
    {
        $transaction = Transaction::where('invoice', $invoice)
            ->where('order_type', 'online')
            ->with(['details.product', 'bankAccount', 'customer'])
            ->firstOrFail();

        $waNumber = Setting::get('store_whatsapp_number', '');

        // Build WhatsApp message with everything the admin needs to verify
        $lines = [
            trans('store.waOrderIntro'),
            '',
            trans('store.waOrderInvoice', ['invoice' => $transaction->invoice]),
        ];

        foreach ($transaction->details as $detail) {
            $lines[] = trans('store.waOrderItemLine', [
                'title' => $detail->product?->title,
                'qty' => $detail->qty,
                'total' => number_format((int) $detail->qty * (int) $detail->price, 0, ',', '.'),
            ]);
        }

        $lines[] = '';
        $lines[] = trans('store.waOrderTotal', [
            'total' => number_format((int) $transaction->grand_total, 0, ',', '.'),
        ]);

        if ($transaction->bankAccount) {
            $lines[] = trans('store.waOrderBank', [
                'bank' => $transaction->bankAccount->bank_name,
                'number' => $transaction->bankAccount->account_number,
                'name' => $transaction->bankAccount->account_name,
            ]);
        }

        $lines[] = '';
        $lines[] = trans('store.waOrderClosing');

        $waLink = '';
        if ($waNumber) {
            $cleanNumber = preg_replace('/[^0-9]/', '', $waNumber);
            if (str_starts_with($cleanNumber, '0')) {
                $cleanNumber = '62'.substr($cleanNumber, 1);
            }
            $waLink = "https://wa.me/{$cleanNumber}?text=".urlencode(implode("\n", $lines));
        }

        return Inertia::render('Store/OrderSuccess', [
            'transaction' => $transaction,
            'waLink' => $waLink,
            'waNumber' => $waNumber,
        ]);
    }

    /**
     * Build the store cart payload shared by the cart and checkout pages.
     * Everything that left the catalogue (unpublished/deleted) is dropped, and
     * the caller learns the purchasable state so a stale cart cannot overdraw
     * stock at checkout time.
     *
     * @return array{0: array<int, array<string, mixed>>, 1: int}
     */
    private function resolveCartItems(): array
    {
        $cart = session()->get('store_cart', []);

        $cartItems = [];
        $subtotal = 0;

        foreach ($cart as $productId => $item) {
            $product = Product::published()
                ->where('id', $productId)
                ->with('warehouses')
                ->first();

            if (! $product) {
                continue;
            }

            $qty = (int) $item['qty'];
            $price = (int) $product->sell_price;
            $lineTotal = $price * $qty;
            $subtotal += $lineTotal;

            $cartItems[] = [
                'product_id' => $productId,
                'product' => $product,
                'title' => $product->title,
                'image' => $product->image,
                'price' => $price,
                'qty' => $qty,
                'stock' => (int) $product->stock,
                'available' => (int) $product->stock,
                'exceeds_stock' => $qty > (int) $product->stock,
                'line_total' => $lineTotal,
            ];
        }

        return [$cartItems, $subtotal];
    }
}
