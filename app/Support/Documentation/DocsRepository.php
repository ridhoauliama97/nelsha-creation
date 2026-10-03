<?php

namespace App\Support\Documentation;

use FilesystemIterator;
use Illuminate\Support\Facades\File;
use Illuminate\Support\Str;
use RecursiveDirectoryIterator;
use RecursiveIteratorIterator;

/**
 * Discovers the markdown under docs/ so the application can render its own
 * documentation, instead of sending every reader to GitHub.
 *
 * Documents are localised by parallel tree rather than by front matter: the source
 * locale lives at the root of docs/ and every other locale is a mirror of it under
 * docs/<locale>/. So docs/features/dine-in.md and docs/en/features/dine-in.md are
 * the same document, they share one slug, and a missing translation falls back to
 * the source with a flag so the reader can say which language it is showing.
 *
 * The reading order is curated in CATEGORIES rather than being a bare directory
 * scan, because a stable, grouped order is what makes a docs index usable at all.
 * Nothing is hidden by that curation: every markdown file that exists on disk is
 * reachable, and anything the map forgets is filed under the `unlisted` category
 * rather than quietly 404ing the day someone commits a new doc.
 */
class DocsRepository
{
    private const UNLISTED_CATEGORY = 'unlisted';

    /**
     * Every feature doc opens with this hand-written pointer back to docs/README.md
     * on GitHub. The reader renders its own in-app index, so the line is dropped
     * rather than left pointing at a file the reader did not come from.
     */
    private const BACK_LINK_MARKER = 'Kembali ke indeks dokumentasi';

    /**
     * Curated reading order, and the only place the repository speaks in prose.
     *
     * The keys are stable, locale-independent ids that the interface translates
     * under `documentation.categories.*`; changing one is a translation change,
     * not a re-curation. Values are slugs relative to docs/ with the .md dropped.
     */
    private const CATEGORIES = [
        'gettingStarted' => [
            'README',
            'getting-started',
            'configuration',
            'architecture-overview',
            'feature-index',
            'testing-manual',
            'screenshots',
        ],
        'pos' => [
            'features/pos-transactions',
            'features/cashier-shifts',
            'features/sales-returns',
            'features/mobile-pos',
            'features/offline-mode',
            'features/thermal-printer',
            'features/dine-in',
            'features/api-integration',
        ],
        'inventory' => [
            'features/inventory-stock',
            'features/multi-warehouse',
            'features/unit-conversion',
        ],
        'purchasing' => [
            'features/purchasing-chain',
            'features/payables-suppliers',
            'features/receivables',
            'features/tax-management',
            'features/customer-portal',
        ],
        'crm' => [
            'features/crm-segments',
            'features/member-management',
            'features/promotions-loyalty',
        ],
        'admin' => [
            'features/rbac-users-roles',
            'features/customers-regions',
            'features/audit-logs',
            'features/settings-payments',
            'features/import-export',
            'features/reports-documents',
            'features/whatsapp-gateway',
            'features/discount-approval',
            'features/app-versioning',
        ],
        'contributing' => [
            'agents/issue-tracker',
            'agents/triage-labels',
            'agents/domain',
        ],
    ];

    /**
     * The parsed catalogue, memoised **per locale**.
     *
     * Keyed rather than a single slot because this object can outlive one request:
     * Laravel memoises the controller instance on the Route, so under any process
     * that serves more than one request per container — the test suite, or Octane —
     * a single-slot memo would pin the catalogue to whichever locale the first
     * request happened to resolve and serve it to everyone after that.
     *
     * @var array<string, array<string, array<string, mixed>>>
     */
    private array $documents = [];

    /**
     * @param  string|null  $locale  Locale to read in, or null to take the one
     *                               SetLocale already resolved for this request.
     */
    public function __construct(private readonly ?string $locale = null) {}

    /**
     * The documentation index, grouped for display.
     *
     * Categories carry a `key` rather than a title, because the title is
     * translated in the interface and the repository has no business owning prose.
     * Each entry carries a `url` for $routeName so a component never has to know
     * whether it is rendering the public reader or the dashboard one.
     *
     * @return array<int, array{key: string, entries: array<int, array<string, mixed>>}>
     */
    public function all(string $routeName): array
    {
        $documents = $this->documents();
        $listed = $this->listedSlugs();
        $categories = [];

        foreach (self::CATEGORIES as $key => $slugs) {
            $entries = [];

            foreach ($slugs as $slug) {
                if (isset($documents[$slug])) {
                    $entries[] = $this->entry($documents[$slug], $routeName);
                }
            }

            if ($entries !== []) {
                $categories[] = ['key' => $key, 'entries' => $entries];
            }
        }

        // Anything on disk but missing from the map above. Discovering it here
        // means a newly added doc shows up as unlisted instead of being invisible
        // until somebody remembers to update the curation.
        $unlisted = [];

        foreach ($documents as $slug => $document) {
            if (! in_array($slug, $listed, true)) {
                $unlisted[] = $this->entry($document, $routeName);
            }
        }

        if ($unlisted !== []) {
            $categories[] = ['key' => self::UNLISTED_CATEGORY, 'entries' => $unlisted];
        }

        return $categories;
    }

    /**
     * How many documents are being shown in a language other than the one the
     * reader asked for, so the index can warn once instead of per card.
     */
    public function untranslatedCount(): int
    {
        if ($this->locale() === $this->sourceLocale()) {
            return 0;
        }

        return count(array_filter(
            $this->documents(),
            fn (array $document) => $document['translated'] === false
        ));
    }

    /**
     * One document, or null when the slug is not on disk.
     *
     * This is also the reader's only traversal guard: a slug is accepted solely by
     * being a key in the directory scan, so `../composer.json` cannot match. No
     * request input is ever concatenated onto the docs path.
     *
     * @return array{slug: string, title: string, summary: string, category: string, markdown: string, locale: string, translated: bool, availableLocales: array<int, string>}|null
     */
    public function find(string $slug): ?array
    {
        return $this->documents()[$slug] ?? null;
    }

    public function exists(string $slug): bool
    {
        return isset($this->documents()[$slug]);
    }

    /**
     * The documents either side of $slug in reading order, so the reader can offer
     * prev/next without the client re-deriving the catalogue order — which is the
     * curation in CATEGORIES, not the alphabetical order of the filesystem.
     *
     * @return array{previous: ?array, next: ?array}
     */
    public function neighbours(string $slug): array
    {
        $flat = array_merge(
            ...array_map(
                fn (array $category) => array_column($category['entries'], 'slug'),
                $this->all('documentation.show')
            )
        );

        $position = array_search($slug, $flat, true);

        if ($position === false) {
            return ['previous' => null, 'next' => null];
        }

        $documents = $this->documents();

        // The offset is checked before the lookup rather than defaulted with `??`,
        // because $flat[-1] raises "undefined array key" instead of being absent.
        return [
            'previous' => $this->withoutBody($position > 0 ? $documents[$flat[$position - 1]] : null),
            'next' => $this->withoutBody(isset($flat[$position + 1]) ? $documents[$flat[$position + 1]] : null),
        ];
    }

    /**
     * @return array<string, array<string, mixed>>
     */
    private function documents(): array
    {
        $locale = $this->locale();

        if (isset($this->documents[$locale])) {
            return $this->documents[$locale];
        }

        $categories = [];

        foreach (self::CATEGORIES as $key => $slugs) {
            foreach ($slugs as $slug) {
                $categories[$slug] = $key;
            }
        }

        $documents = [];

        foreach ($this->slugs() as $slug) {
            $available = $this->availableLocales($slug);
            $rendered = in_array($locale, $available, true) ? $locale : $this->sourceLocale();
            $parsed = $this->parse($slug, File::get($this->pathFor($slug, $rendered)));

            $documents[$slug] = [
                'slug' => $slug,
                'title' => $parsed['title'],
                'summary' => $parsed['summary'],
                'category' => $categories[$slug] ?? self::UNLISTED_CATEGORY,
                'markdown' => $parsed['markdown'],
                // The language actually rendered, which is the source language when
                // this document has no translation yet.
                'locale' => $rendered,
                'translated' => $rendered === $locale,
                'availableLocales' => $available,
            ];
        }

        return $this->documents[$locale] = $documents;
    }

    /**
     * Every slug in the catalogue: the union of the source tree and each locale
     * mirror, so a translation added without its source still shows up.
     *
     * @return array<int, string>
     */
    private function slugs(): array
    {
        $slugs = $this->scan();

        foreach ($this->locales() as $locale) {
            if ($locale === $this->sourceLocale()) {
                continue;
            }

            foreach ($this->scan($locale) as $slug) {
                $slugs[] = $slug;
            }
        }

        $slugs = array_values(array_unique($slugs));
        sort($slugs);

        return $slugs;
    }

    /**
     * The locales this document actually exists in, source locale first so the
     * list reads as "the original, then the translations".
     *
     * @return array<int, string>
     */
    private function availableLocales(string $slug): array
    {
        return array_values(array_filter(
            $this->locales(),
            fn (string $locale) => File::exists($this->pathFor($slug, $locale))
        ));
    }

    /**
     * Absolute path to one locale's copy of a document.
     *
     * Only ever called with a slug that came out of the directory scan, never with
     * raw request input — that is what keeps find() free of traversal. $locale is
     * always one of the configured locales for the same reason.
     */
    private function pathFor(string $slug, string $locale): string
    {
        $folder = $locale === $this->sourceLocale()
            ? ''
            : $locale.DIRECTORY_SEPARATOR;

        return $this->basePath()
            .DIRECTORY_SEPARATOR
            .$folder
            .str_replace('/', DIRECTORY_SEPARATOR, $slug).'.md';
    }

    /**
     * Walk a locale's markdown files and return their slugs.
     *
     * $locale directories are skipped when scanning the source tree, otherwise
     * docs/en/features/dine-in.md would be catalogued as a second document called
     * `en/features/dine-in` sitting in the unlisted bucket.
     *
     * @return array<int, string>
     */
    private function scan(?string $locale = null): array
    {
        $root = $locale === null || $locale === $this->sourceLocale()
            ? $this->basePath()
            : $this->basePath().DIRECTORY_SEPARATOR.$locale;

        if (! is_dir($root)) {
            return [];
        }

        $ignored = config('documentation.ignored_prefixes', []);
        $localeFolders = $locale === null ? $this->locales() : [];
        $slugs = [];
        $directory = new RecursiveDirectoryIterator($root, FilesystemIterator::SKIP_DOTS);

        foreach (new RecursiveIteratorIterator($directory) as $file) {
            if (! $file->isFile() || strtolower($file->getExtension()) !== 'md') {
                continue;
            }

            $relativePath = substr($file->getPathname(), strlen($root) + 1);
            $slug = str_replace('\\', '/', Str::beforeLast($relativePath, '.md'));

            if (Str::startsWith($slug, $ignored)) {
                continue;
            }

            // Only a top-level folder counts: docs/en/... is a locale, but
            // docs/features/en-notes.md is an ordinary document.
            $folder = Str::before($slug, '/');

            if ($folder !== $slug && in_array($folder, $localeFolders, true)) {
                continue;
            }

            $slugs[] = $slug;
        }

        return $slugs;
    }

    /**
     * Pull the title, the summary, and the renderable body out of a document.
     *
     * The leading H1 is pulled out rather than rendered: every page in the reader
     * already shows the title in its header, so rendering it too would print the
     * same line twice.
     *
     * @return array{title: string, summary: string, markdown: string}
     */
    private function parse(string $slug, string $contents): array
    {
        $title = null;
        $body = [];

        // Split on line endings explicitly rather than with \R: without the /u
        // modifier \R also matches the raw byte 0x85, which is the trailing byte of
        // plenty of multi-byte characters. Splitting on it cut documents such as
        // docs/feature-index.md in half and left CommonMark rejecting them as
        // invalid UTF-8.
        foreach (preg_split('/\r\n|\r|\n/', $contents) ?: [] as $line) {
            if ($title === null && preg_match('/^#\s+(.+?)\s*#*\s*$/', $line, $matches) === 1) {
                $title = trim($matches[1]);

                continue;
            }

            if (Str::startsWith(trim($line), self::BACK_LINK_MARKER)) {
                continue;
            }

            $body[] = $line;
        }

        return [
            'title' => $title ?? Str::headline(str_replace('/', ' ', $slug)),
            'summary' => $this->summarize($body),
            'markdown' => trim(implode("\n", $body)),
        ];
    }

    /**
     * First prose paragraph in the body, which in practice is every doc's lede.
     * Structure lines are skipped so the summary is never a table header or a
     * nested list bullet.
     *
     * @param  array<int, string>  $body
     */
    private function summarize(array $body): string
    {
        foreach ($body as $line) {
            $line = trim($line);

            if ($line === '' || Str::startsWith($line, ['#', '|', '-', '*', '>', '+', '!', '```', ':::'])) {
                continue;
            }

            return Str::limit(preg_replace('/\s+/', ' ', $line) ?? $line, 180);
        }

        return '';
    }

    /**
     * @return array<int, string>
     */
    private function listedSlugs(): array
    {
        return array_merge(...array_values(self::CATEGORIES));
    }

    /**
     * @param  array<string, mixed>  $document
     * @return array<string, mixed>
     */
    private function entry(array $document, string $routeName): array
    {
        return [
            ...$this->withoutBody($document),
            'url' => route($routeName, ['slug' => $document['slug']]),
        ];
    }

    /**
     * @param  array<string, mixed>|null  $document
     * @return array<string, mixed>|null
     */
    private function withoutBody(?array $document): ?array
    {
        if ($document === null) {
            return null;
        }

        unset($document['markdown']);

        return $document;
    }

    /** The locale to read in, validated against the configured set. */
    private function locale(): string
    {
        $locale = $this->locale ?? app()->getLocale();

        return in_array($locale, $this->locales(), true) ? $locale : $this->sourceLocale();
    }

    /** @return array<int, string> */
    private function locales(): array
    {
        return (array) config('documentation.locales', ['id']);
    }

    private function sourceLocale(): string
    {
        return (string) config('documentation.source_locale', 'id');
    }

    private function basePath(): string
    {
        return rtrim((string) config('documentation.path', base_path('docs')), '/\\');
    }
}
