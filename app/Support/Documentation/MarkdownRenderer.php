<?php

namespace App\Support\Documentation;

use Illuminate\Support\Str;
use League\CommonMark\Environment\Environment;
use League\CommonMark\Event\DocumentPreRenderEvent;
use League\CommonMark\Extension\CommonMark\CommonMarkCoreExtension;
use League\CommonMark\Extension\CommonMark\Node\Block\ListBlock;
use League\CommonMark\Extension\CommonMark\Node\Block\ListItem;
use League\CommonMark\Extension\CommonMark\Node\Inline\Image;
use League\CommonMark\Extension\CommonMark\Node\Inline\Link;
use League\CommonMark\Extension\HeadingPermalink\HeadingPermalinkExtension;
use League\CommonMark\Extension\Table\Table;
use League\CommonMark\Extension\Table\TableExtension;
use League\CommonMark\Extension\TableOfContents\Node\TableOfContents as TableOfContentsNode;
use League\CommonMark\Extension\TableOfContents\TableOfContentsExtension;
use League\CommonMark\MarkdownConverter;
use League\CommonMark\Node\StringContainerHelper;

/**
 * Markdown to HTML for the documentation reader, plus a table of contents.
 *
 * Two things make the rendered result reader-shaped rather than raw CommonMark:
 * relative `.md` links become in-app documentation URLs, and relative image paths
 * resolve against the web root (docs/screenshots/01-dashboard.png is committed to
 * public/screenshots/, not to docs/).
 */
class MarkdownRenderer
{
    public function __construct(private readonly DocsRepository $documents) {}

    /**
     * @param  string  $routeName  Route the in-app links should point at — the
     *                             public reader and the dashboard one have different URLs.
     * @return array{html: string, toc: array<int, array{title: string, id: string, children: array}>}
     */
    public function render(string $markdown, string $slug, string $routeName): array
    {
        $toc = [];

        $environment = new Environment([
            // The docs are repository files rather than user content, but stripping
            // raw HTML costs nothing and means a stray <script> pasted into a doc
            // can never reach a browser through the reader.
            'html_input' => 'strip',
            'allow_unsafe_links' => false,
            'max_nesting_level' => 64,
            'config' => [
                // 'top' is the only position that puts the tree in a predictable
                // place. The listener below lifts the node out again before it can
                // be rendered, so the reader's own sidebar is the only TOC.
                'table_of_contents' => ['position' => 'top'],
            ],
        ]);

        $environment->addExtension(new CommonMarkCoreExtension);
        $environment->addExtension(new TableOfContentsExtension);
        $environment->addExtension(new HeadingPermalinkExtension);

        // GFM tables are not part of CommonMark core, and almost every doc leans on
        // them — feature-index.md is nothing but tables. Without this extension they
        // rendered as a <p> full of literal pipes.
        $environment->addExtension(new TableExtension);

        // A doc table is data, not prose: several of them are wider than a phone,
        // so it gets a scroll box rather than being allowed to break the layout.
        $environment->addRenderer(Table::class, new ScrollableTableRenderer);

        // DocumentPreRender rather than DocumentParsed: the table of contents is
        // inserted during parsing, so this runs once that tree is complete no
        // matter what order the extensions registered their own listeners in.
        $environment->addEventListener(
            DocumentPreRenderEvent::class,
            function (DocumentPreRenderEvent $event) use ($slug, $routeName, &$toc): void {
                // Collect before editing — the walker is live, and mutating a node
                // while iterating it is not a thing to rely on.
                $nodes = iterator_to_array($event->getDocument()->iterator());

                foreach ($nodes as $node) {
                    if ($node instanceof TableOfContentsNode) {
                        $toc = $this->tableOfContents($node);
                        $node->detach();

                        continue;
                    }

                    if ($node instanceof Link) {
                        $node->setUrl($this->linkFor($slug, $routeName, $node->getUrl()));
                    } elseif ($node instanceof Image) {
                        $node->setUrl($this->imageFor($slug, $node->getUrl()));

                        // docs/screenshots.md alone puts 33 full-size PNGs on one
                        // page. ImageRenderer reads whatever sits under
                        // `attributes`, so setting them here is all it takes to
                        // stop the browser fetching 33 images before the first one
                        // is on screen.
                        $node->data->set('attributes/loading', 'lazy');
                        $node->data->set('attributes/decoding', 'async');
                    }
                }
            }
        );

        return [
            'html' => (string) (new MarkdownConverter($environment))->convert($markdown),
            'toc' => $toc,
        ];
    }

    /**
     * Rewrite a relative markdown link to an in-app documentation URL.
     *
     * Anything that is external, absolute, a bare fragment, or not a document in
     * the catalogue is returned untouched: a link left alone is better than a link
     * rewritten into a guaranteed 404.
     */
    private function linkFor(string $fromSlug, string $routeName, string $url): string
    {
        if ($url === '' || str_starts_with($url, '#') || $this->isExternal($url)) {
            return $url;
        }

        [$path, $fragment] = array_pad(explode('#', $url, 2), 2, '');
        $slug = $this->resolveSlug($fromSlug, explode('?', $path)[0]);

        if ($slug === null) {
            return $url;
        }

        return route($routeName, ['slug' => $slug]).($fragment !== '' ? '#'.$fragment : '');
    }

    /**
     * Relative image paths resolve against the web root, because docs/ is not a
     * public directory. `docs/screenshots/01-dashboard.png` and
     * `screenshots/01-dashboard.png` both land on /screenshots/01-dashboard.png.
     */
    private function imageFor(string $fromSlug, string $url): string
    {
        if ($url === '' || $this->isExternal($url) || str_starts_with($url, '/')) {
            return $url;
        }

        $url = str_replace('\\', '/', $url);

        foreach (['docs/', 'public/'] as $prefix) {
            if (Str::startsWith($url, $prefix)) {
                return '/'.Str::after($url, $prefix);
            }
        }

        return '/'.ltrim($this->fold($fromSlug, $url), '/');
    }

    /**
     * Absolute or protocol-relative URLs. `//example.com` has no scheme to detect,
     * so it is called out separately.
     */
    private function isExternal(string $url): bool
    {
        return str_starts_with($url, '//')
            || preg_match('#^[a-z][a-z0-9+.\-]*:#i', $url) === 1;
    }

    /**
     * Resolve a link target written relative to $fromSlug back to a docs slug, or
     * null when it does not name a document in the catalogue.
     *
     * This never touches the filesystem: the answer is accepted only if the slug
     * is one the directory scan found, so `../../../composer.json` simply fails to
     * match and the link is left as the author wrote it.
     */
    private function resolveSlug(string $fromSlug, string $target): ?string
    {
        if (! Str::endsWith(strtolower($target), '.md')) {
            return null;
        }

        $target = str_replace('\\', '/', $target);

        // `docs/features/x.md` is written repo-relative, so it resolves from the
        // root of docs/ rather than from the folder the current document is in.
        $slug = Str::startsWith($target, 'docs/')
            ? Str::beforeLast(Str::after($target, 'docs/'), '.md')
            : Str::beforeLast($this->fold($fromSlug, $target), '.md');

        return $this->documents->exists($slug) ? $slug : null;
    }

    /**
     * Join a relative target onto the folder of the document it was written in,
     * folding away `.` and `..`.
     */
    private function fold(string $fromSlug, string $target): string
    {
        // The slug names a file, so its last segment is dropped to get the folder
        // the relative target is written against. A top-level doc has no folder.
        $segments = explode('/', $fromSlug);
        array_pop($segments);

        foreach (explode('/', $target) as $segment) {
            if ($segment === '' || $segment === '.') {
                continue;
            }

            if ($segment === '..') {
                array_pop($segments);

                continue;
            }

            $segments[] = $segment;
        }

        return implode('/', $segments);
    }

    /**
     * The table of contents CommonMark built as a nested bullet list, flattened
     * into the shape the reader's sidebar renders.
     *
     * @return array<int, array{title: string, id: string, children: array}>
     */
    private function tableOfContents(mixed $node): array
    {
        if (! $node instanceof ListBlock) {
            return [];
        }

        $items = [];

        foreach ($node->children() as $listItem) {
            if (! $listItem instanceof ListItem) {
                continue;
            }

            $link = $listItem->firstChild();

            if (! $link instanceof Link) {
                continue;
            }

            $items[] = [
                'title' => StringContainerHelper::getChildText($link),
                'id' => ltrim($link->getUrl(), '#'),
                'children' => $this->tableOfContents($this->nestedList($listItem)),
            ];
        }

        return $items;
    }

    /**
     * A heading below the level of the one above becomes a bullet list nested
     * inside its parent list item; that nested list is its children.
     */
    private function nestedList(ListItem $item): ?ListBlock
    {
        foreach ($item->children() as $child) {
            if ($child instanceof ListBlock) {
                return $child;
            }
        }

        return null;
    }
}
