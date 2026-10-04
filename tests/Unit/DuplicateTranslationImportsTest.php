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
     * The arrow branch also accepts a memo()/forwardRef() wrapper, because
     * `const Row = memo((props) => …)` declares a component just as much as
     * `function Row()` does.
     *
     * @return array<int, array{0:int,1:string}> byte offset and the captured name
     */
    private function declarations(string $source): array
    {
        preg_match_all(
            '/^(?:export\s+(?:default\s+)?)?(?:'
            // function Name(…) {   /   export default function Name(…)
            .'function\s+([A-Za-z_$][\w$]*)'
            .'|const\s+([A-Za-z_$][\w$]*)\s*=\s*'
            // An optional HOC wrapper, then either a function expression or an arrow.
            // memo(function Row() {…}) declares a component just as much as a bare
            // arrow does, and skipping it hid a real class of bug.
            .'(?:(?:memo|forwardRef|useMemo|useCallback)\s*\(\s*)?'
            .'(?:'
            .'function\s+[A-Za-z_$][\w$]*\s*\('
            .'|(?:\([^)]*\)|[A-Za-z_$][\w$]*)\s*=>'
            .')'
            .')/m',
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
     * The parameter list of a declaration's signature, or null when there is none.
     *
     * Two things this has to get right, both learned the hard way:
     *
     * - Parens must balance. A `[^)]*` scan stops at the `)` belonging to a call in
     *   an earlier default value — `const helper = (a = f(1), t) => …` — and never
     *   reaches `t` at all.
     * - A wrapper call must be unwrapped. Scanning `forwardRef((props, ref) => …`
     *   as if it were a parameter list balances all the way out to the closing paren
     *   of forwardRef, which swallows the whole function body — so a bare `t` inside
     *   the body then looks like a parameter named `t` and the bug is missed.
     *
     * The list is only accepted when what follows it is `=>` or `{`. That is what
     * distinguishes a signature from a call, and it is the check that makes the
     * wrapper case work.
     */
    private function parameters(string $segment): ?string
    {
        $rest = ltrim($segment);

        if (! preg_match(
            '/^(?:export\s+(?:default\s+)?)?(?:function\s+[\w$]+|const\s+[\w$]+\s*=\s*)/',
            $rest,
            $head
        )) {
            return null;
        }

        $rest = ltrim(substr($rest, strlen($head[0])));

        while (preg_match('/^(?:memo|forwardRef|useMemo|useCallback)\s*\(\s*/', $rest, $wrapper)) {
            $rest = ltrim(substr($rest, strlen($wrapper[0])));
        }

        // A function expression's name sits between the wrapper and its parameters.
        $rest = preg_replace('/^function\s+[\w$]*\s*/', '', $rest) ?? $rest;

        $start = strpos($rest, '(');
        if ($start === false) {
            return null;
        }

        $depth = 0;
        $close = null;
        $length = strlen($rest);

        for ($i = $start; $i < $length; $i++) {
            $char = $rest[$i];

            if ($char === '(' || $char === '[' || $char === '{') {
                $depth++;
            } elseif ($char === ')' || $char === ']' || $char === '}') {
                $depth--;

                if ($depth === 0) {
                    $close = $i;
                    break;
                }
            }
        }

        if ($close === null) {
            return null;
        }

        $after = ltrim(substr($rest, $close + 1));

        if (! preg_match('/^(?:=>|\{)/', $after)) {
            return null;
        }

        return substr($rest, $start, $close - $start + 1);
    }

    /**
     * Does this segment bind `t` to something?
     *
     * Two legitimate ways, and both are load-bearing in this repo:
     *
     *   const { t } = useTranslation()            the hook
     *   const { t, i18n } = useTranslation()      the hook, plus i18n
     *   const statusBadge = (status, t) => …      passed in, Utils/Menu.jsx style
     *
     * The first two are one statement with different binding widths, so the pattern
     * deliberately allows other names between the braces — matching only `{ t }` once
     * flagged LanguageSwitcher and Setup/Wizard, which are the two files in the app
     * doing this correctly, because they call i18n.changeLanguage as well as t.
     *
     * The third is why a segment may pass without the hook at all: every
     * module-scope label helper in this codebase (discountLabel, statusBadge,
     * agingBucketLabel, …) takes `t` as an argument, because a hook cannot be called
     * outside a component. AGENTS.md documents that arrangement.
     */
    private function bindsT(string $segment): bool
    {
        if (preg_match('/const\s*\{[^}]*\bt\b[^}]*\}\s*=\s*useTranslation\(\)/', $segment)) {
            return true;
        }

        $parameters = $this->parameters($segment);

        return $parameters !== null
            && (bool) preg_match('/(?<![\w$])\bt\b(?![\w$])/', $parameters);
    }

    /**
     * Byte ranges of comments, so prose like "call t('x') here" in a comment is not
     * mistaken for a call.
     *
     * String-aware on purpose. A naive scan of `//` finds the one in
     * `'https://wa.me/?text=' + t('share')` and blanks the rest of the line — hiding
     * a real call, which is the direction that misses bugs rather than reporting
     * them. Tracked literals: ', ", `.
     *
     * Regex literals are not tracked, so a regex containing // could still be
     * misread. The `://` guard covers the common case, and the remaining error
     * direction is a false positive on a commented-out call, which is safe.
     *
     * @return array<int, array{0:int,1:int}>
     */
    private function comments(string $source): array
    {
        $ranges = [];
        $length = strlen($source);
        $i = 0;

        while ($i < $length) {
            $char = $source[$i];

            // A string literal: skip to its closing quote, honouring backslash escapes
            // and, in a template literal, ${…} interpolation which may itself hold a
            // call like t('x').
            if ($char === "'" || $char === '"' || $char === '`') {
                $i = $this->skipString($source, $i);

                continue;
            }

            // `://` is a URL, not the start of a comment. Without this a JSX text
            // node or attribute would look like a line comment.
            if ($char === '/' && ($source[$i + 1] ?? '') === '/' && ($source[$i - 1] ?? '') !== ':') {
                $end = strpos($source, "\n", $i);
                $end = $end === false ? $length : $end;
                $ranges[] = [$i, $end];
                $i = $end;

                continue;
            }

            if ($char === '/' && ($source[$i + 1] ?? '') === '*') {
                $end = strpos($source, '*/', $i + 2);
                $end = $end === false ? $length : $end + 2;
                $ranges[] = [$i, $end];
                $i = $end;

                continue;
            }

            $i++;
        }

        return $ranges;
    }

    /**
     * Index just past the string literal starting at $start.
     */
    private function skipString(string $source, int $start): int
    {
        $quote = $source[$start];
        $length = strlen($source);
        $i = $start + 1;

        while ($i < $length) {
            $char = $source[$i];

            if ($char === '\\') {
                $i += 2;

                continue;
            }

            // A template literal's ${…} can contain a call. Recurse into it so the
            // braces' contents are scanned as code rather than swallowed as string.
            if ($quote === '`' && $char === '$' && ($source[$i + 1] ?? '') === '{') {
                $depth = 0;
                for (; $i < $length; $i++) {
                    if ($source[$i] === '{') {
                        $depth++;
                    } elseif ($source[$i] === '}') {
                        $depth--;
                        if ($depth === 0) {
                            break;
                        }
                    } elseif ($source[$i] === "'" || $source[$i] === '"' || $source[$i] === '`') {
                        $i = $this->skipString($source, $i) - 1;
                    }
                }
                $i++;

                continue;
            }

            if ($char === $quote) {
                return $i + 1;
            }

            $i++;
        }

        return $length;
    }

    /**
     * Offsets of real `t(` calls in a segment, with comments blanked out.
     *
     * @return array<int> byte offsets
     */
    private function callsToT(string $segment): array
    {
        $stripped = '';
        $cursor = 0;

        foreach ($this->comments($segment) as [$start, $end]) {
            $stripped .= substr($segment, $cursor, $start - $cursor);
            $stripped .= str_repeat(' ', $end - $start);
            $cursor = $end;
        }
        $stripped .= substr($segment, $cursor);

        // A leading dot, quote or backtick means a property or a string, not the hook.
        preg_match_all('/(?<![\w$.\'"`])t\s*\(/', $stripped, $matches, PREG_OFFSET_CAPTURE);

        return array_map(static fn ($hit) => $hit[1], $matches[0]);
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
     * actually happened four times during this work: a sub-component declared above
     * the page — ChartCard in Insights, RoleCard and PermissionPicker in Roles,
     * UserCard in Users, KeyValueTable in AuditLogs, CustomerHistoryButton in the POS
     * history panel — calling t() while only the page component destructured it. Each
     * is a runtime ReferenceError, and a file-global check passes every one of them
     * because the page component somewhere in the same file binds the name.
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

                if ($calls === [] || $this->bindsT($segment)) {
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
     * Every case is a shape that occurs in this repo, or a bug that actually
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
                "const label = (t) => t('a.b');",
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

            // A parameter list whose earlier default holds a call: a `[^)]*` scan
            // stops at f()'s own paren and never reaches t.
            't parameter after a default whose value is a call' => [
                "const helper = (a = f(1), t) => t('a.b');",
                true,
            ],

            // '//' inside a string is a URL, not a comment. Treating it as one blanks
            // the rest of the line and hides a real call.
            'url in a string, call later on the same line, hook present' => [
                <<<'JSX'
                export default function Page() {
                    const { t } = useTranslation();
                    const url = 'https://wa.me/?text=' + t('share');
                    return <a href={url}>x</a>;
                }
                JSX,
                true,
            ],

            'a string containing a block-comment opener' => [
                <<<'JSX'
                export default function Page() {
                    const { t } = useTranslation();
                    const re = '/* not a comment */';
                    return <p>{t('a')}{re}</p>;
                }
                JSX,
                true,
            ],

            'export const arrow component' => [
                <<<'JSX'
                export const Row = ({ id }) => {
                    const { t } = useTranslation();
                    return <p>{t('a.b')}</p>;
                };
                JSX,
                true,
            ],

            // A helper declared after its caller, which is how this repo orders them.
            'menu-style helper taking t, declared after its caller' => [
                <<<'JSX'
                export default function Menu() {
                    const { t } = useTranslation();
                    return <ul>{[1, 2].map((k) => renderRow(k, t))}</ul>;
                }
                const renderRow = (key, t) => <li>{t(`nav.${key}`)}</li>;
                JSX,
                true,
            ],

            // --- must fail: the bugs ---

            // A sub-component reaching for the page's hook. This is the one that
            // happened five times and that a file-global check cannot see.
            'sub-component borrows the page hook' => [
                <<<'JSX'
                function ChartCard({ title }) {
                    return <div>{title}{t('x')}</div>;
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

            // The '//'-in-a-string case, in the direction that matters: a real call
            // must still be found, or the bug is missed.
            'url in a string, call later on the same line, no hook' => [
                <<<'JSX'
                export default function Page() {
                    const url = 'https://wa.me/?text=' + t('share');
                    return <a href={url}>x</a>;
                }
                JSX,
                false,
            ],

            // Declaration shapes a column-zero scan used to skip.
            'component wrapped in memo()' => [
                <<<'JSX'
                const Row = memo(function Row({ id }) {
                    return <p>{t('a.b')}</p>;
                });
                export default function Page() {
                    const { t } = useTranslation();
                    return <Row id={1} />;
                }
                JSX,
                false,
            ],

            'component wrapped in forwardRef()' => [
                <<<'JSX'
                const Row = forwardRef((props, ref) => {
                    return <p>{t('a.b')}</p>;
                });
                export default function Page() {
                    const { t } = useTranslation();
                    return <Row />;
                }
                JSX,
                false,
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
        $declarations = $this->declarations($source);

        foreach ($declarations as $index => [$offset, $name]) {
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
