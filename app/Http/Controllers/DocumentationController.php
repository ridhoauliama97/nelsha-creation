<?php

namespace App\Http\Controllers;

use App\Support\Documentation\DocsRepository;
use App\Support\Documentation\MarkdownRenderer;
use Illuminate\Support\Str;
use Inertia\Inertia;
use Inertia\Response;

/**
 * Serves the in-app documentation reader.
 *
 * The same documents are reachable two ways: openly at /dokumentasi for guests and
 * prospective users, and inside the dashboard for admins and cashiers. Only the
 * layout and the route names differ — `documentation.*` and `docs.*` — so the
 * catalogue, the markdown, and the table of contents are built once here rather
 * than once per audience.
 *
 * Language is a property of the reader rather than of the URL, taken from whatever
 * SetLocale already resolved (user column > session > cookie > Accept-Language), so
 * the two copies never disagree about which language someone is reading in.
 */
class DocumentationController extends Controller
{
    public function __construct(
        private readonly DocsRepository $documents,
        private readonly MarkdownRenderer $renderer,
    ) {}

    public function publicIndex(): Response
    {
        return Inertia::render('Public/Documentation', [
            'categories' => $this->documents->all('documentation.show'),
            'repositoryUrl' => $this->repositoryUrl(),
            ...$this->localeProps(),
            'untranslated' => $this->documents->untranslatedCount(),
        ]);
    }

    public function publicShow(string $slug): Response
    {
        return $this->page('Public/DocumentationShow', $slug, 'documentation.show', 'documentation.index');
    }

    public function index(): Response
    {
        return Inertia::render('Documentation/Index', [
            'categories' => $this->documents->all('docs.show'),
            'repositoryUrl' => $this->repositoryUrl(),
            ...$this->localeProps(),
            'untranslated' => $this->documents->untranslatedCount(),
        ]);
    }

    public function show(string $slug): Response
    {
        return $this->page('Documentation/Show', $slug, 'docs.show', 'docs.index');
    }

    private function page(string $component, string $slug, string $routeName, string $indexRouteName): Response
    {
        $document = $this->documents->find($slug);

        abort_if($document === null, 404);

        $neighbours = $this->documents->neighbours($slug);
        $rendered = $this->renderer->render($document['markdown'], $slug, $routeName);

        return Inertia::render($component, [
            'document' => [
                ...$this->withoutBody($document),
                'url' => route($routeName, ['slug' => $slug]),
                'sourceUrl' => Str::finish($this->repositoryUrl(), '/').'blob/main/docs/'.$slug.'.md',
            ],
            'html' => $rendered['html'],
            'toc' => $rendered['toc'],
            'previous' => $this->neighbour($neighbours['previous'], $routeName),
            'next' => $this->neighbour($neighbours['next'], $routeName),
            'indexUrl' => route($indexRouteName),
            ...$this->localeProps(),
        ]);
    }

    /**
     * The languages this reader can switch to.
     *
     * Deliberately does NOT send a `locale` key. `HandleInertiaRequests` already
     * shares `locale` as `{current, available, names}`, and Inertia merges page
     * props over shared ones (`PropsResolver::resolve` is
     * `array_merge($shared, $props)`). A page-level `locale` string therefore
     * replaced the object the dashboard's `LanguageSwitcher` reads
     * `locale.current` from — on the docs pages it was always undefined, so no
     * language ever showed as selected.
     *
     * @return array<string, mixed>
     */
    private function localeProps(): array
    {
        return [
            'availableLocales' => array_values((array) config('documentation.locales', ['id'])),
        ];
    }

    /**
     * @param  array<string, mixed>|null  $document
     * @return array<string, mixed>
     */
    private function withoutBody(array $document): array
    {
        unset($document['markdown']);

        return $document;
    }

    /**
     * @param  array<string, mixed>|null  $document
     * @return array<string, mixed>|null
     */
    private function neighbour(?array $document, string $routeName): ?array
    {
        if ($document === null) {
            return null;
        }

        return [...$this->withoutBody($document), 'url' => route($routeName, ['slug' => $document['slug']])];
    }

    private function repositoryUrl(): string
    {
        return (string) config('documentation.repository_url');
    }
}
