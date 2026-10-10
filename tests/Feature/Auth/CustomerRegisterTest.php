<?php

namespace Tests\Feature\Auth;

use App\Models\Customer;
use App\Models\User;
use Database\Seeders\PermissionSeeder;
use Database\Seeders\RoleSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Config;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class CustomerRegisterTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        // The RoleSeeder wires the customer role to its portal permissions.
        $this->seed(PermissionSeeder::class);
        $this->seed(RoleSeeder::class);
    }

    public function test_customer_registration_page_is_404_when_public_registration_is_disabled(): void
    {
        $this->get('/daftar')->assertNotFound();
    }

    public function test_customer_registration_page_renders_when_public_registration_is_enabled(): void
    {
        Config::set('security.auth.public_registration', true);

        $this->get('/daftar')->assertOk();
    }

    public function test_registering_a_customer_creates_user_customer_record_and_assigns_the_role(): void
    {
        Config::set('security.auth.public_registration', true);
        Storage::fake('public');

        $response = $this->post('/daftar', [
            'name' => 'Buyer Baru',
            'email' => 'buyer@example.com',
            'password' => 'password',
            'password_confirmation' => 'password',
            'no_telp' => '081234567890',
            'address' => 'Jalan Toko No. 123',
            'avatar' => UploadedFile::fake()->image('avatar.jpg'),
            'province_name' => 'Sulawesi Tengah',
            'regency_name' => 'Palu',
            'district_name' => 'Palu Barat',
            'village_name' => 'Talise',
        ] + $this->botGuardPayload());

        $response->assertRedirect(route('store.index'));

        $buyer = User::where('email', 'buyer@example.com')->firstOrFail();

        // Role + EmailVerification needs for immediate checkout access.
        $this->assertTrue($buyer->hasRole('customer'));
        $this->assertFalse($buyer->hasRole('cashier'));
        $this->assertNotNull($buyer->email_verified_at);
        $this->assertNotNull($buyer->avatar);

        $customer = Customer::where('user_id', $buyer->id)->firstOrFail();
        $this->assertSame('Buyer Baru', $customer->name);
        $this->assertSame('081234567890', $customer->no_telp);
        $this->assertSame('Jalan Toko No. 123', $customer->address);
        $this->assertSame('Palu', $customer->regency_name);

        Storage::disk('public')->assertExists($buyer->getRawOriginal('avatar'));
        $this->assertAuthenticatedAs($buyer);
        $this->assertTrue($buyer->hasRole('customer'));
    }

    public function test_customer_registration_rejects_duplicate_email(): void
    {
        Config::set('security.auth.public_registration', true);

        User::create([
            'name' => 'Existing Buyer',
            'email' => 'taken@example.com',
            'password' => 'password',
        ]);

        $this->post('/daftar', [
            'name' => 'Buyer Baru',
            'email' => 'taken@example.com',
            'password' => 'password',
            'password_confirmation' => 'password',
            'no_telp' => '081234567890',
            'address' => 'Jalan Toko No. 123',
        ] + $this->botGuardPayload())
            ->assertSessionHasErrors('email');

        $this->assertGuest();
    }

    public function test_customer_registration_requires_name_phone_and_address(): void
    {
        Config::set('security.auth.public_registration', true);

        $this->post('/daftar', [
            'name' => '',
            'email' => 'buyer2@example.com',
            'password' => 'password',
            'password_confirmation' => 'password',
            'no_telp' => '',
            'address' => '',
        ] + $this->botGuardPayload())
            ->assertSessionHasErrors(['name', 'no_telp', 'address']);

        $this->assertGuest();
    }
}
