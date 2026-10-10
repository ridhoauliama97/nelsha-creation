<?php

namespace Tests\Feature\Public;

use PHPUnit\Framework\Attributes\DataProvider;
use PHPUnit\Framework\Attributes\Test;
use Tests\TestCase;

/**
 * Guards the guest-facing pages: everything they render must come from the
 * locale files, and both locales must carry the same key set.
 *
 * There is no JS test runner in this repo, so `npm run build` proves only that
 * the JSX compiles. A key that does not exist compiles fine and renders as its
 * own name on the page, which is how `public.welcome.feature.pos.title` shipped
 * reading "public.welcome.features.pos.title" while the JSON said `features`.
 * These assertions are the substitute for rendering the page.
 */
class PublicPageTranslationsTest extends TestCase
{
    /** Layout chrome plus every marketing page PublicLayout renders. */
    private const PUBLIC_SOURCES = [
        'resources/js/Layouts/PublicLayout.jsx',
        'resources/js/Pages/Welcome.jsx',
        'resources/js/Pages/Public/Features.jsx',
        'resources/js/Pages/Public/Roadmap.jsx',
        'resources/js/Pages/Public/Contributing.jsx',
    ];

    private function locale(string $code): array
    {
        return json_decode(
            file_get_contents(resource_path("js/i18n/locales/{$code}.json")),
            true,
            512,
            JSON_THROW_ON_ERROR
        );
    }

    /** @return array<string, string> flat "a.b.c" => value map */
    private function flat(array $node, string $prefix = ''): array
    {
        $out = [];
        foreach ($node as $key => $value) {
            $path = $prefix === '' ? (string) $key : "{$prefix}.{$key}";
            $out += is_array($value) ? $this->flat($value, $path) : [$path => $value];
        }

        return $out;
    }

    /** Flat map of every key under `public.`, with the namespace stripped. */
    private function publicKeys(string $code): array
    {
        $all = $this->flat($this->locale($code));
        $stripped = [];

        foreach ($all as $key => $value) {
            if (str_starts_with($key, 'public.')) {
                $stripped[substr($key, strlen('public.'))] = $value;
            }
        }

        return $stripped;
    }

    private function source(string $path): string
    {
        $full = base_path($path);
        $this->assertFileExists($full);

        return file_get_contents($full);
    }

    /** Strip comments, imports, and className values so only prose is left. */
    private function withoutNoise(string $source): string
    {
        $patterns = [
            '#/\*.*?\*/#s',
            '#//[^\n]*#',
            '#className=(?:"[^"]*"|\{`[^`]*`\}|\{.*?\})#s',
            '#\bfrom\s+["\'][^"\']+["\']#',
        ];

        return preg_replace($patterns, ' ', $source);
    }

    #[Test]
    public function both_locales_carry_the_same_public_keys(): void
    {
        $id = $this->publicKeys('id');
        $en = $this->publicKeys('en');

        $onlyId = array_diff(array_keys($id), array_keys($en));
        $onlyEn = array_diff(array_keys($en), array_keys($id));

        $this->assertSame([], array_values($onlyId), 'Keys present in id.json but not en.json');
        $this->assertSame([], array_values($onlyEn), 'Keys present in en.json but not id.json');
        $this->assertGreaterThan(250, count($id), 'The public subtree looks suspiciously small');
    }

    #[Test]
    public function no_public_key_has_an_empty_translation(): void
    {
        foreach (['id', 'en'] as $code) {
            foreach ($this->publicKeys($code) as $key => $value) {
                $value = (string) $value;

                $this->assertNotSame('', trim($value), "[{$code}] {$key} is empty");
                // Stray whitespace renders as a visible gap at the end of a label
                // and nothing strips it, so it has to fail here.
                $this->assertSame(
                    trim($value),
                    $value,
                    "[{$code}] {$key} has leading or trailing whitespace"
                );
            }
        }
    }

    /**
     * Every literal t('public.…') call site must resolve in both locales.
     */
    #[Test]
    public function every_literal_public_key_resolves_in_both_locales(): void
    {
        $id = $this->publicKeys('id');
        $en = $this->publicKeys('en');

        $missing = [];

        foreach (self::PUBLIC_SOURCES as $path) {
            preg_match_all('/\bt\(\s*[\'"`](public\.[A-Za-z0-9_.]+)[\'"`]/', $this->source($path), $m);

            foreach ($m[1] as $key) {
                $key = substr($key, strlen('public.'));
                if (!array_key_exists($key, $id)) {
                    $missing[] = "{$path}: public.{$key} (id)";
                }
                if (!array_key_exists($key, $en)) {
                    $missing[] = "{$path}: public.{$key} (en)";
                }
            }
        }

        $this->assertSame([], $missing, 'Call sites with no matching key');
    }

    /**
     * The count tables in the JSX decide how many item1..itemN keys are read, so
     * a table that drifts from the JSON silently drops a bullet (or renders the
     * key name for one that has no entry).
     */
    #[Test]
    public function dynamic_item_counts_agree_with_the_locale_files(): void
    {
        $id = $this->publicKeys('id');
        $en = $this->publicKeys('en');
        $problems = [];

        // Welcome screenshots: titleKey on each entry.
        preg_match_all('/titleKey:\s*[\'"](\w+)[\'"]/', $this->source('resources/js/Pages/Welcome.jsx'), $m);
        foreach ($m[1] as $key) {
            foreach (['id' => $id, 'en' => $en] as $code => $tree) {
                $path = "welcome.screenshots.item.{$key}";
                if (!array_key_exists($path, $tree)) {
                    $problems[] = "[{$code}] public.{$path}";
                }
            }
        }

        // Features: FEATURE_COUNT per MODULE_KEYS entry.
        $features = $this->source('resources/js/Pages/Public/Features.jsx');
        preg_match_all('/\{\s*key:\s*[\'"](\w+)[\'"],/', $features, $m);
        $moduleKeys = $m[1];
        $this->assertNotEmpty($moduleKeys, 'MODULE_KEYS not found');

        $counts = [];
        if (preg_match('/const FEATURE_COUNT = \{(.*?)\};/s', $features, $block)) {
            preg_match_all('/(\w+):\s*(\d+)/', $block[1], $pairs, PREG_SET_ORDER);
            // PREG_SET_ORDER rows are [fullMatch, group1, group2], so the name and
            // the number are at 1 and 2 — reading 0 and 1 silently yields
            // ['pos: 9' => 0] and every module then looks uncounted.
            foreach ($pairs as [, $name, $value]) {
                $counts[$name] = (int) $value;
            }
        }

        foreach ($moduleKeys as $key) {
            if (!isset($counts[$key])) {
                $problems[] = "features.module.{$key} has no FEATURE_COUNT entry";

                continue;
            }

            foreach (['id' => $id, 'en' => $en] as $code => $tree) {
                $present = preg_grep(
                    '/^features\.module\.' . preg_quote($key, '/') . '\.item\d+$/',
                    array_keys($tree)
                );

                if (count($present) !== $counts[$key]) {
                    $problems[] = sprintf(
                        '[%s] features.module.%s: FEATURE_COUNT says %d, locale file has %d',
                        $code,
                        $key,
                        $counts[$key],
                        count($present)
                    );
                }
            }
        }

        // Roadmap: RELEASE_KEYS slug + items count.
        $roadmap = $this->source('resources/js/Pages/Public/Roadmap.jsx');
        preg_match_all('/slug:\s*[\'"](\w+)[\'"],\s*items:\s*(\d+)/', $roadmap, $m, PREG_SET_ORDER);
        $this->assertNotEmpty($m, 'RELEASE_KEYS not found');

        foreach ($m as [$slug, $count]) {
            foreach (['id' => $id, 'en' => $en] as $code => $tree) {
                $present = preg_grep(
                    '/^roadmap\.release\.' . preg_quote($slug, '/') . '\.item\d+$/',
                    array_keys($tree)
                );

                if (count($present) !== (int) $count) {
                    $problems[] = sprintf(
                        '[%s] roadmap.release.%s: RELEASE_KEYS says %s, locale file has %d',
                        $code,
                        $slug,
                        $count,
                        count($present)
                    );
                }
            }
        }

        // Roadmap directions.
        preg_match_all('/\{\s*key:\s*[\'"](\w+)[\'"],\s*icon:/', $roadmap, $m);
        foreach ($m[1] as $key) {
            foreach (['id' => $id, 'en' => $en] as $code => $tree) {
                foreach (['title', 'desc'] as $field) {
                    if (!array_key_exists("roadmap.direction.{$key}.{$field}", $tree)) {
                        $problems[] = "[{$code}] public.roadmap.direction.{$key}.{$field}";
                    }
                }
            }
        }

        // Contributing: CHECKLIST_COUNT, BRANCHES, and the named tool keys.
        $contributing = $this->source('resources/js/Pages/Public/Contributing.jsx');

        preg_match('/CHECKLIST_COUNT\s*=\s*(\d+)/', $contributing, $m);
        $this->assertNotEmpty($m, 'CHECKLIST_COUNT not found');

        foreach (['id' => $id, 'en' => $en] as $code => $tree) {
            $present = preg_grep('/^contributing\.checklist\.item\d+$/', array_keys($tree));
            if (count($present) !== (int) $m[1]) {
                $problems[] = sprintf(
                    '[%s] contributing.checklist: CHECKLIST_COUNT says %s, locale file has %d',
                    $code,
                    $m[1],
                    count($present)
                );
            }
        }

        preg_match('/const BRANCHES = \[(.*?)\];/s', $contributing, $m);
        preg_match_all('/[\'"]([^\'"]+)[\'"]/', $m[1], $branches);
        foreach ($branches[1] as $branch) {
            foreach (['id' => $id, 'en' => $en] as $code => $tree) {
                if (!array_key_exists("contributing.gitWorkflow.branches.{$branch}", $tree)) {
                    $problems[] = "[{$code}] public.contributing.gitWorkflow.branches.{$branch}";
                }
            }
        }

        preg_match_all('/key:\s*[\'"](\w+)[\'"],\s*command:/', $contributing, $m);
        foreach ($m[1] as $key) {
            foreach (['id' => $id, 'en' => $en] as $code => $tree) {
                if (!array_key_exists("contributing.testing.tools.{$key}", $tree)) {
                    $problems[] = "[{$code}] public.contributing.testing.tools.{$key}";
                }
            }
        }

        $this->assertSame([], $problems, 'Dynamic keys that do not expand to a real string');
    }

    /**
     * Nav links render through public.nav.<key>, so every NAV_LINKS entry needs
     * a key. A missing one shows the raw key in the navbar.
     */
    #[Test]
    public function every_nav_link_has_a_label(): void
    {
        $source = $this->source('resources/js/Layouts/PublicLayout.jsx');
        preg_match('/NAV_LINKS = \[(.*?)\];/s', $source, $m);
        $this->assertNotEmpty($m, 'NAV_LINKS not found');

        preg_match_all('/key:\s*[\'"](\w+)[\'"]/', $m[1], $keys);
        $this->assertNotEmpty($keys[1]);

        $id = $this->publicKeys('id');
        $en = $this->publicKeys('en');

        foreach ($keys[1] as $key) {
            $this->assertArrayHasKey("nav.{$key}", $id);
            $this->assertArrayHasKey("nav.{$key}", $en);
        }
    }

    /**
     * Indonesian words left inline in a guest page. A handful of proper nouns
     * and shell commands are meant to stay verbatim.
     */
    #[Test]
    public function no_indonesian_prose_is_hardcoded_in_the_public_pages(): void
    {
        $allowed = [
            'Nelsha Creations',
            'Nelsha Creations.web.id',
            'Arya Dwi Putra',
            'Ridho Aulia Mahqoma Angkat',
            'php artisan test',
            'vendor/bin/pint',
            'migrate --seed',
            'admin.nelsha@gmail.com',
            'cashier.nelsha@gmail.com',
            'bash',
            'main',
            'development',
            'feature/*',
            'fix/*',
            'release/*',
            'noopener noreferrer',
            'Laravel 13',
            'Inertia.js 3',
            'React 19',
            'Tailwind CSS',
            'PostgreSQL',
            'PWA',
            'MIT',
        ];

        // Indonesian words split by how unambiguous they are.
        //
        // Function words appear in no English sentence, so one hit in a
        // user-facing fragment is already proof. Nouns need two, because a few
        // double as product or path names (/dokumentasi is a route, "POS" is a
        // category label) and would otherwise fire on every build.
        $functionWords = ['dan', 'yang', 'untuk', 'dengan', 'dari', 'pada', 'adalah', 'atau', 'ini'];
        $nouns = [
            'fitur',
            'halaman',
            'dokumentasi',
            'kontribusi',
            'laporan',
            'transaksi',
            'pengguna',
            'pengaturan',
            'stok',
            'produk',
        ];

        $suspects = [];

        foreach (self::PUBLIC_SOURCES as $path) {
            $clean = $this->withoutNoise($this->source($path));

            preg_match_all('/>\s*([^<>{}=\'"\n]{6,}?)\s*</', $clean, $textNodes);
            $fragments = array_merge(
                $textNodes[1],
                preg_split('/\s+/', strip_tags($clean))
            );

            foreach ($fragments as $fragment) {
                $fragment = trim($fragment);

                if (strlen($fragment) < 6 || in_array($fragment, $allowed, true)) {
                    continue;
                }
                // An identifier, a class token, or a URL: every character is in
                // this set. It is anchored, because an unanchored preg_match only
                // asks whether *some* character matches, which is true of nearly
                // every fragment and would skip the whole file. It is delimited
                // with ~ because the set contains both / and #, either of which
                // would otherwise close the pattern early.
                if (preg_match('~^[A-Za-z0-9@/:%._{}()\[\]<>=+*#!&-]+$~', $fragment)) {
                    continue;
                }
                if (str_starts_with($fragment, 'public.')) {
                    continue;
                }

                $hits = static fn(array $words) => array_filter(
                    $words,
                    fn($word) => (bool) preg_match('/\b' . preg_quote($word, '/') . '\b/i', $fragment)
                );

                if ($hits($functionWords) !== [] || count($hits($nouns)) >= 2) {
                    $suspects[] = "{$path}: {$fragment}";
                }
            }
        }

        $this->assertSame([], $suspects, 'Hardcoded Indonesian prose in a guest-facing page');
    }

    /**
     * The theme toggle belongs immediately left of the Star button, per the
     * navbar layout. Both controls must be present at all.
     */
    #[Test]
    public function the_public_navbar_carries_a_theme_toggle_and_a_language_switcher(): void
    {
        $layout = $this->source('resources/js/Layouts/PublicLayout.jsx');

        $this->assertStringContainsString(
            '<ThemeToggle',
            $layout,
            'PublicLayout does not render a ThemeToggle'
        );
        $this->assertStringContainsString(
            '<LanguageSwitcher',
            $layout,
            'PublicLayout does not render a LanguageSwitcher'
        );

        $themeAt = strpos($layout, '<ThemeToggle');
        // Search for the Star button *after* the toggle: IconStar also appears
        // in the import list at the top of the file, which is always earlier and
        // would make this assertion pass no matter where the button sits.
        $starAt = strpos($layout, 'IconStar', $themeAt);

        $this->assertNotFalse($themeAt, 'ThemeToggle not rendered');
        $this->assertNotFalse($starAt, 'Star button not rendered');
        $this->assertLessThan(
            $starAt,
            $themeAt,
            'The theme toggle must sit to the left of the Star button'
        );
    }

    /**
     * The toggle is an icon-only button, so its state has to reach assistive
     * tech as well as the icon changing.
     */
    #[Test]
    public function the_shared_theme_toggle_exposes_its_state(): void
    {
        $toggle = $this->source('resources/js/Components/Shared/ThemeToggle.jsx');

        $this->assertStringContainsString('<button', $toggle);
        $this->assertStringContainsString('aria-pressed={darkMode}', $toggle);
        $this->assertStringContainsString('aria-label={label}', $toggle);
        $this->assertMatchesRegularExpression('/useTheme\(\)/', $toggle);
    }

    /**
     * One switcher, not two. Two implementations of setLanguage + the
     * language.switch POST is how the public pages ended up swapping the
     * client language while the server-rendered document stayed in the old one.
     */
    #[Test]
    public function there_is_exactly_one_language_switcher_component(): void
    {
        // PHP's glob() has no `**`, so walk the tree instead.
        $found = [];
        $root = resource_path('js');

        $iterator = new \RecursiveIteratorIterator(
            new \RecursiveDirectoryIterator($root, \FilesystemIterator::SKIP_DOTS)
        );

        foreach ($iterator as $file) {
            if ($file->getFilename() === 'LanguageSwitcher.jsx') {
                $found[] = ltrim(
                    str_replace('\\', '/', substr($file->getPathname(), strlen(str_replace('\\', '/', $root)))),
                    '/'
                );
            }
        }

        sort($found);

        $this->assertSame(
            ['Components/Shared/LanguageSwitcher.jsx'],
            $found,
            'The switcher must live in one place. Two copies of setLanguage + the '
            . 'language.switch POST is how the public pages ended up swapping the '
            . 'client language while the server-rendered page stayed in the old one.'
        );
    }

    public static function publicSourceProvider(): array
    {
        return array_map(fn($path) => [$path], self::PUBLIC_SOURCES);
    }

    #[Test]
    #[DataProvider('publicSourceProvider')]
    public function every_public_page_uses_the_translation_hook(string $path): void
    {
        $source = $this->source($path);

        $this->assertStringContainsString(
            'useTranslation',
            $source,
            "{$path} does not import useTranslation, so its copy cannot be translated"
        );
    }
}
