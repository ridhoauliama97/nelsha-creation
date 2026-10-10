<?php

return [
    /*
     * Root the in-app documentation reader scans.
     *
     * Overridable so a test can point at a fixture directory instead of the real
     * docs/ tree. The reader only ever opens paths that a directory scan produced,
     * so this value cannot be turned into a traversal primitive by a request.
     */
    'path' => env('DOCS_PATH', base_path('docs')),

    /*
     * The locale the documents at the root of `path` are written in.
     *
     * The source tree has no locale folder — docs/features/dine-in.md, not
     * docs/id/features/dine-in.md — because it is what every other translation is
     * a copy of, and a rename would put 38 files out of sync for no gain.
     */
    'source_locale' => 'id',

    /*
     * Every locale the reader can serve. Anything other than the source locale is
     * read from `<locale>/` inside `path`: docs/en/features/dine-in.md. A document
     * with no translation in the requested locale falls back to the source and is
     * flagged so the reader can say so.
     */
    'locales' => ['id', 'en'],

    /*
     * Source repository, used for the "view on GitHub" links and to resolve
     * anything a doc points at that is not in docs/ itself.
     */
    'repository_url' => env('DOCS_REPOSITORY_URL', 'https://github.com/ridhoauliama97/Nelsha Creations'),

    /*
     * Document subtrees that are not operator documentation. specs/ under
     * docs/superpowers/ is historical design work; the reader hides it, but the
     * files stay on disk for anyone reading the repository directly.
     */
    'ignored_prefixes' => ['superpowers/'],
];
