<?php

namespace Tests;

use App\Support\BotGuard;
use Illuminate\Foundation\Testing\TestCase as BaseTestCase;
use Illuminate\Support\Facades\Crypt;
use Spatie\LaravelPdf\Facades\Pdf;

abstract class TestCase extends BaseTestCase
{
    protected function setUp(): void
    {
        parent::setUp();

        // PDF generation is stubbed so tests never depend on a live Gotenberg engine
        Pdf::fake();

        // Pin the ambient locale once, here, instead of per test.
        //
        // Symfony's Request::create seeds `Accept-Language: en-us,en;q=0.5` on every
        // request the test client makes, which meant a test that never mentioned a
        // locale was silently asserting against English — the opposite of what a real
        // visitor with no language preference gets, since SetLocale's own default is
        // `id`. Left alone that also made assertions about rendered content flip
        // meaning the moment a translation landed.
        //
        // A request that passes its own Accept-Language still wins over this default,
        // so the language tests stay explicit where it matters.
        $this->withHeader('Accept-Language', 'id');
    }

    protected function botGuardPayload(): array
    {
        $payload = BotGuard::payload();

        return [
            $payload['honeypot_field'] => '',
            $payload['token_field'] => Crypt::encryptString(json_encode([
                'iat' => now()->subSeconds(max(3, config('security.bot_guard.min_submit_seconds', 2) + 1))->timestamp,
                'nonce' => 'test-nonce',
            ], JSON_THROW_ON_ERROR)),
        ];
    }

    protected function recentlyConfirmedSession(): array
    {
        return [
            'auth.password_confirmed_at' => time(),
        ];
    }
}
