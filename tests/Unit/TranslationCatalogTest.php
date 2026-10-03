<?php

namespace Tests\Unit;

use PHPUnit\Framework\TestCase;

/**
 * The browser dictionary is the only translator this project has, and it is two
 * hand-edited JSON files. Nothing in CI compared them, so a key added to
 * en.json and forgotten in id.json renders as the raw dotted key path in the
 * interface — silent, and only visible once you switch language and look.
 */
class TranslationCatalogTest extends TestCase
{
    private const LOCALES = ['en', 'id'];

    /**
     * i18next plural suffixes. English needs `_one` and `_other`; Indonesian has a
     * single form, so it only carries `_other`. The comparison below therefore
     * treats `foo_one`/`foo_other` as two forms of the base key `foo`.
     */
    private const PLURAL_SUFFIXES = ['zero', 'one', 'two', 'few', 'many', 'other'];

    /**
     * @return array{0: string, 1: string|null} [base key, plural form or null]
     */
    private static function splitPlural(string $path): array
    {
        foreach (self::PLURAL_SUFFIXES as $suffix) {
            if (str_ends_with($path, "_{$suffix}")) {
                return [substr($path, 0, -strlen($suffix) - 1), $suffix];
            }
        }

        return [$path, null];
    }

    private static function catalog(string $locale): array
    {
        $path = __DIR__.'/../../resources/js/i18n/locales/'.$locale.'.json';

        self::assertFileExists($path, "Missing locale file: {$locale}.json");

        $decoded = json_decode(file_get_contents($path), true);

        self::assertIsArray($decoded, "{$locale}.json is not valid JSON.");

        return $decoded;
    }

    /**
     * Collapse a catalog to `base key => [form => value]`, with `''` used as the
     * form name for ordinary (non-plural) keys.
     *
     * @return array<string, array<string, string>>
     */
    private static function byBaseKey(array $catalog, string $prefix = ''): array
    {
        $flat = [];

        foreach ($catalog as $key => $value) {
            $path = $prefix === '' ? (string) $key : "{$prefix}.{$key}";

            if (is_array($value)) {
                $flat += self::byBaseKey($value, $path);

                continue;
            }

            [$base, $form] = self::splitPlural($path);

            $flat[$base][$form ?? ''] = (string) $value;
        }

        return $flat;
    }

    public function test_every_locale_file_defines_the_same_keys(): void
    {
        $reference = self::byBaseKey(self::catalog('en'));
        $gaps = [];

        foreach (self::LOCALES as $locale) {
            if ($locale === 'en') {
                continue;
            }

            $missing = array_diff_key($reference, self::byBaseKey(self::catalog($locale)));

            if ($missing !== []) {
                $gaps[$locale] = array_keys($missing);
            }
        }

        $this->assertSame(
            [],
            $gaps,
            "Keys present in en.json but missing elsewhere:\n".json_encode($gaps, JSON_PRETTY_PRINT)
        );
    }

    public function test_no_locale_defines_a_key_the_others_lack(): void
    {
        $reference = self::byBaseKey(self::catalog('en'));
        $orphans = [];

        foreach (self::LOCALES as $locale) {
            if ($locale === 'en') {
                continue;
            }

            $extra = array_diff_key(self::byBaseKey(self::catalog($locale)), $reference);

            if ($extra !== []) {
                $orphans[$locale] = array_keys($extra);
            }
        }

        $this->assertSame(
            [],
            $orphans,
            "Keys defined outside en.json:\n".json_encode($orphans, JSON_PRETTY_PRINT)
        );
    }

    public function test_every_plural_key_has_an_other_form_in_each_locale(): void
    {
        // Without `_other`, i18next falls back to the key path for any count the
        // language does not special-case.
        $withoutOther = [];

        foreach (self::LOCALES as $locale) {
            $keys = array_keys(self::byBaseKey(self::catalog($locale)));

            foreach ($keys as $key) {
                $forms = self::byBaseKey(self::catalog($locale))[$key];

                if (count($forms) > 1 && ! array_key_exists('other', $forms)) {
                    $withoutOther[] = "{$locale}:{$key}";
                }
            }
        }

        $this->assertSame([], $withoutOther, 'Plural keys missing an _other form: '.implode(', ', $withoutOther));
    }

    public function test_no_translation_value_is_left_empty(): void
    {
        $empty = [];

        foreach (self::LOCALES as $locale) {
            foreach (self::byBaseKey(self::catalog($locale)) as $key => $forms) {
                foreach ($forms as $form => $value) {
                    if (trim($value) === '') {
                        $empty[] = $locale.':'.$key.($form === '' ? '' : "_{$form}");
                    }
                }
            }
        }

        $this->assertSame([], $empty, 'Empty translations: '.implode(', ', $empty));
    }
}
