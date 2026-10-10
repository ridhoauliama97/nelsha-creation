<?php

namespace Tests\Feature;

use App\Models\BankAccount;
use App\Models\Category;
use App\Models\Customer;
use App\Models\CustomerBankAccount;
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

class CustomerDashboardTest extends TestCase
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

    private function createBuyer(?string $email = null, ?string $name = null): array
    {
        self::$seq++;

        $user = User::create([
            'name' => $name ?? 'Buyer '.self::$seq,
            'email' => $email ?? 'buyer-cd-'.self::$seq.'@example.com',
            'password' => 'password',
        ]);
        $user->markEmailAsVerified();
        $user->assignRole('customer');

        $customer = Customer::create([
            'user_id' => $user->id,
            'name' => $user->name,
            'no_telp' => '0812'.rand(10000, 99999),
            'address' => 'Jalan Mini no '.self::$seq,
        ]);

        return [$user, $customer];
    }

    private function onlineOrder($customer, Product $product, int $qty, string $status = 'pending'): Transaction
    {
        $bank = BankAccount::create([
            'bank_name' => 'BCA',
            'account_number' => '1234'.rand(10000, 99999),
            'account_name' => 'Toko',
            'is_active' => true,
            'sort_order' => 0,
        ]);

        $transaction = Transaction::create([
            'cashier_id' => $this->admin->id,
            'warehouse_id' => $this->pusat->id,
            'customer_id' => $customer->id,
            'invoice' => 'TRX-CD-'.strtoupper(Str::random(8)),
            'cash' => 0,
            'change' => 0,
            'discount' => 0,
            'grand_total' => $product->sell_price * $qty,
            'payment_method' => 'bank_transfer',
            'payment_status' => 'pending',
            'order_type' => 'online',
            'status' => $status,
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

        return $transaction;
    }

    private function createProduct(int $stock = 10): Product
    {
        self::$seq++;

        $product = Product::create([
            'title' => 'Produk CD '.$this::$seq,
            'sku' => 'SKU-CD-'.$this::$seq,
            'barcode' => 'BC-CD-'.$this::$seq,
            'image' => 'product.png',
            'description' => 'desc',
            'category_id' => Category::create([
                'name' => 'Kategori CD '.$this::$seq,
                'image' => 'test.png',
                'description' => 'desc',
            ])->id,
            'buy_price' => 1000,
            'sell_price' => 2000,
            'stock' => $stock,
            'tax_rate' => 0,
            'is_published' => false,
        ]);

        $product->warehouses()->attach($this->pusat->id, ['stock' => $stock]);

        return $product;
    }

    public function test_customer_dashboard_shows_only_their_own_orders(): void
    {
        [$buyer, $customer] = $this->createBuyer();
        [$otherBuyer, $otherCustomer] = $this->createBuyer();

        $product = $this->createProduct();
        $mine = $this->onlineOrder($customer, $product, 1);
        $other = $this->onlineOrder($otherCustomer, $product, 1);

        $response = $this->actingAs($buyer)->get(route('dashboard'));

        $response->assertOk()
            ->assertInertia(fn ($page) => $page
                ->component('Dashboard/Customer/Home')
                ->where('summary.total', 1));

        // Admin's own store-orders list still only sees orders under the admin
        // scope - the customer branch simply isn't linked here.
        $this->assertDatabaseHas('transactions', [
            'id' => $mine->id,
            'customer_id' => $customer->id,
        ]);
        $this->assertDatabaseHas('transactions', [
            'id' => $other->id,
            'customer_id' => $otherCustomer->id,
        ]);
    }

    public function test_customer_orders_listing_is_scoped_to_the_owner(): void
    {
        [$buyer, $customer] = $this->createBuyer();
        [$otherBuyer, $otherCustomer] = $this->createBuyer();

        $product = $this->createProduct();
        $mine = $this->onlineOrder($customer, $product, 1);
        $other = $this->onlineOrder($otherCustomer, $product, 1);

        $response = $this->actingAs($buyer)->get(route('customer-orders.index'));

        $response->assertOk()
            ->assertInertia(fn ($page) => $page
                ->has('orders.data', 1)
                ->where('orders.data.0.invoice', $mine->invoice));
    }

    public function test_customer_cannot_see_another_customers_order(): void
    {
        [$buyer] = $this->createBuyer();
        [, $otherCustomer] = $this->createBuyer();

        $product = $this->createProduct();
        $other = $this->onlineOrder($otherCustomer, $product, 1);

        $this->actingAs($buyer)
            ->get(route('customer-orders.show', $other->invoice))
            ->assertNotFound();
    }

    public function test_customer_can_manage_their_own_bank_accounts(): void
    {
        [$buyer, $customer] = $this->createBuyer();

        // create with default flag
        $response = $this->actingAs($buyer)->post(route('customer.bank-accounts.store'), [
            'bank_name' => 'BCA',
            'account_number' => '1234567890',
            'account_name' => 'BUYER NAME',
            'is_default' => true,
        ]);
        $response->assertRedirect();
        $response->assertSessionHas('success');

        $first = CustomerBankAccount::where('customer_id', $customer->id)->firstOrFail();
        $this->assertSame('BCA', $first->bank_name);
        $this->assertTrue($first->is_default);

        // add a second one as default — the first gets demoted
        $this->actingAs($buyer)->post(route('customer.bank-accounts.store'), [
            'bank_name' => 'BRI',
            'account_number' => '0987654321',
            'account_name' => 'BUYER NAME 2',
            'is_default' => true,
        ])->assertRedirect();

        $first->refresh();
        $second = CustomerBankAccount::where('customer_id', $customer->id)
            ->where('bank_name', 'BRI')
            ->firstOrFail();

        $this->assertFalse($first->is_default);
        $this->assertTrue($second->is_default);

        // update the first one (PUT is step-up protected)
        $this->actingAs($buyer)->withSession($this->recentlyConfirmedSession())->put(route('customer.bank-accounts.update', $first->id), [
            'bank_name' => 'BCA Syariah',
            'account_number' => $first->account_number,
            'account_name' => $first->account_name,
            'is_default' => false,
        ])->assertRedirect();

        $this->assertSame('BCA Syariah', $first->fresh()->bank_name);

        // delete the second one
        $this->actingAs($buyer)->delete(route('customer.bank-accounts.destroy', $second->id))
            ->assertRedirect();

        $this->assertDatabaseMissing('customer_bank_accounts', ['id' => $second->id]);
    }

    public function test_customer_cannot_touch_another_customers_bank_account(): void
    {
        [$buyer] = $this->createBuyer();
        [$otherBuyer, $otherCustomer] = $this->createBuyer();

        $other = CustomerBankAccount::create([
            'customer_id' => $otherCustomer->id,
            'bank_name' => 'ABC',
            'account_number' => '000111',
            'account_name' => 'OTHER',
        ]);

        $this->actingAs($buyer)->withSession($this->recentlyConfirmedSession())->put(route('customer.bank-accounts.update', $other->id), [
            'bank_name' => 'HACK',
            'account_number' => '000111',
            'account_name' => 'OTHER',
        ])
            ->assertForbidden();

        $this->actingAs($buyer)->delete(route('customer.bank-accounts.destroy', $other->id))
            ->assertForbidden();

        $this->assertDatabaseHas('customer_bank_accounts', [
            'id' => $other->id,
            'bank_name' => 'ABC',
        ]);
    }

    public function test_customer_cannot_access_admin_store_order_actions(): void
    {
        [$buyer] = $this->createBuyer();
        [, $customer] = $this->createBuyer();

        $product = $this->createProduct();
        $order = $this->onlineOrder($customer, $product, 1);

        // Customer role has orders-own-access but NOT store-orders-access.
        $this->actingAs($buyer)->get(route('store-orders.index'))
            ->assertForbidden();

        $this->actingAs($buyer)->patch(route('store-orders.updateStatus', $order->id), [
            'status' => 'processing',
        ])->assertForbidden();
    }
}
