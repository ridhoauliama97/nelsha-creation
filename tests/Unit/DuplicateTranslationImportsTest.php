<?php

namespace Tests\Unit;

use PHPUnit\Framework\Attributes\DataProvider;
use PHPUnit\Framework\TestCase;

/**
 * Structural guard for the translation wiring, mirroring what
 * TranslationCatalogTest does for the locale files.
 *
 * Both failures here are ReferenceErrors at runtime that `npm run build` cannot
 * see. Vite reports the duplicate import as "The symbol useTranslation has already
 * been declared", which reads like a bundler quirk rather than a mistake made while
 * translating. This reports it as a file:line instead.
 *
 * Why the duplicate happens: apply.cjs verifies every pattern against the
 * pre-edit source, so two jobs that each add the import in one file both add it —
 * the second cannot see the first one's output. It cost a real build failure.
 *
 * Pure PHPUnit, no RefreshDatabase, no HTTP: it reads source, so it stays fast and
 * order-independent.
 */
class DuplicateTranslationImportsTest extends TestCase
{
    /** @return array<string> */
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

    private function relative(string $file): string
    {
        return str_replace(dirname(__DIR__, 2).'/', '', $file);
    }

    private function lineOf(string $source, int $offset): int
    {
        return substr_count(substr($source, 0, $offset), "\n") + 1;
    }

    /**
     * The top-level declarations in a JSX file, in source order.
     *
     * Anchored at column zero on purpose: those are the module-scope components and
     * helper functions, which is exactly the granularity at which `t` has to be in
     * scope. An indented `const` is a local closure, and a `t` it closes over comes
     * from an enclosing one.
     *
     * @return array<int, array{0:int,1:string}> byte offset and the captured name
     */
    private function declarations(string $source): array
    {
        preg_match_all(
            '/^(?:export\s+(?:default\s+)?)?(?:function\s+([A-Za-z_$][\w$]*)|const\s+([A-Za-z_$][\w$]*)\s*=\s*(?:\([^)]*\)|[A-Za-z_$][\w$]*)\s*=>)/m',
            $source,
            $matches,
            PREG_OFFSET_CAPTURE | PREG_SET_ORDER
        );

        $found = [];
        foreach ($matches as $match) {
            $found[] = [$match[0][1], $match[1][0] !== '' ? $match[1][0] : $match[2][0]];
        }

        return $found;
    }

    /**
     * Does this segment of source have `t` bound to something?
     *
     * Two legitimate ways, and both are load-bearing in this repo:
     *
     *   const { t } = useTranslation()            the hook
     *   const { t, i18n } = useTranslation()      the hook, plus i18n
     *   const label = (rule, t) => …               passed in, Utils/Menu.jsx style
     *
     * The first two are the same statement with a wider binding list, so the
     * pattern deliberately allows other names between the braces — matching only
     * `{ t }` once flagged LanguageSwitcher and Setup/Wizard, which are the two
     * files in the app doing this correctly, because they call i18n.changeLanguage
     * and need it alongside t.
     *
     * The third is why a segment is allowed to pass without the hook at all: the
     * whole batch of module-scope label helpers (discountLabel, statusBadge,
     * agingBucketLabel and friends) takes `t` as an argument because a hook cannot
     * be called outside a component. AGENTS.md documents that arrangement.
     */
    private function bindsT(string $segment): bool
    {
        // The hook, with any number of siblings destructured alongside t.
        if (preg_match('/const\s*\{[^}]*\bt\b[^}]*\}\s*=\s*useTranslation\(\)/', $segment)) {
            return true;
        }

        // `t` as a parameter in the declaration's own signature, e.g.
        // `const statusBadge = (status, t) => {` or `function Menu({ t }) {`.
        // Anchored to the header so a `t` inside the body cannot satisfy this.
        if (preg_match('/^\s*(?:const\s+[\w$]+\s*=\s*|\w+\s*=\s*)?\([^)]*\bt\b[^)]*\)\s*=>/m', $segment)) {
            return true;
        }

        return (bool) preg_match('/^\s*function\s+\w+\s*\([^)]*\bt\b[^)]*\)/m', $segment);
    }

    /**
     * Calls to `t(` in a segment, skipping comments.
     *
     * @return array<int> byte offsets
     */
    private function callsToT(string $segment): array
    {
        $stripped = '';
        $offset = 0;
        foreach ($this->comments($segment) as [$start, $end]) {
            $stripped .= substr($segment, $offset, $start - $offset);
            $stripped .= str_repeat(' ', $end - $start);
            $offset = $end;
        }
        $stripped .= substr($segment, $offset);

        preg_match_all('/(?<![\w$.\'"`])t\s*\(/', $stripped, $matches, PREG_OFFSET_CAPTURE);

        return array_map(static fn ($m) => $m[1], $matches[0]);
    }

    /**
     * Byte ranges of /* *\/ and // comments, so prose like "call t('x')" in a
     * comment cannot be mistaken for a call.
     *
     * @return array<int, array{0:int,1:int}>
     */
    private function comments(string $source): array
    {
        $ranges = [];
        $length = strlen($source);
        $offset = 0;

        while ($offset < $length) {
            $block = strpos($source, '/*', $offset);
            $line = strpos($source, '//', $offset);

            if ($block === false && $line === false) {
                break;
            }

            // Ignore a "//" that is inside a string or a URL, and a "/*" that opens
            // after a "*", which is the tail of a block comment we already found.
            $start = false;
            if ($block !== false && $block < ($line === false ? PHP_INT_MAX : $line)) {
                if ($block === 0 || ! in_array($source[$block - 1], ['*', ':', '/'], true)) {
                    $end = strpos($source, '*/', $block + 2);
                    $end = $end === false ? $length : $end + 2;
                    $ranges[] = [$block, $end];
                    $offset = $end;

                    continue;
                }
            }
            $start = $line;

            if ($start !== false) {
                $end = strpos($source, "\n", $start);
                $end = $end === false ? $length : $end;
                $ranges[] = [$start, $end];
                $offset = $end;
            }
        }

        return $ranges;
    }

    public function test_no_jsx_file_imports_use_translation_twice(): void
    {
        $failures = [];

        foreach ($this->jsxFiles() as $file) {
            $source = (string) file_get_contents($file);

            // Real import statements only — a mention of the identifier in code or
            // a comment is not a second import.
            preg_match_all(
                "/import\\s*\\{\\s*useTranslation\\s*\\}\\s*from\\s*['\"]react-i18next['\"]/",
                $source,
                $matches,
                PREG_OFFSET_CAPTURE
            );

            if (count($matches[0]) < 2) {
                continue;
            }

            $failures[] = sprintf(
                '%s:%d imports useTranslation from react-i18next %d times',
                $this->relative($file),
                $this->lineOf($source, $matches[0][1][1]),
                count($matches[0])
            );
        }

        $this->assertSame(
            [],
            $failures,
            "Duplicate useTranslation imports. apply.cjs verifies every pattern against\n"
            .'the pre-edit source, so two jobs that each add this import in one file will'
            ."\n"
            .'both add it. Inject the hook once, separately, then apply the string swaps.'."\n"
            .implode("\n", $failures)
        );
    }

    /**
     * Every declaration that calls t() must bind it in its own scope.
     *
     * Per declaration, not per file. A file-level check cannot see the bug that
     * actually happened four times during this work: a sub-component declared
     * above the page — ChartCard in Insights, RoleCard and PermissionPicker in
     * Roles, UserCard in Users, KeyValueTable in AuditLogs — calling t() while
     * only the page component destructured it. Each of those is a runtime
     * ReferenceError, and a file-global check passes all of them because the page
     * component somewhere in the same file binds the name.
     */
    public function test_every_declaration_using_t_binds_it_in_its_own_scope(): void
    {
        $failures = [];

        foreach ($this->jsxFiles() as $file) {
            $source = (string) file_get_contents($file);
            $declarations = $this->declarations($source);

            foreach ($declarations as $index => [$offset, $name]) {
                $end = $declarations[$index + 1][0] ?? strlen($source);
                $segment = substr($source, $offset, $end - $offset);

                $calls = $this->callsToT($segment);
                if ($calls === []) {
                    continue;
                }

                if ($this->bindsT($segment)) {
                    continue;
                }

                $failures[] = sprintf(
                    '%s:%d %s() calls t() but never binds it — no useTranslation() '
                    .'destructure and no t parameter in its own signature',
                    $this->relative($file),
                    $this->lineOf($source, $offset + $calls[0]),
                    $name
                );
            }
        }

        $this->assertSame(
            [],
            $failures,
            "These declarations call t() with nothing bound to the name in their own\n"
            ."scope. A sub-component cannot reach its page component's hook, so this is a\n"
            ."runtime ReferenceError even though the file imports and destructures t\n"
            ."somewhere. Give it its own useTranslation(), or pass t in as a parameter.\n"
            .implode("\n", $failures)
        );
    }

    /**
     * The guard is itself tested, because a check that cries wolf is worse than no
     * check — a false positive on correct code gets "fixed" by editing the working
     * file, which is how LanguageSwitcher and Setup/Wizard were nearly broken by a
     * version of this test that matched only `{ t }`.
     *
     * Each case is a shape that actually occurs in this repo, or a bug that actually
     * happened while doing this work.
     *
     * @return array<string, array{0:string,1:bool}>
     */
    public static function scopeShapes(): array
    {
        return [
            // --- must pass: correct code ---

            'hook destructures t alone' => [
                <<<'JSX'
                export default function Show({ row }) {
                    const { t } = useTranslation();
                    return <span>{t('a.b')}</span>;
                }
                JSX,
                true,
            ],

            // The case that broke the previous version of this test. Both files are
            // correct: they need i18n for changeLanguage as well as t.
            'hook destructures t alongside i18n' => [
                <<<'JSX'
                export default function LanguageSwitcher() {
                    const { t, i18n } = useTranslation();
                    return <button title={t('a.b')}>{i18n.language}</button>;
                }
                JSX,
                true,
            ],

            // Module-scope label helper taking t by argument — the Utils/Menu.jsx
            // arrangement, used by discountLabel, statusBadge, agingBucketLabel.
            't passed in as a parameter' => [
                <<<'JSX'
                const statusBadge = (status, t) => {
                    return <span>{t(`status.${status}`)}</span>;
                };
                JSX,
                true,
            ],

            't passed as the only parameter' => [
                <<<'JSX'
                const label = (t) => t('a.b');
                JSX,
                true,
            ],

            'destructured prop named t in a signature' => [
                <<<'JSX'
                function Row({ t }) {
                    return <span>{t('a.b')}</span>;
                }
                JSX,
                true,
            ],

            // --- must fail: the bugs ---

            // A sub-component reaching for the page's hook. This is the one that
            // happened four times and that a file-global check cannot see.
            'sub-component borrows the page hook' => [
                <<<'JSX'
                function ChartCard({ title }) {
                    return <div>{title}<EmptyState message={t('x')} /></div>;
                }
                export default function Insights() {
                    const { t } = useTranslation();
                    return <ChartCard title="a" />;
                }
                JSX,
                false,
            ],

            'module-scope helper calls t with no binding' => [
                <<<'JSX'
                const helper = (value) => t('a.b', { value });
                export default function Page() {
                    const { t } = useTranslation();
                    return <p>{helper(1)}</p>;
                }
                JSX,
                false,
            ],

            // The whole file forgot the hook.
            'no hook anywhere' => [
                <<<'JSX'
                export default function Page() {
                    return <p>{t('a.b')}</p>;
                }
                JSX,
                false,
            ],

            // A comment mentioning t('…') must not count as a call.
            't mentioned only in a comment' => [
                <<<'JSX'
                // Previously: toast.error("Product not found: " + barcode)
                /* Call t('x') here one day. */
                export default function Page() {
                    return <p>hello</p>;
                }
                JSX,
                true,
            ],
        ];
    }

    /**
     * @param  string  $source  a whole (small) JSX file
     * @param  bool  $expectClean  whether the scope check should find nothing wrong
     */
    #[DataProvider('scopeShapes')]
    public function test_the_scope_check_accepts_and_rejects_the_right_shapes(
        string $source,
        bool $expectClean
    ): void {
        $failures = [];

        foreach ($this->declarations($source) as $index => [$offset, $name]) {
            $declarations = $this->declarations($source);
            $end = $declarations[$index + 1][0] ?? strlen($source);
            $segment = substr($source, $offset, $end - $offset);

            if ($this->callsToT($segment) === []) {
                continue;
            }
            if ($this->bindsT($segment)) {
                continue;
            }

            $failures[] = $name;
        }

        $this->assertSame(
            $expectClean,
            $failures === [],
            $expectClean
                ? 'expected no failures, got: '.implode(', ', $failures)
                : 'expected failures, got none'
        );
    }
}
