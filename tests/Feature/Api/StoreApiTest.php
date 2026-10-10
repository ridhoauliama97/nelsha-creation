<?php

namespace Tests\Feature\Api;

use App\Models\Category;
use App\Models\Product;
use App\Models\Warehouse;
use Database\Seeders\PermissionSeeder;
use Database\Seeders\RoleSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class StoreApiTest extends TestCase
{
    use RefreshDatabase;

    private $pusat;

    protected function setUp(): void
    {
        parent::setUp();

        $this->seed([PermissionSeeder::class, RoleSeeder::class]);

        $this->pusat = Warehouse::create([
            'code' => 'PUSAT',
            'name' => 'Gudang Pusat',
            'type' => 'main',
            'is_active' => true,
            'sort_order' => 0,
        ]);
    }

    private static int $seq = 0;

    private function createProduct(int $stock = 10, bool $published = true): Product
    {
        self::$seq++;

        $product = Product::create([
            'title' => 'Produk API '.self::$seq,
            'sku' => 'SKU-API-'.self::$seq,
            'barcode' => 'BC-API-'.self::$seq,
            'image' => 'product.png',
            'description' => 'desc',
            'category_id' => Category::create([
                'name' => 'Kategori API '.self::$seq,
                'image' => 'test.png',
                'description' => 'desc',
            ])->id,
            'buy_price' => 1000,
            'sell_price' => 2000,
            'stock' => $stock,
            'tax_rate' => 0,
            'is_published' => $published,
        ]);

        $product->warehouses()->attach($this->pusat->id, ['stock' => $stock]);

        return $product;
    }

    public function test_public_products_endpoint_lists_only_published_products(): void
    {
        $published = $this->createProduct();
        $this->createProduct(published: false);

        $this->getJson('/api/v1/store/products')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.id', $published->id)
            ->assertJsonPath('data.0.is_published', true)
            ->assertJsonPath('meta.total', 1);
    }

    public function test_unpublished_product_is_hidden_from_the_public_api(): void
    {
        $hidden = $this->createProduct(published: false);

        $this->getJson("/api/v1/store/products/{$hidden->id}")->assertNotFound();
    }

    public function test_published_product_detail_includes_rating_and_sold_count(): void
    {
        $product = $this->createProduct();
        $product->update(['sold_count' => 5]);

        $this->getJson("/api/v1/store/products/{$product->id}")
            ->assertOk()
            ->assertJsonPath('data.id', $product->id)
            ->assertJsonPath('data.sold_count', 5)
            ->assertJsonPath('data.rating_average', 0)
            ->assertJsonPath('data.reviews_count', 0);
    }

    public function test_public_products_endpoint_can_filter_by_search_and_category(): void
    {
        $match = $this->createProduct();
        $other = $this->createProduct();

        $this->getJson('/api/v1/store/products?search='.rawurlencode($other->title))
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.id', $other->id);

        $this->getJson('/api/v1/store/products?category_id='.$match->category_id)
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.id', $match->id);
    }
}
