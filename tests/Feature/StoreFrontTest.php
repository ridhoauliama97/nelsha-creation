<?php

namespace Tests\Feature;

use App\Models\BankAccount;
use App\Models\Category;
use App\Models\Customer;
use App\Models\Product;
use App\Models\ProductReview;
use App\Models\Setting;
use App\Models\Transaction;
use App\Models\TransactionDetail;
use App\Models\User;
use App\Models\Warehouse;
use Database\Seeders\PermissionSeeder;
use Database\Seeders\RoleSeeder;
use Database\Seeders\UserSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Config;
use Illuminate\Support\Str;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class StoreFrontTest extends TestCase
{
    use RefreshDatabase;

    private User $admin;

    private Warehouse $pusat;

    protected function setUp(): void
    {
        parent::setUp();

        $this->seed([PermissionSeeder::class, RoleSeeder::class, UserSeeder::class]);

        $this->admin = User::where('email', 'admin.nelsha@gmail.com')->first();
        $this->admin->markEmailAsVerified();

        $this->pusat = Warehouse::create([
            'code' => 'PUSAT',
            'name' => 'Gudang Pusat',
            'type' => 'main',
            'is_active' => true,
            'sort_order' => 0,
        ]);

        Setting::set('setup_warehouse_id', $this->pusat->id);
    }

    private static int $seq = 0;

    private function createProduct(int $stock = 10, bool $published = true, bool $composite = false): Product
    {
        self::$seq++;

        $product = Product::create([
            'title' => 'Produk Toko '.self::$seq,
            'sku' => 'SKU-STORE-'.self::$seq,
            'barcode' => 'BC-STORE-'.self::$seq,
            'image' => 'product.png',
            'description' => 'desc',
            'category_id' => Category::create([
                'name' => 'Kategori Toko '.self::$seq,
                'image' => 'test.png',
                'description' => 'desc',
            ])->id,
            'buy_price' => 1000,
            'sell_price' => 2000,
            'stock' => $stock,
            'tax_rate' => 0,
            'is_composite' => $composite,
            'is_published' => $published,
        ]);

        $product->warehouses()->attach($this->pusat->id, ['stock' => $stock]);

        return $product;
    }

    private function checkoutCustomer(): array
    {
        $user = User::create([
            'name' => 'Customer '.self::$seq,
            'email' => 'customer-store-'.self::$seq.'@example.com',
            'password' => 'password',
        ]);
        $user->markEmailAsVerified();
        $user->assignRole('customer');

        $customer = Customer::create([
            'user_id' => $user->id,
            'name' => $user->name,
            'no_telp' => '08120000000',
            'address' => 'Jalan Terbuka',
        ]);

        return [$user, $customer];
    }

    private function confirmedOnlineOrder(Customer $customer, Product $product, string $status = 'processing'): Transaction
    {
        $transaction = Transaction::create([
            'cashier_id' => $this->admin->id,
            'warehouse_id' => $this->pusat->id,
            'customer_id' => $customer->id,
            'invoice' => 'TRX-STORE-'.strtoupper(Str::random(8)),
            'cash' => 0,
            'change' => 0,
            'discount' => 0,
            'grand_total' => $product->sell_price * 2,
            'payment_method' => 'bank_transfer',
            'payment_status' => 'pending',
            'order_type' => 'online',
            'status' => $status,
            'tax_rate' => 0,
            'tax_total' => 0,
        ]);

        TransactionDetail::create([
            'transaction_id' => $transaction->id,
            'product_id' => $product->id,
            'qty' => 2,
            'price' => $product->sell_price,
        ]);

        return $transaction;
    }

    public function test_store_index_only_shows_published_products(): void
    {
        $published = $this->createProduct(published: true);
        $this->createProduct(published: false);

        $this->get('/toko')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Store/Index')
                ->where('products.data.0.id', $published->id)
                ->has('products.data', 1));
    }

    public function test_unpublished_product_detail_returns_404(): void
    {
        $hidden = $this->createProduct(published: false);

        $this->get(route('store.product', $hidden->id))->assertNotFound();
    }

    public function test_checkout_requires_authentication(): void
    {
        $this->get(route('store.checkout'))->assertRedirect(route('login'));
    }

    public function test_registering_user_gets_the_customer_role(): void
    {
        Config::set('security.auth.public_registration', true);

        $this->post('/register', [
            'name' => 'Buyer',
            'email' => 'buyer@example.com',
            'password' => 'password',
            'password_confirmation' => 'password',
        ] + $this->botGuardPayload());

        $buyer = User::where('email', 'buyer@example.com')->first();

        $this->assertNotNull($buyer);
        $this->assertTrue($buyer->hasRole('customer'));
        $this->assertFalse($buyer->hasRole('cashier'));
    }

    public function test_checkout_creates_pending_online_transaction_and_moves_stock(): void
    {
        [$user] = $this->checkoutCustomer();

        $product = $this->createProduct(stock: 10);
        $bank = BankAccount::create([
            'bank_name' => 'BCA',
            'account_number' => '1234567890',
            'account_name' => 'Toko',
            'is_active' => true,
            'sort_order' => 0,
        ]);

        $initialTotal = $product->fresh()->stockTotal();

        $response = $this->actingAs($user)->withSession([
            'store_cart' => [$product->id => ['qty' => 2, 'added_at' => now()->toDateTimeString()]],
        ])->post(route('store.checkout.store'), [
            'name' => 'Customer '.self::$seq,
            'email' => $user->email,
            'phone' => '08120000000',
            'address' => 'Jalan Terbuka no 1',
            'bank_account_id' => $bank->id,
            'note' => null,
        ]);

        $transaction = Transaction::where('order_type', 'online')->firstOrFail();

        $response->assertRedirect(route('store.order.success', $transaction->invoice));

        $this->assertSame('pending', $transaction->status);
        $this->assertSame('pending', $transaction->payment_status);
        $this->assertSame($bank->id, (int) $transaction->bank_account_id);
        $this->assertSame(4000, (int) $transaction->grand_total);

        // Dual-write inventory rule: global aggregate and pivot move together.
        $this->assertSame(8, $product->fresh()->stock);
        $this->assertSame($initialTotal - 2, $product->fresh()->stockTotal());
        $this->assertSame(2, $product->fresh()->sold_count);

        // The session cart is drained once the order sits in the database.
        $this->assertNull(session('store_cart'));
    }

    public function test_review_is_rejected_without_a_confirmed_purchase(): void
    {
        [$user] = $this->checkoutCustomer();

        $product = $this->createProduct();

        $response = $this->actingAs($user)
            ->from(route('store.product', $product->id))
            ->post(route('store.review.store', $product->id), [
                'rating' => 5,
                'comment' => 'Enak banget',
            ]);

        $this->assertSame(0, ProductReview::count());
        $response->assertSessionHas('error');
    }

    public function test_review_is_stored_once_the_admin_confirms_the_order(): void
    {
        [$user, $customer] = $this->checkoutCustomer();

        $product = $this->createProduct();
        $this->confirmedOnlineOrder($customer, $product, 'processing');

        $response = $this->actingAs($user)
            ->from(route('store.product', $product->id))
            ->post(route('store.review.store', $product->id), [
                'rating' => 4,
                'comment' => 'Sesuai deskripsi',
            ]);

        $this->assertDatabaseHas('product_reviews', [
            'product_id' => $product->id,
            'user_id' => $user->id,
            'rating' => 4,
        ]);

        // A buyer reviews each product exactly once.
        $response = $this->actingAs($user)
            ->from(route('store.product', $product->id))
            ->post(route('store.review.store', $product->id), [
                'rating' => 1,
                'comment' => 'Dobel',
            ]);

        $this->assertSame(1, ProductReview::where('product_id', $product->id)->count());
        $response->assertSessionHas('error');
    }

    public function test_review_is_rejected_when_the_order_is_still_pending(): void
    {
        [$user, $customer] = $this->checkoutCustomer();

        $product = $this->createProduct();
        $this->confirmedOnlineOrder($customer, $product, 'pending');

        $this->actingAs($user)
            ->post(route('store.review.store', $product->id), [
                'rating' => 5,
            ]);

        $this->assertSame(0, ProductReview::count());
    }

    public function test_toggle_publish_flips_the_published_flag(): void
    {
        $product = $this->createProduct(published: false);

        // Inertia callers must receive a redirect, not plain JSON.
        $response = $this->actingAs($this->admin)
            ->patch(route('products.toggle-publish', $product->id));

        $response->assertRedirect();
        $response->assertSessionHas('success');
        $this->assertDatabaseHas('products', [
            'id' => $product->id,
            'is_published' => true,
        ]);

        $this->actingAs($this->admin)
            ->patch(route('products.toggle-publish', $product->id))
            ->assertRedirect()
            ->assertSessionHas('success');
        $this->assertDatabaseHas('products', [
            'id' => $product->id,
            'is_published' => false,
        ]);
    }

    public function test_bulk_publish_updates_selected_products(): void
    {
        $first = $this->createProduct(published: false);
        $second = $this->createProduct(published: false);

        $this->actingAs($this->admin)
            ->patch(route('products.bulk-publish'), [
                'ids' => [$first->id, $second->id],
                'published' => true,
            ])
            ->assertRedirect()
            ->assertSessionHas('success');

        $this->assertDatabaseHas('products', ['id' => $first->id, 'is_published' => true]);
        $this->assertDatabaseHas('products', ['id' => $second->id, 'is_published' => true]);
    }

    public function test_add_to_cart_is_capped_at_the_available_stock(): void
    {
        $product = $this->createProduct(stock: 3);

        $this->withSession([])->get(route('store.index'));
        $this->withSession([])->post(route('store.cart.add'), [
            'product_id' => $product->id,
            'qty' => 10,
        ]);

        $this->assertSame(3, session('store_cart')[$product->id]['qty']);
        $this->assertTrue(session('warning') !== null);
    }

    public function test_checkout_is_rejected_when_stock_no_longer_covers_the_cart(): void
    {
        [$user] = $this->checkoutCustomer();

        $product = $this->createProduct(stock: 1);
        $bank = BankAccount::create([
            'bank_name' => 'BCA',
            'account_number' => '1234567890',
            'account_name' => 'Toko',
            'is_active' => true,
            'sort_order' => 0,
        ]);

        // Two units sit in the cart while only one is in stock — a stale cart.
        $response = $this->actingAs($user)->withSession([
            'store_cart' => [$product->id => ['qty' => 2, 'added_at' => now()->toDateTimeString()]],
        ])->post(route('store.checkout.store'), [
            'name' => 'Customer '.self::$seq,
            'email' => $user->email,
            'phone' => '08120000000',
            'address' => 'Jalan Terbuka no 1',
            'bank_account_id' => $bank->id,
        ]);

        $response->assertRedirect(route('store.cart.index'));
        $response->assertSessionHas('error');
        $this->assertSame(0, Transaction::online()->count());
        $this->assertSame(1, $product->fresh()->stock);
    }
}
