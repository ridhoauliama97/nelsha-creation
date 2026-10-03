<?php

namespace Tests\Unit;

use PHPUnit\Framework\TestCase;

/**
 * The in-app documentation reader scans `docs/` from disk at request time, for
 * both the public `/dokumentasi` page and `/dashboard/documentation`. When that
 * tree is missing, DocsRepository returns an empty array rather than throwing —
 * so both pages render HTTP 200 with a blank catalogue and nothing appears in
 * any log. That is exactly what happened in production: `.dockerignore` listed
 * `docs` and `*.md`, the image shipped without a single markdown file, and both
 * readers came up empty with no error to explain it.
 *
 * This evaluates the real ignore rules against the real files rather than
 * grepping for a known string, so re-adding `docs`, or `*.md` without the
 * negations that undo it, fails here instead of shipping.
 */
class DockerImageContentsTest extends TestCase
{
    /** @return array<int, array{negated: bool, pattern: string}> */
    private static function rules(): array
    {
        $path = dirname(__DIR__, 2).'/.dockerignore';
        self::assertFileExists($path, '.dockerignore is missing.');

        $rules = [];
        foreach (file($path, FILE_IGNORE_NEW_LINES) as $line) {
            $line = trim($line);
            if ($line === '' || str_starts_with($line, '#')) {
                continue;
            }
            $rules[] = [
                'negated' => str_starts_with($line, '!'),
                'pattern' => ltrim($line, '!'),
            ];
        }

        return $rules;
    }

    /**
     * The subset of Docker's .dockerignore semantics this file relies on:
     * last match wins, `!` re-includes, `*` stays inside one path segment while
     * `**` crosses them, a pattern with no slash matches by basename at any
     * depth, a pattern containing a slash is anchored at the build root and
     * covers everything beneath it, and a trailing slash means "directories and
     * their contents, not a same-named file".
     */
    private static function isExcluded(string $relative, array $rules): bool
    {
        $excluded = false;

        foreach ($rules as ['negated' => $negated, 'pattern' => $pattern]) {
            $dirOnly = str_ends_with($pattern, '/');
            $pattern = trim($pattern, '/');

            if ($pattern === '') {
                continue;
            }

            $regex = self::globToRegex($pattern);

            $matches = str_contains($pattern, '/')
                ? (bool) preg_match($regex, $relative)
                : (bool) preg_match($regex, basename($relative));

            // A trailing slash cannot match a plain file.
            if ($dirOnly && ! str_contains($relative, '/')) {
                $matches = false;
            }

            if ($matches) {
                $excluded = ! $negated;
            }
        }

        return $excluded;
    }

    /**
     * `**` matches across separators, a single `*` does not, and everything
     * else is literal. Anchored at both ends — an ignore rule that matches a
     * prefix only would wrongly exclude `docs/x` from a rule meant for `doc`.
     */
    private static function globToRegex(string $pattern): string
    {
        $out = '';
        $length = strlen($pattern);

        for ($i = 0; $i < $length; $i++) {
            $char = $pattern[$i];

            if ($char === '*') {
                if (($pattern[$i + 1] ?? '') === '*') {
                    $out .= '.*';
                    $i++;
                    // Swallow the slash after ** so `docs/**` also matches `docs/a/b`.
                    if (($pattern[$i + 1] ?? '') === '/') {
                        $i++;
                    }
                } else {
                    $out .= '[^/]*';
                }

                continue;
            }

            $out .= preg_quote($char, '#');
        }

        return '#^'.$out.'$#';
    }

    /** @return array<int, string> repo-relative paths of every docs markdown file */
    private static function documentationFiles(): array
    {
        $root = dirname(__DIR__, 2);
        $found = array_merge(
            glob($root.'/docs/*.md') ?: [],
            glob($root.'/docs/*/*.md') ?: [],
        );

        return array_map(
            fn (string $f) => str_replace('\\', '/', substr($f, strlen($root) + 1)),
            $found
        );
    }

    public function test_the_documentation_tree_reaches_the_image(): void
    {
        $files = self::documentationFiles();
        $this->assertNotEmpty($files, 'No markdown found under docs/ — the fixture this guards has moved.');

        $rules = self::rules();
        $excluded = array_values(array_filter(
            $files,
            fn (string $f) => self::isExcluded($f, $rules)
        ));

        $this->assertSame(
            [],
            $excluded,
            "These documents would be absent from the production image, which makes both documentation\n".
            "readers render an empty catalogue rather than failing:\n  "
            .implode("\n  ", array_slice($excluded, 0, 15))
        );
    }

    public function test_locale_trees_survive_next_to_the_source_documents(): void
    {
        // docs/<locale>/ mirrors docs/, and one slug is one document across both
        // trees. An image carrying only the source silently falls back to the
        // source language for every visitor in every other locale.
        $root = dirname(__DIR__, 2);
        $rules = self::rules();

        $locales = array_values(array_filter(
            array_map(
                fn (string $d) => basename(str_replace('\\', '/', $d)),
                glob($root.'/docs/*', GLOB_ONLYDIR) ?: []
            ),
            fn (string $name) => (bool) preg_match('/^[a-z]{2}$/', $name)
        ));

        $this->assertNotEmpty($locales, 'No locale directory found under docs/.');

        foreach ($locales as $locale) {
            $files = glob($root.'/docs/'.$locale.'/*.md') ?: [];
            $this->assertNotEmpty($files, "docs/{$locale}/ has no markdown.");

            foreach ($files as $file) {
                $relative = str_replace('\\', '/', substr($file, strlen($root) + 1));
                $this->assertFalse(
                    self::isExcluded($relative, $rules),
                    "docs/{$locale} is excluded from the image, so those readers fall back to the source language."
                );
            }
        }
    }

    public function test_unrelated_markdown_stays_excluded(): void
    {
        // The `*.md` rule exists to keep READMEs out of the image. Asserting that
        // too stops the obvious "fix" of deleting the rule and shipping every
        // markdown file in the repo.
        $rules = self::rules();

        $this->assertTrue(
            self::isExcluded('README.md', $rules),
            'README.md should stay out of the production image.'
        );
        $this->assertTrue(
            self::isExcluded('CONTRIBUTING.md', $rules),
            'CONTRIBUTING.md should stay out of the production image.'
        );
        $this->assertTrue(
            self::isExcluded('SECURITY.md', $rules),
            'SECURITY.md should stay out of the production image.'
        );
    }
}
