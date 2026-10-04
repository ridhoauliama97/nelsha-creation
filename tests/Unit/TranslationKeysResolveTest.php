<?php

namespace Tests\Unit;

use PHPUnit\Framework\TestCase;

/**
 * Every literal translation key in the interface must exist in the catalogue.
 *
 * TranslationCatalogTest proves the two locale files agree with each other. Both
 * can be missing the same key and stay green, because neither is compared against
 * the code that reads them — so a call site can name a key nobody ever added and
 * the interface renders the raw dotted path. Four of those shipped:
 *
 *   permissions.title                    Permissions/Index, a column header
 *   users.confirmPasswordPlaceholder     Users/Create, whose placeholder
 *   documentation.untranslatedFallback   both documentation readers
 *   roles.gridView / roles.listView      the Roles view toggle, still English in id
 *
 * Only the last pair was found by reading; the rest came out of a throwaway scan.
 * That is the whole argument for this test: the failure is invisible at build time,
 * invisible to `npm run lint`, and invisible until a reader is looking at it.
 *
 * Scope is deliberately literal keys only. A key built from a template literal or
 * a variable cannot be resolved without running the component, so it is skipped —
 * which is also why Utils/tours.js needs handling rather than an exemption.
 *
 * Pure PHPUnit, no RefreshDatabase, no HTTP: it reads source.
 */
class TranslationKeysResolveTest extends TestCase
{
    private const LOCALES = ['en', 'id'];

    /**
     * i18next plural suffixes. Indonesian has a single form and carries only
     * `_other`; English carries `_one` and `_other`. So `foo_one`/`foo_other` both
     * satisfy a lookup of `foo`.
     */
    private const PLURAL_SUFFIXES = ['zero', 'one', 'two', 'few', 'many', 'other'];

    /** @return array<int, string> */
    private function sourceFiles(): array
    {
        $root = dirname(__DIR__, 2).'/resources/js';
        $files = [];

        $iterator = new \RecursiveIteratorIterator(
            new \RecursiveDirectoryIterator($root, \FilesystemIterator::SKIP_DOTS)
        );

        foreach ($iterator as $file) {
            $name = $file->getFilename();

            // The locale JSON is the catalogue, not a consumer of it.
            if ($file->isFile() && (str_ends_with($name, '.jsx') || str_ends_with($name, '.js'))) {
                $files[] = $file->getPathname();
            }
        }

        sort($files);

        return $files;
    }

    private function relative(string $file): string
    {
        return str_replace(dirname(__DIR__, 2).'/', '', $file);
    }

    /**
     * @return array<string, mixed>
     */
    private function catalog(string $locale): array
    {
        $path = dirname(__DIR__, 2)."/resources/js/i18n/locales/{$locale}.json";

        self::assertFileExists($path, "Missing locale file: {$locale}.json");

        $decoded = json_decode(file_get_contents($path), true);

        self::assertIsArray($decoded, "{$locale}.json is not valid JSON.");

        return $decoded;
    }

    /**
     * Does this dotted path resolve in the catalogue?
     *
     * The final hop accepts any plural form, because that is how i18next finds
     * `groupCount` from `groupCount_one`.
     */
    private static function resolves(array $catalog, string $path): bool
    {
        $segments = explode('.', $path);
        $node = $catalog;

        foreach ($segments as $depth => $segment) {
            if (! is_array($node) || ! array_key_exists($segment, $node)) {
                if ($depth !== count($segments) - 1 || ! is_array($node)) {
                    return false;
                }

                foreach (self::PLURAL_SUFFIXES as $suffix) {
                    if (array_key_exists($segment."_{$suffix}", $node)) {
                        return true;
                    }
                }

                return false;
            }

            $node = $node[$segment];
        }

        return true;
    }

    /**
     * The key prefix a file prepends inside its own `t` helper, if any.
     *
     * Utils/tours.js does `const t = (key) => i18n.t(`tour.${key}`)`, so every
     * `t('dashboard.title')` in it means `tour.dashboard.title`. Treating those as
     * absolute is how the first version of this scan reported 45 missing keys that
     * were all present.
     */
    private static function keyPrefix(string $source): string
    {
        if (preg_match('/const\s+t\s*=\s*\(\s*\w+\s*\)\s*=>\s*\w+\.t\(\s*`([A-Za-z0-9_]+)\.\$\{/', $source, $m)) {
            return $m[1];
        }

        return '';
    }

    /**
     * Blank out comments so prose about t() is not counted as a call.
     *
     * String-aware: `//` inside 'https://…' must not swallow the rest of the line,
     * or a real call on that line goes unseen — the same defect fixed in
     * DuplicateTranslationImportsTest.
     */
    private static function stripComments(string $source): string
    {
        $out = '';
        $length = strlen($source);
        $i = 0;

        while ($i < $length) {
            $char = $source[$i];

            if ($char === "'" || $char === '"' || $char === '`') {
                $quote = $char;
                $out .= $char;
                $i++;

                while ($i < $length) {
                    $out .= $source[$i];

                    if ($source[$i] === '\\') {
                        $out .= $source[$i + 1] ?? '';
                        $i += 2;

                        continue;
                    }

                    if ($source[$i] === $quote) {
                        $i++;

                        break;
                    }

                    $i++;
                }

                continue;
            }

            if ($char === '/' && ($source[$i + 1] ?? '') === '/' && ($source[$i - 1] ?? '') !== ':') {
                $end = strpos($source, "\n", $i);
                $i = $end === false ? $length : $end;

                continue;
            }

            if ($char === '/' && ($source[$i + 1] ?? '') === '*') {
                $end = strpos($source, '*/', $i + 2);
                $i = $end === false ? $length : $end + 2;

                continue;
            }

            $out .= $char;
            $i++;
        }

        return $out;
    }

    public function test_every_literal_translation_key_exists_in_the_catalogue(): void
    {
        $catalogs = [];

        foreach (self::LOCALES as $locale) {
            $catalogs[$locale] = $this->catalog($locale);
        }

        $unresolved = [];
        $skippedPrefixes = [];

        foreach ($this->sourceFiles() as $file) {
            $source = (string) file_get_contents($file);
            $stripped = self::stripComments($source);
            $prefix = self::keyPrefix($source);

            if ($prefix !== '') {
                $skippedPrefixes[] = $prefix.'* ('.$this->relative($file).')';
            }

            // Only a literal dotted key. The lookbehind rejects `toast(`, `format(`
            // and any other identifier ending in t, and the required dot rejects
            // single-word keys that could be anything.
            preg_match_all(
                '/(?<![\w$])(?:i18n\.)?t\(\s*\'([A-Za-z0-9_]+(?:\.[A-Za-z0-9_]+)+)\'/',
                $stripped,
                $matches,
                PREG_OFFSET_CAPTURE
            );

            foreach ($matches[1] as [$key, $offset]) {
                $path = $prefix === '' ? $key : $prefix.'.'.$key;
                $absent = [];

                foreach (self::LOCALES as $locale) {
                    if (! self::resolves($catalogs[$locale], $path)) {
                        $absent[] = $locale;
                    }
                }

                if ($absent !== []) {
                    $unresolved[] = sprintf(
                        '%s:%d %s (absent from: %s)',
                        $this->relative($file),
                        substr_count(substr($stripped, 0, $offset), "\n") + 1,
                        $path,
                        implode(', ', $absent)
                    );
                }
            }
        }

        $message = "These literal t() keys do not resolve, so the interface renders the raw\n"
            ."dotted path to the reader. Both locale files can be missing the same key\n"
            ."and still agree with each other, which is why catalogue parity alone does\n"
            ."not catch this.\n";

        if ($skippedPrefixes !== []) {
            $message .= "\nKey prefixes this scan resolved against:\n  ".implode("\n  ", $skippedPrefixes)."\n";
        }

        $message .= "\n".implode("\n", $unresolved);

        $this->assertSame([], $unresolved, $message);
    }
}
