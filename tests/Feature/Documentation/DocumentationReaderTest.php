<?php

namespace Tests\Feature\Documentation;

use App\Models\User;
use App\Support\Documentation\DocsRepository;
use App\Support\Documentation\MarkdownRenderer;
use Database\Seeders\PermissionSeeder;
use Database\Seeders\RoleSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\File;
use Illuminate\Support\Str;
use Illuminate\Testing\TestResponse;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

/**
 * The in-app documentation reader, which serves the same documents twice: openly
 * at /dokumentasi, and inside the dashboard at /dashboard/documentation.
 */
class DocumentationReaderTest extends TestCase
{
    use RefreshDatabase;

    private string $fixturePath;

    protected function setUp(): void
    {
        parent::setUp();

        $this->fixturePath = base_path('storage/framework/testing/docs-fixture');

        File::deleteDirectory($this->fixturePath);
        File::ensureDirectoryExists($this->fixturePath.'/features');
        File::ensureDirectoryExists($this->fixturePath.'/superpowers/specs');
    }

    protected function tearDown(): void
    {
        File::deleteDirectory($this->fixturePath);

        parent::tearDown();
    }

    /** Point the reader at a hand-built docs tree instead of the real one. */
    private function useFixture(): void
    {
        config(['documentation.path' => $this->fixturePath]);
    }

    private function write(string $relativePath, string $contents): void
    {
        // Locale mirrors live in their own folders, so the parent has to be
        // created rather than assumed.
        File::ensureDirectoryExists(dirname($this->fixturePath.'/'.$relativePath));
        File::put($this->fixturePath.'/'.$relativePath, $contents);
    }

    /**
     * Inertia renders the root view for a plain GET, so the props are only
     * reachable through the package's own `inertiaPage()` macro, which returns
     * the same page envelope `assertInertia` asserts against.
     *
     * @return array<string, mixed>
     */
    private function props(TestResponse $response): array
    {
        return $response->inertiaPage()['props'];
    }

    /**
     * Every entry of every category, flattened into one list.
     *
     * @return array<int, array<string, mixed>>
     */
    private function entries(array $categories): array
    {
        return array_merge(...array_column($categories, 'entries'));
    }

    /**
     * Read a document as a visitor whose browser asks for $locale.
     *
     * Accept-Language is the honest lever here: it is the one source SetLocale
     * consults that a guest actually controls, and it is consulted ahead of
     * nothing else for an unauthenticated request.
     *
     * It also has to be explicit. Symfony's Request::create seeds a default
     * `Accept-Language: en-us,en;q=0.5`, so a plain $this->get() in this suite
     * silently reads in English — right for production, useless as a test
     * default for a reader that has two languages.
     *
     * @return array<string, mixed>
     */
    private function readIn(string $locale, string $slug, string $route = 'documentation.show'): array
    {
        return $this->props(
            $this->withHeader('Accept-Language', $locale)
                ->get(route($route, ['slug' => $slug]))
        );
    }

    public function test_guest_can_read_the_public_documentation_index(): void
    {
        $this->get(route('documentation.index'))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Public/Documentation')
                ->has('categories')
                ->has('repositoryUrl')
            );
    }

    public function test_guest_can_read_a_public_document(): void
    {
        // Both languages are asserted explicitly; see readIn() on why. Note that
        // withHeader persists for the rest of the test, so each request states its
        // own locale rather than relying on whatever was set last.
        $indonesian = $this->readIn('id', 'features/dine-in');

        $this->assertSame('Fitur Dine-In (QR Menu)', $indonesian['document']['title']);
        $this->assertSame('pos', $indonesian['document']['category']);
        $this->assertSame('id', $indonesian['document']['locale']);
        $this->assertTrue($indonesian['document']['translated']);
        $this->assertSame(route('documentation.index'), $indonesian['indexUrl']);
        $this->assertNotEmpty($indonesian['toc']);

        $this->get(route('documentation.show', ['slug' => 'features/dine-in']))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Public/DocumentationShow')
                ->where('document.slug', 'features/dine-in')
            );

        $english = $this->readIn('en', 'features/dine-in');

        $this->assertSame('Dine-In Feature (QR Menu)', $english['document']['title']);
        $this->assertSame('en', $english['document']['locale']);
        $this->assertStringContainsString('The dine-in module', $english['html']);
    }

    public function test_public_document_links_point_at_the_public_reader(): void
    {
        $this->useFixture();
        $this->write('a.md', "# A\n\nLihat [B](b.md).\n");
        $this->write('b.md', "# B\n\nIsi.\n");

        $html = $this->props($this->get(route('documentation.show', ['slug' => 'a'])))['html'];

        $this->assertSame(
            '<p>Lihat <a href="'.route('documentation.show', ['slug' => 'b']).'">B</a>.</p>',
            trim($html)
        );
    }

    public function test_dashboard_reader_requires_authentication(): void
    {
        $this->get(route('docs.index'))->assertRedirect(route('login'));
        $this->get(route('docs.show', ['slug' => 'getting-started']))->assertRedirect(route('login'));
    }

    public function test_a_cashier_without_permissions_can_read_the_dashboard_reader(): void
    {
        $this->seed(PermissionSeeder::class);
        $this->seed(RoleSeeder::class);

        $cashier = User::factory()->create();
        $cashier->markEmailAsVerified();

        // Deliberately no role assigned: the reader carries no permission
        // middleware, which is what lets the sidebar entry hard-code `true`.
        $this->actingAs($cashier)
            ->get(route('docs.index'))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page->component('Documentation/Index'));

        $this->actingAs($cashier)
            ->get(route('docs.show', ['slug' => 'getting-started']))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Documentation/Show')
                ->where('document.title', 'Getting Started')
                ->where('indexUrl', route('docs.index'))
            );
    }

    public function test_dashboard_links_stay_inside_the_dashboard_reader(): void
    {
        $this->useFixture();
        $this->write('a.md', "# A\n\nLihat [B](b.md).\n");
        $this->write('b.md', "# B\n\nIsi.\n");

        $user = User::factory()->create();
        $user->markEmailAsVerified();

        $html = $this->props($this->actingAs($user)->get(route('docs.show', ['slug' => 'a'])))['html'];

        $this->assertSame(
            '<p>Lihat <a href="'.route('docs.show', ['slug' => 'b']).'">B</a>.</p>',
            trim($html)
        );
    }

    public function test_raw_html_in_a_document_is_stripped(): void
    {
        $this->useFixture();
        $this->write('a.md', "# A\n\n<script>alert(1)</script>\n\n[go](javascript:alert(2))\n");

        $html = $this->props($this->get(route('documentation.show', ['slug' => 'a'])))['html'];

        $this->assertStringNotContainsString('<script', $html);
        $this->assertStringNotContainsString('javascript:', $html);
    }

    public function test_the_leading_heading_is_not_rendered_twice(): void
    {
        $html = $this->readIn('id', 'getting-started')['html'];

        // The title belongs in the page header, rendered from `document.title` —
        // not again as the document's own first heading.
        $this->assertStringNotContainsString('<h1', $html);
        $this->assertStringContainsString('<h2', $html);
    }

    public function test_headings_get_anchors_and_a_table_of_contents(): void
    {
        $props = $this->readIn('id', 'features/dine-in');

        $this->assertStringContainsString('<a id="content-ringkasan"', $props['html']);
        $this->assertSame('Ringkasan', $props['toc'][0]['title']);
        // The tree the reader hands to its sidebar must not also be rendered as a
        // bullet list at the top of the article.
        $this->assertStringStartsWith('<h2', $props['html']);
    }

    public function test_document_images_resolve_against_the_web_root(): void
    {
        $this->useFixture();
        $this->write('screenshots.md', "# S\n\n![a](screenshots/01-dashboard.png)\n");
        $this->write('features/nested.md', "# N\n\n![b](../screenshots/02-pos-checkout.png)\n");

        // Asserted on the src rather than the whole tag: the tag also carries the
        // loading/decoding attributes, and this test is about path resolution.
        $this->assertStringContainsString(
            'src="/screenshots/01-dashboard.png"',
            trim($this->props($this->get(route('documentation.show', ['slug' => 'screenshots'])))['html'])
        );

        $this->assertStringContainsString(
            'src="/screenshots/02-pos-checkout.png"',
            trim($this->props($this->get(route('documentation.show', ['slug' => 'features/nested'])))['html'])
        );
    }

    public function test_unknown_documents_are_not_found(): void
    {
        $this->get(route('documentation.show', ['slug' => 'features/nope']))->assertNotFound();
        $this->get(route('documentation.show', ['slug' => 'nope.md']))->assertNotFound();

        $user = User::factory()->create();
        $user->markEmailAsVerified();

        $this->actingAs($user)->get(route('docs.show', ['slug' => 'features/nope']))->assertNotFound();
    }

    public function test_the_repository_only_serves_documents_it_found_on_disk(): void
    {
        $repository = app(DocsRepository::class);

        $this->assertNotNull($repository->find('getting-started'));

        // Every one of these is a real attempt to leave docs/. A slug is accepted
        // only by matching the directory scan, so none of them can resolve.
        foreach ([
            '../composer',
            '../../.env',
            'features/../../composer',
            'getting-started/../../composer.json',
            'composer',
            'getting-started.md',
        ] as $slug) {
            $this->assertNull($repository->find($slug), $slug);
            $this->assertFalse($repository->exists($slug), $slug);
        }
    }

    public function test_a_document_cannot_link_outside_the_catalogue(): void
    {
        $this->useFixture();
        $this->write('a.md', "# A\n\n[secret](../../composer.json) dan [ok](a.md)\n");

        $html = trim($this->props($this->get(route('documentation.show', ['slug' => 'a'])))['html']);

        $this->assertStringContainsString('href="../../composer.json"', $html);
        $this->assertStringContainsString('href="'.route('documentation.show', ['slug' => 'a']).'"', $html);
    }

    public function test_ignored_subtrees_are_not_served(): void
    {
        $this->useFixture();
        $this->write('superpowers/specs/secret-design.md', "# Rahasia\n\nJangan tampilkan.\n");

        $categories = $this->props($this->get(route('documentation.index')))['categories'];

        $this->assertSame([], $categories);
        $this->get(route('documentation.show', ['slug' => 'superpowers/specs/secret-design']))->assertNotFound();
    }

    public function test_documents_missing_from_the_curation_stay_reachable(): void
    {
        $this->useFixture();
        $this->write('getting-started.md', "# Getting Started\n\nPanduan setup.\n");
        $this->write('features/brand-new.md', "# Brand New\n\nDokumen baru.\n");

        $categories = $this->props($this->get(route('documentation.index')))['categories'];
        $slugs = array_column($this->entries($categories), 'slug');

        $this->assertContains('getting-started', $slugs);
        // Not in DocsRepository::CATEGORIES yet, so it lands in the unlisted
        // bucket rather than being invisible until the curation is updated.
        $this->assertContains('features/brand-new', $slugs);
        $this->assertSame('unlisted', $categories[count($categories) - 1]['key']);
    }

    public function test_the_catalogue_lists_every_document_on_disk_exactly_once(): void
    {
        $categories = $this->props($this->get(route('documentation.index')))['categories'];
        $slugs = array_column($this->entries($categories), 'slug');

        $locales = (array) config('documentation.locales');
        $onDisk = [];

        foreach (File::allFiles($this->app->basePath('docs')) as $file) {
            $relative = str_replace('\\', '/', $file->getRelativePathname());

            if (! Str::endsWith($relative, '.md')) {
                continue;
            }

            $slug = Str::beforeLast($relative, '.md');
            $folder = Str::before($slug, '/');

            // Locale mirrors are the *same* document, not extra ones, and
            // superpowers/ is excluded outright — both rules the repository
            // applies too, asserted here so they cannot drift apart.
            if (Str::startsWith($slug, 'superpowers/')) {
                continue;
            }

            if ($folder !== $slug && in_array($folder, $locales, true)) {
                continue;
            }

            $onDisk[] = $slug;
        }

        $this->assertEqualsCanonicalizing($onDisk, $slugs);
        $this->assertSame($slugs, array_unique($slugs), 'A document is catalogued more than once.');
    }

    public function test_every_catalogued_document_renders(): void
    {
        $categories = $this->props($this->get(route('documentation.index')))['categories'];

        foreach ($this->entries($categories) as $entry) {
            $this->get($entry['url'])
                ->assertOk()
                ->assertInertia(fn (Assert $page) => $page
                    ->component('Public/DocumentationShow')
                    ->where('document.slug', $entry['slug'])
                );
        }
    }

    public function test_documents_chain_to_their_neighbours_in_reading_order(): void
    {
        // The order is the curated one in DocsRepository::CATEGORIES, not the
        // alphabetical order of the filesystem.
        $this->get(route('documentation.show', ['slug' => 'getting-started']))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->where('previous.slug', 'README')
                ->where('next.slug', 'configuration')
            );

        $first = $this->props($this->get(route('documentation.show', ['slug' => 'README'])));
        $last = $this->props($this->get(route('documentation.show', ['slug' => 'agents/domain'])));

        $this->assertNull($first['previous']);
        $this->assertNull($last['next']);
    }

    // ---------------------------------------------------------------------
    // Localisation
    // ---------------------------------------------------------------------

    public function test_a_document_is_served_in_the_locale_the_reader_asked_for(): void
    {
        $this->useFixture();
        $this->write('getting-started.md', "# Getting Started\n\nPanduan setup dari nol.\n");
        $this->write('en/getting-started.md', "# Getting Started\n\nA setup guide from scratch.\n");

        $this->assertSame('Panduan setup dari nol.', $this->readIn('id', 'getting-started')['document']['summary']);
        $this->assertSame('A setup guide from scratch.', $this->readIn('en', 'getting-started')['document']['summary']);
    }

    public function test_tables_render_as_tables_not_as_pipe_text(): void
    {
        // GFM tables are not part of CommonMark core. Without the extension every
        // table in the docs came out as a <p> full of literal pipes, and most of
        // this repository's documentation *is* tables — feature-index.md is nothing
        // but tables.
        $this->useFixture();
        $this->write('a.md', "# A\n\n| Field | Type |\n|---|---|\n| one | two |\n");

        $html = trim($this->readIn('id', 'a')['html']);

        $this->assertStringContainsString('<table>', $html);
        $this->assertStringContainsString('<th>Field</th>', $html);
        $this->assertStringNotContainsString('|---|', $html);
    }

    public function test_wide_tables_get_a_keyboard_scrollable_wrapper(): void
    {
        $this->useFixture();
        $this->write('a.md', "# A\n\n| A | B | C |\n|---|---|---|\n| 1 | 2 | 3 |\n");

        $html = trim($this->readIn('id', 'a')['html']);

        // tabindex="0" is the part that is easy to leave off and impossible to
        // recover from: a scroll box that cannot be focused cannot be scrolled
        // without a mouse.
        $this->assertStringContainsString('<div class="docs-table-scroll" tabindex="0"><table>', $html);
    }

    public function test_every_shipped_table_actually_renders(): void
    {
        $repository = app(DocsRepository::class);
        $tables = 0;

        foreach ($repository->all('documentation.show') as $category) {
            foreach ($category['entries'] as $entry) {
                $document = $repository->find($entry['slug']);
                $html = app(MarkdownRenderer::class)->render(
                    $document['markdown'],
                    $entry['slug'],
                    'documentation.show'
                )['html'];

                $this->assertStringNotContainsString(
                    '|---',
                    $html,
                    "{$entry['slug']} still shows raw table pipes."
                );

                $tables += substr_count($html, '<table>');
            }
        }

        // Guards against "tables render" passing vacuously because the
        // extension went missing again and there is nothing to render.
        $this->assertGreaterThan(0, $tables);
    }

    public function test_document_images_lazy_load(): void
    {
        $this->useFixture();
        $this->write('a.md', "# A\n\n![shot](screenshots/01-dashboard.png)\n");

        // docs/screenshots.md alone puts 33 full-size PNGs on one page.
        $html = trim($this->readIn('id', 'a')['html']);

        $this->assertStringContainsString('loading="lazy"', $html);
        $this->assertStringContainsString('decoding="async"', $html);
    }

    public function test_the_reader_exposes_what_the_language_switcher_needs(): void
    {
        $props = $this->props($this->get(route('documentation.show', ['slug' => 'getting-started'])));

        $this->assertSame(['id', 'en'], $props['availableLocales']);

        $index = $this->props($this->get(route('documentation.index')));

        $this->assertSame(0, $index['untranslated']);
        $this->assertSame(['id', 'en'], $index['availableLocales']);
    }

    public function test_the_reader_does_not_shadow_the_shared_locale_prop(): void
    {
        // Inertia merges page props over shared ones (PropsResolver::resolve is
        // `array_merge($shared, $props)`), so a page-level `locale` string
        // replaced the shared `{current, available, names}` object. Every
        // component reading `locale.current` — the dashboard LanguageSwitcher
        // included — then saw undefined, which is what made the docs language
        // button never mark a language as selected.
        foreach ([
            route('documentation.index'),
            route('documentation.show', ['slug' => 'getting-started']),
        ] as $url) {
            $locale = $this->props($this->get($url))['locale'];

            $this->assertIsArray($locale, "{$url} shadowed the shared locale prop");
            $this->assertArrayHasKey('current', $locale, "{$url} shadowed the shared locale prop");
            $this->assertArrayHasKey('available', $locale);
            $this->assertArrayHasKey('names', $locale);
            $this->assertSame('id', $locale['current']);
        }
    }

    public function test_the_shared_locale_prop_follows_the_reader_locale(): void
    {
        // The other half of the same bug: the switcher marks a button selected by
        // comparing against locale.current, so it has to track the request.
        $this->assertSame(
            'en',
            $this->props($this->withHeader('Accept-Language', 'en')->get(route('documentation.index')))['locale']['current']
        );
    }

    public function test_the_heading_permalink_precedes_the_heading_text(): void
    {
        $this->useFixture();
        $this->write('a.md', "# A\n\n## Daftar Isi\n\n- satu\n");

        $html = trim($this->readIn('id', 'a')['html']);

        // CommonMark emits `<h2><a class="heading-permalink">¶</a>Daftar Isi</h2>`.
        // The gap between the pilcrow and the words is therefore margin on the
        // anchor's RIGHT — margin-left pushes it away from the heading edge and
        // leaves the two glued together, which is what the reader reported.
        $this->assertMatchesRegularExpression(
            '/<h2><a id="[^"]+" href="[^"]+" class="heading-permalink"[^>]*>¶<\/a>Daftar Isi<\/h2>/',
            $html
        );
    }

    public function test_the_rendered_body_follows_the_locale_too(): void
    {
        $this->useFixture();
        $this->write('a.md', "# Judul\n\nParagraf bahasa Indonesia.\n");
        $this->write('en/a.md', "# Title\n\nAn English paragraph.\n");

        $this->assertStringContainsString('Paragraf bahasa Indonesia.', $this->readIn('id', 'a')['html']);
        $this->assertStringContainsString('An English paragraph.', $this->readIn('en', 'a')['html']);
    }

    public function test_a_document_without_a_translation_falls_back_and_says_so(): void
    {
        $this->useFixture();
        $this->write('getting-started.md', "# Getting Started\n\nPanduan setup.\n");
        $this->write('en/getting-started.md', "# Getting Started\n\nA setup guide.\n");
        $this->write('features/only-indonesian.md', "# Hanya Indonesia\n\nBelum diterjemahkan.\n");

        $translated = $this->readIn('en', 'getting-started')['document'];
        $this->assertSame('en', $translated['locale']);
        $this->assertTrue($translated['translated']);
        $this->assertSame(['id', 'en'], $translated['availableLocales']);

        $fallback = $this->readIn('en', 'features/only-indonesian')['document'];
        $this->assertSame('id', $fallback['locale']);
        // The flag is what the reader turns into the "not translated yet" notice —
        // without it an English reader gets Indonesian prose with no explanation.
        $this->assertFalse($fallback['translated']);
        $this->assertSame(['id'], $fallback['availableLocales']);
        $this->assertStringContainsString('Belum diterjemahkan.', $this->readIn('en', 'features/only-indonesian')['html']);
    }

    public function test_the_index_reports_how_much_is_untranslated(): void
    {
        $this->useFixture();
        $this->write('getting-started.md', "# Getting Started\n\nPanduan setup.\n");
        $this->write('en/getting-started.md', "# Getting Started\n\nA setup guide.\n");
        $this->write('features/only-indonesian.md', "# Hanya Indonesia\n\nBelum diterjemahkan.\n");

        $index = $this->props(
            $this->withHeader('Accept-Language', 'en')->get(route('documentation.index'))
        );

        $this->assertSame(1, $index['untranslated']);
        $this->assertSame('en', $index['locale']['current']);
        $this->assertSame(['id', 'en'], $index['availableLocales']);

        // Reading in the source language there is nothing to warn about, however
        // many translations are missing.
        $source = $this->props(
            $this->withHeader('Accept-Language', 'id')->get(route('documentation.index'))
        );
        $this->assertSame(0, $source['untranslated']);
    }

    public function test_a_translation_is_never_catalogued_as_its_own_document(): void
    {
        $this->useFixture();
        $this->write('features/dine-in.md', "# Dine-In\n\nDeskripsi.\n");
        $this->write('en/features/dine-in.md', "# Dine-In\n\nDescription.\n");

        $slugs = array_column(
            $this->entries($this->props($this->get(route('documentation.index')))['categories']),
            'slug'
        );

        // The naive scan would produce `en/features/dine-in` as a second document
        // sitting in the unlisted bucket, which is the whole reason scan() skips
        // top-level locale folders.
        $this->assertContains('features/dine-in', $slugs);
        $this->assertNotContains('en/features/dine-in', $slugs);
        $this->assertCount(1, $slugs);
    }

    public function test_a_translation_without_a_source_is_still_reachable(): void
    {
        $this->useFixture();
        $this->write('en/getting-started.md', "# Getting Started\n\nA guide that has no Indonesian original yet.\n");

        $document = $this->readIn('en', 'getting-started')['document'];

        $this->assertSame('A guide that has no Indonesian original yet.', $document['summary']);
        $this->assertSame(['en'], $document['availableLocales']);
        $this->assertTrue($document['translated']);
    }

    public function test_the_dashboard_reader_also_follows_the_locale(): void
    {
        $this->useFixture();
        $this->write('getting-started.md', "# Getting Started\n\nPanduan setup.\n");
        $this->write('en/getting-started.md', "# Getting Started\n\nA setup guide.\n");

        $user = User::factory()->create();
        $user->markEmailAsVerified();

        $this->actingAs($user);

        $this->assertSame(
            'A setup guide.',
            $this->readIn('en', 'getting-started', 'docs.show')['document']['summary']
        );
    }

    public function test_every_shipped_document_exists_in_english(): void
    {
        // The fallback banner exists for documents still awaiting translation, but
        // a complete translation means it should never actually be needed.
        $repository = app(DocsRepository::class);

        foreach ($repository->all('documentation.show') as $category) {
            foreach ($category['entries'] as $entry) {
                $this->assertContains(
                    'en',
                    $entry['availableLocales'],
                    "{$entry['slug']} has no English translation (docs/en/{$entry['slug']}.md)."
                );
            }
        }
    }

    public function test_the_suite_reads_in_the_source_locale_by_default(): void
    {
        // Guards the ambient-locale pin in tests/TestCase.php. Without it Symfony's
        // default `Accept-Language: en-us` makes every locale-blind request read in
        // English, which silently changes what an assertion about rendered content
        // means. If this ever fails, something replaced or dropped that default.
        //
        // Asserted on what a request *resolved*, not on app()->getLocale() before
        // one has run: SetLocale only rewrites the locale during the request, so
        // before that the ambient is still config('app.locale'), which .env sets
        // to `en`. That is exactly the value the pin exists to stop leaking in.
        $props = $this->props($this->get(route('documentation.show', ['slug' => 'getting-started'])));

        $this->assertSame('id', $props['locale']['current']);
        $this->assertSame('id', $props['document']['locale']);
        $this->assertTrue($props['document']['translated']);
        $this->assertSame(['id', 'en'], $props['availableLocales']);
    }

    public function test_one_request_cannot_pin_the_catalogue_for_the_next(): void
    {
        $this->useFixture();
        $this->write('getting-started.md', "# Getting Started\n\nPanduan setup dari nol.\n");
        $this->write('en/getting-started.md', "# Getting Started\n\nA setup guide from scratch.\n");

        // Laravel memoises the controller instance on the Route, so the repository
        // survives into the next request within the same container. Reading in
        // Indonesian and then in English has to yield two different documents, not
        // the first language leaking into the second. The id → en → id order is
        // deliberate: it would also catch a memo keyed on "the last locale seen".
        $this->assertSame('Panduan setup dari nol.', $this->readIn('id', 'getting-started')['document']['summary']);
        $this->assertSame('A setup guide from scratch.', $this->readIn('en', 'getting-started')['document']['summary']);
        $this->assertSame('Panduan setup dari nol.', $this->readIn('id', 'getting-started')['document']['summary']);
    }
}
