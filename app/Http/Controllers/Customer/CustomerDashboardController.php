<?php

namespace App\Http\Controllers\Customer;

use App\Http\Controllers\Controller;
use App\Models\CustomerBankAccount;
use App\Models\Transaction;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;

class CustomerDashboardController extends Controller
{
    /**
     * Customer-only landing page inside the dashboard: their own orders at a
     * glance, quick links to bank accounts / profile / notifications.
     */
    public function dashboard(): Response
    {
        $user = Auth::user();
        $customer = $user->customer;

        $ordersQuery = $customer
            ? Transaction::where('customer_id', $customer->id)->where('order_type', 'online')
            : Transaction::whereRaw('1 = 0');

        $summary = [
            'total' => (clone $ordersQuery)->count(),
            'pending' => (clone $ordersQuery)->where('status', Transaction::STATUS_PENDING)->count(),
            'processing' => (clone $ordersQuery)->where('status', Transaction::STATUS_PROCESSING)->count(),
            'shipped' => (clone $ordersQuery)->where('status', Transaction::STATUS_SHIPPED)->count(),
            'completed' => (clone $ordersQuery)->where('status', Transaction::STATUS_COMPLETED)->count(),
            'cancelled' => (clone $ordersQuery)->where('status', Transaction::STATUS_CANCELLED)->count(),
            'total_spent' => (int) (clone $ordersQuery)
                ->whereNotIn('status', [Transaction::STATUS_CANCELLED])
                ->sum('grand_total'),
        ];

        $recentOrders = $customer
            ? Transaction::where('customer_id', $customer->id)
                ->where('order_type', 'online')
                ->with('details.product:id,title,image')
                ->latest()
                ->take(5)
                ->get()
                ->map(fn (Transaction $order) => [
                    'invoice' => $order->invoice,
                    'date' => optional($order->created_at)?->format('d M Y'),
                    'items' => $order->details->count(),
                    'total' => (int) $order->grand_total,
                    'status' => $order->status,
                    'payment_status' => $order->payment_status,
                ])
            : [];

        $bankAccounts = $customer
            ? $customer->bankAccounts()->get()->map(fn (CustomerBankAccount $acc) => [
                'id' => $acc->id,
                'bank_name' => $acc->bank_name,
                'account_number' => $acc->account_number,
                'account_name' => $acc->account_name,
                'is_default' => $acc->is_default,
            ])
            : [];

        return Inertia::render('Dashboard/Customer/Home', [
            'summary' => $summary,
            'recentOrders' => $recentOrders,
            'bankAccounts' => $bankAccounts,
            'customer' => $customer ? [
                'name' => $customer->name,
                'no_telp' => $customer->no_telp,
                'address' => $customer->address,
            ] : null,
        ]);
    }

    /**
     * The customer's own online orders only — never the whole catalogue.
     */
    public function orders(Request $request): Response
    {
        $customer = $request->user()->customer;

        $orders = $customer
            ? Transaction::where('customer_id', $customer->id)
                ->where('order_type', 'online')
                ->with(['details.product', 'bankAccount'])
                ->latest()
                ->paginate($this->ordersPerPage($request))
                ->withQueryString()
            : Transaction::whereRaw('1 = 0')->paginate();

        return Inertia::render('Dashboard/Customer/Orders/Index', [
            'orders' => $orders,
        ]);
    }

    /**
     * Own-order detail, including review forms for admin-confirmed orders.
     */
    public function orderShow(string $invoice): Response
    {
        $user = Auth::user();

        $transaction = Transaction::where('invoice', $invoice)
            ->where('customer_id', $user->customer?->id)
            ->where('order_type', 'online')
            ->with(['details.product', 'bankAccount', 'customer'])
            ->firstOrFail();

        $reviewableProducts = [];
        if ($transaction->canBeReviewed()) {
            foreach ($transaction->details as $detail) {
                $hasReviewed = $user->reviews()->where('product_id', $detail->product_id)->exists();
                if (! $hasReviewed) {
                    $reviewableProducts[] = [
                        'product_id' => $detail->product_id,
                        'title' => $detail->product->title,
                        'image' => $detail->product->image,
                    ];
                }
            }
        }

        return Inertia::render('Dashboard/Customer/Orders/Show', [
            'transaction' => $transaction,
            'canReview' => $transaction->canBeReviewed(),
            'reviewableProducts' => $reviewableProducts,
        ]);
    }

    /**
     * The buyer's own bank accounts — used for their transfer proofs.
     */
    public function bankAccounts(Request $request): Response
    {
        $customer = $request->user()->customer;

        $accounts = $customer
            ? $customer->bankAccounts()->get()->map(fn (CustomerBankAccount $acc) => $this->mapAccount($acc))
            : collect();

        return Inertia::render('Dashboard/Customer/BankAccounts/Index', [
            'accounts' => $accounts,
            'isDefaultCap' => true,
        ]);
    }

    public function storeBankAccount(Request $request): RedirectResponse
    {
        $customer = $this->userCustomerOrFail();

        $data = $request->validate([
            'bank_name' => 'required|string|max:100',
            'account_number' => 'required|string|max:50',
            'account_name' => 'required|string|max:100',
            'is_default' => 'nullable|boolean',
        ]);

        DB::transaction(function () use ($customer, $data) {
            $account = CustomerBankAccount::create(array_merge($data, [
                'customer_id' => $customer->id,
                'sort_order' => (int) $customer->bankAccounts()->count(),
            ]));

            if ($data['is_default'] ?? false) {
                $this->demoteOthers($customer, $account->id);
            }
        });

        return back()->with('success', 'Rekening bank berhasil ditambahkan.');
    }

    public function updateBankAccount(Request $request, CustomerBankAccount $account): RedirectResponse
    {
        $customer = $this->userCustomerOrFail();

        abort_unless($account->customer_id === $customer->id, 403);

        $data = $request->validate([
            'bank_name' => 'required|string|max:100',
            'account_number' => 'required|string|max:50',
            'account_name' => 'required|string|max:100',
            'is_default' => 'nullable|boolean',
        ]);

        DB::transaction(function () use ($customer, $account, $data) {
            $account->update($data);

            if ($data['is_default'] ?? false) {
                $this->demoteOthers($customer, $account->id);
            }
        });

        return back()->with('success', 'Rekening bank berhasil diperbarui.');
    }

    public function destroyBankAccount(CustomerBankAccount $account): RedirectResponse
    {
        $customer = $this->userCustomerOrFail();

        abort_unless($account->customer_id === $customer->id, 403);

        $account->delete();

        return back()->with('success', 'Rekening bank berhasil dihapus.');
    }

    private function demoteOthers($customer, int $currentlyDefaultId): void
    {
        $customer->bankAccounts()
            ->where('id', '!=', $currentlyDefaultId)
            ->update(['is_default' => false]);
    }

    private function mapAccount(CustomerBankAccount $account): array
    {
        return [
            'id' => $account->id,
            'bank_name' => $account->bank_name,
            'account_number' => $account->account_number,
            'account_name' => $account->account_name,
            'is_default' => $account->is_default,
        ];
    }

    private function userCustomerOrFail()
    {
        $customer = Auth::user()->customer;

        abort_unless((bool) $customer, 403, 'Akun Anda belum memiliki profil pelanggan.');

        return $customer;
    }

    private function ordersPerPage(Request $request): int
    {
        return min(max((int) $request->input('per_page', 15), 5), 50);
    }

    /**
     * Notifications page for customers — reads/writes the same
     * notification_preferences payload the Profile page manages.
     */
    public function notifications(): Response
    {
        $user = Auth::user();

        return Inertia::render('Dashboard/Customer/Notifications', [
            'preferences' => $user->notification_preferences ?? [],
        ]);
    }
}
