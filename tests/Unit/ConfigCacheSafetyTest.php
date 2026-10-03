<?php

namespace Tests\Unit;

use PHPUnit\Framework\TestCase;
use RecursiveDirectoryIterator;
use RecursiveIteratorIterator;
use SplFileInfo;

/**
 * Production caches its configuration — `.github/workflows/deploy.yml` runs
 * `config:cache`, the Docker entrypoint runs it on every boot — and once that
 * cache is warm `env()` returns null for anything outside `config/`.
 *
 * That makes an `env()` call in a service provider or a controller a code path
 * that behaves differently in production than in every other environment, with
 * no error: `env('API_RATE_LIMIT_PER_MINUTE', 120)` silently became 120 on the
 * VPS no matter what the operator put in `.env`. Nothing local catches it,
 * because nothing local runs `config:cache`.
 */
class ConfigCacheSafetyTest extends TestCase
{
    /**
     * Directories scanned for `env()` calls. `config/` is deliberately absent:
     * reading the environment there is the supported way to define a value.
     */
    private const SCANNED = ['app', 'bootstrap', 'database', 'routes'];

    /**
     * The lookbehind is what keeps `getenv(` and `$this->env(` from counting —
     * a function call only, not any identifier that happens to end in "env".
     */
    private const ENV_CALL = '/(?<![\w$])env\s*\(/';

    /**
     * @return array<int, string> "relative/path.php:12" for every env() call
     */
    private static function envCallSites(): array
    {
        $root = dirname(__DIR__, 2);
        $hits = [];

        foreach (self::SCANNED as $directory) {
            $path = $root.'/'.$directory;

            if (! is_dir($path)) {
                continue;
            }

            $files = new RecursiveIteratorIterator(
                new RecursiveDirectoryIterator($path, RecursiveDirectoryIterator::SKIP_DOTS)
            );

            /** @var SplFileInfo $file */
            foreach ($files as $file) {
                if (! $file->isFile() || $file->getExtension() !== 'php') {
                    continue;
                }

                $relative = substr($file->getPathname(), strlen($root) + 1);

                foreach (file($file->getPathname()) as $number => $line) {
                    if (preg_match(self::ENV_CALL, $line)) {
                        $hits[] = $relative.':'.($number + 1);
                    }
                }
            }
        }

        sort($hits);

        return $hits;
    }

    public function test_no_env_call_exists_outside_the_config_directory(): void
    {
        $this->assertSame(
            [],
            self::envCallSites(),
            "These read the environment directly, so they return null once production runs config:cache.\n"
            ."Move each one into a config/ file and read it with config() instead:\n  "
            .implode("\n  ", self::envCallSites())
        );
    }

    public function test_the_api_rate_limiter_reads_its_limit_from_config(): void
    {
        // The one call site that existed when config:cache was turned on. Named
        // separately because it is the case that actually shipped wrong, and a
        // guard test that only counted offenders would not say which one.
        $provider = file_get_contents(dirname(__DIR__, 2).'/app/Providers/AppServiceProvider.php');

        $this->assertStringContainsString(
            "config('app.api_rate_limit_per_minute')",
            $provider,
            'AppServiceProvider must read the API rate limit from config, not from env().'
        );

        $this->assertStringContainsString(
            "'api_rate_limit_per_minute'",
            file_get_contents(dirname(__DIR__, 2).'/config/app.php'),
            'config/app.php must define api_rate_limit_per_minute.'
        );
    }
}
