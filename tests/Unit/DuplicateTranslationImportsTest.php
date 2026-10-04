<?php

namespace Tests\Unit;

use PHPUnit\Framework\TestCase;

/**
 * Structural guard for the translation wiring, mirroring what
 * TranslationCatalogTest does for the locale files.
 *
 * Both failures here are ReferenceErrors at runtime that `npm run build` cannot
 * see: a duplicated import, and a `t()` call with no hook in scope. Vite reports the
 * first as "The symbol useTranslation has already been declared", which reads like
 * a bundler quirk rather than a mistake made while translating. This reports it as
 * a file:line instead.
 *
 * Why the duplicate happens: apply.cjs verifies every pattern against the
 * pre-edit source, so two jobs that each add the import in one file both add it —
 * the second cannot see the first one's output. It cost a real build failure once.
 *
 * Pure PHPUnit, no RefreshDatabase, no HTTP: it reads source, so it stays fast and
 * order-independent.
 */
class DuplicateTranslationImportsTest extends TestCase
{
    private function jsxFiles(): array
    {
        $root = dirname(__DIR__, 2).'/resources/js';
        $files = [];

        $iterator = new \RecursiveIteratorIterator(
            new \RecursiveDirectoryIterator($root, \FilesystemIterator::SKIP_DOTS)
        );

        foreach ($iterator as $file) {
            if ($file->isFile() && str_ends_with($file->getFilename(), '.jsx')) {
                $files[] = $file->getPathname();
            }
        }

        sort($files);

        return $files;
    }

    public function test_no_jsx_file_imports_use_translation_twice(): void
    {
        $failures = [];

        foreach ($this->jsxFiles() as $file) {
            $source = (string) file_get_contents($file);

            // Count real import statements only — a mention of the identifier in
            // code or a comment is not a second import.
            preg_match_all(
                "/import\\s*\\{\\s*useTranslation\\s*\\}\\s*from\\s*['\"]react-i18next['\"]/",
                $source,
                $matches,
                PREG_OFFSET_CAPTURE
            );

            if (count($matches[0]) < 2) {
                continue;
            }

            $line = substr_count(substr($source, 0, $matches[0][1][1]), "\n") + 1;
            $failures[] = sprintf(
                '%s:%d imports useTranslation from react-i18next %d times',
                str_replace(dirname(__DIR__, 2).'/', '', $file),
                $line,
                count($matches[0])
            );
        }

        $this->assertSame(
            [],
            $failures,
            "Duplicate useTranslation imports. apply.cjs verifies every pattern against\n"
            .'the pre-edit source, so two jobs that each add this import in one file will'
            ."\n"
            .'both add it. Inject the hook once, separately, then apply the string swaps.'
            ."\n"
            .implode("\n", $failures)
        );
    }

    public function test_no_jsx_file_calls_t_without_destructuring_it(): void
    {
        $failures = [];

        foreach ($this->jsxFiles() as $file) {
            $source = (string) file_get_contents($file);

            // A `t(` call with no destructure anywhere in the file means the import
            // is missing or the hook landed in the wrong scope. Either way it is a
            // runtime ReferenceError that the bundler will not catch.
            if (! preg_match('/\bt\s*\(/', $source)) {
                continue;
            }

            // Both destructuring styles count. `const { t, i18n } = useTranslation()`
            // is what LanguageSwitcher and Setup/Wizard use, because they need i18n
            // as well as t — matching only `{ t }` would flag them as broken when
            // they are the two files in the app doing this correctly.
            $destructured = preg_match(
                '/const\s*\{[^}]*\bt\b[^}]*\}\s*=\s*useTranslation\(\)/',
                $source
            );

            if (! $destructured) {
                $failures[] = str_replace(dirname(__DIR__, 2).'/', '', $file);
            }
        }

        $this->assertSame(
            [],
            $failures,
            "These files call t() but never destructure it from useTranslation().\n"
            .implode("\n", $failures)
        );
    }
}
