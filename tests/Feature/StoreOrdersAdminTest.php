<?php

namespace Tests\Feature;

use App\Models\BankAccount;
use App\Models\Category;
use App\Models\Customer;
use App\Models\Product;
use App\Models\Setting;
use App\Models\Transaction;
use App\Models\TransactionDetail;
use App\Models\User;
use App\Models\Warehouse;
use Database\Seeders\PermissionSeeder;
use Database\Seeders\RoleSeeder;
use Database\Seeders\UserSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Str;
use Tests\TestCase;

class StoreOrdersAdminTest extends TestCase
{
    use RefreshDatabase;

    private $admin;

    private $pusat;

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

    private function createProduct(int $stock = 10): Product
    {
        self::$seq++;

        $product = Product::create([
            'title' => 'Produk Admin '.self::$seq,
            'sku' => 'SKU-ADMIN-'.self::$seq,
            'barcode' => 'BC-ADMIN-'.self::$seq,
            'image' => 'product.png',
            'description' => 'desc',
            'category_id' => Category::create([
                'name' => 'Kategori Admin '.self::$seq,
                'image' => 'test.png',
                'description' => 'desc',
            ])->id,
            'buy_price' => 1000,
            'sell_price' => 2000,
            'stock' => $stock,
            'tax_rate' => 0,
            'is_published' => true,
        ]);

        $product->warehouses()->attach($this->pusat->id, ['stock' => $stock]);

        return $product;
    }

    private function pendingOnlineOrder(Product $product, int $qty, int $initialStock): Transaction
    {
        $user = User::create([
            'name' => 'Buyer Admin '.self::$seq,
            'email' => 'buyer-admin-'.self::$seq.'@example.com',
            'password' => 'password',
        ]);
        $user->markEmailAsVerified();
        $user->assignRole('customer');

        $customer = Customer::create([
            'user_id' => $user->id,
            'name' => $user->name,
            'no_telp' => '0812'.rand(10000, 99999),
            'address' => 'Jalan Admin no 1',
        ]);

        $bank = BankAccount::create([
            'bank_name' => 'BCA',
            'account_number' => '12345'.rand(1000, 9999),
            'account_name' => 'Toko',
            'is_active' => true,
            'sort_order' => 0,
        ]);

        $transaction = Transaction::create([
            'cashier_id' => $this->admin->id,
            'warehouse_id' => $this->pusat->id,
            'customer_id' => $customer->id,
            'invoice' => 'TRX-ADMIN-'.strtoupper(Str::random(8)),
            'cash' => 0,
            'change' => 0,
            'discount' => 0,
            'grand_total' => $product->sell_price * $qty,
            'payment_method' => 'bank_transfer',
            // Payment pending → admin can confirm via the standard endpoint.
            'payment_status' => 'pending',
            'order_type' => 'online',
            'status' => 'pending',
            'bank_account_id' => $bank->id,
            'tax_rate' => 0,
            'tax_total' => 0,
        ]);

        TransactionDetail::create([
            'transaction_id' => $transaction->id,
            'product_id' => $product->id,
            'qty' => $qty,
            'price' => $product->sell_price,
        ]);

        // Simulate what checkout already applied to the inventory.
        $product->decrement('stock', $qty);
        $product->increment('sold_count', $qty);
        $product->fresh()->warehouses()->updateExistingPivot($this->pusat->id, [
            'stock' => max(0, $initialStock - $qty),
        ]);

        return $transaction;
    }

    public function test_index_lists_only_online_orders_with_summary(): void
    {
        $product = $this->createProduct();
        $this->pendingOnlineOrder($product, 1, 10);

        $response = $this->actingAs($this->admin)->get(route('store-orders.index'));

        $response->assertOk()->assertInertia(fn ($page) => $page
            ->component('Dashboard/StoreOrders/Index')
            ->has('orders.data', 1)
            ->where('summary.pending', 1)
            ->where('summary.total', 1));
    }

    public function test_admin_can_confirm_then_ship_then_complete(): void
    {
        $product = $this->createProduct();
        $order = $this->pendingOnlineOrder($product, 1, 10);

        $this->actingAs($this->admin)->withSession($this->recentlyConfirmedSession())
            ->patch(route('store-orders.updateStatus', $order->id), ['status' => 'processing'])
            ->assertRedirect();

        $this->assertSame('processing', $order->fresh()->status);

        $this->actingAs($this->admin)->withSession($this->recentlyConfirmedSession())
            ->patch(route('store-orders.updateStatus', $order->id), ['status' => 'shipped'])
            ->assertRedirect();

        $this->assertSame('shipped', $order->fresh()->status);

        $this->actingAs($this->admin)->withSession($this->recentlyConfirmedSession())
            ->patch(route('store-orders.updateStatus', $order->id), ['status' => 'completed'])
            ->assertRedirect();

        $this->assertSame('completed', $order->fresh()->status);

        // Stock stayed decremented through the happy path.
        $this->assertSame(9, $product->fresh()->stock);
        $this->assertSame(1, $product->fresh()->sold_count);
    }

    public function test_cancelling_restores_stock_and_sold_count(): void
    {
        $product = $this->createProduct(stock: 10);

        $order = $this->pendingOnlineOrder($product, 2, 10);

        // Checkout already applied: 10 → 8 globally, 2 sold.
        $this->assertSame(8, $product->fresh()->stock);

        $this->actingAs($this->admin)->withSession($this->recentlyConfirmedSession())
            ->patch(route('store-orders.updateStatus', $order->id), ['status' => 'cancelled'])
            ->assertRedirect();

        $this->assertSame('cancelled', $order->fresh()->status);
        $this->assertSame(10, $product->fresh()->stock);
        $this->assertSame(10, $this->globalPivotStock($product));
        $this->assertSame(0, $product->fresh()->sold_count);

        // Stock mutation trail references the cancelled invoice.
        $this->assertDatabaseHas('stock_mutations', [
            'reference_type' => 'transaction',
            'reference_id' => $order->id,
            'mutation_type' => 'in',
            'qty' => 2,
        ]);
    }

    public function test_completed_orders_cannot_be_cancelled_or_restarted(): void
    {
        $product = $this->createProduct();
        $order = $this->pendingOnlineOrder($product, 1, 10);
        $order->update(['status' => 'completed']);

        $this->actingAs($this->admin)->withSession($this->recentlyConfirmedSession())
            ->patch(route('store-orders.updateStatus', $order->id), ['status' => 'cancelled'])
            ->assertStatus(422);

        // Invalid transition target is rejected as well.
        $this->actingAs($this->admin)->withSession($this->recentlyConfirmedSession())
            ->patch(route('store-orders.updateStatus', $order->id), ['status' => 'pending'])
            ->assertStatus(422);

        $this->assertSame('completed', $order->fresh()->status);
    }

    public function test_admin_can_confirm_payment_of_a_pending_online_order(): void
    {
        $product = $this->createProduct();
        $order = $this->pendingOnlineOrder($product, 1, 10);

        $this->actingAs($this->admin)->withSession($this->recentlyConfirmedSession())
            ->patch(route('transactions.confirm-payment', $order->id))
            ->assertRedirect();

        $this->assertSame('paid', $order->fresh()->payment_status);
    }

    private function globalPivotStock($product): int
    {
        return (int) $product->fresh()->warehouses()->sum('product_warehouse.stock');
    }
}
