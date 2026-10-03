<?php

namespace Tests\Feature\Public;

use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use PHPUnit\Framework\Attributes\DataProvider;
use Tests\TestCase;

/**
 * The public marketing pages. `/fitur` in particular carries in-page anchors whose
 * hrefs and target ids must agree, and that agreement lives in JSX rather than in
 * server props — see the anchor test below for how much of it is actually covered.
 */
class MarketingPagesTest extends TestCase
{
    use RefreshDatabase;

    public static function publicPages(): array
    {
        return [
            'features' => ['features.index', 'Public/Features'],
            'documentation' => ['documentation.index', 'Public/Documentation'],
            'roadmap' => ['roadmap.index', 'Public/Roadmap'],
            'contributing' => ['contributing.index', 'Public/Contributing'],
        ];
    }

    /**
     * PHPUnit 12 wants the attribute, not the annotation — and this repo had no
     * data provider at all until now, so there was no local precedent to copy.
     */
    #[DataProvider('publicPages')]
    public function test_a_guest_can_read_a_public_page(string $route, string $component): void
    {
        $this->get(route($route))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page->component($component));
    }

    public function test_the_features_page_anchors_are_generated_from_one_helper(): void
    {
        // The pills and the section ids used to be derived by an inline regex
        // written out in both places. Editing one and not the other leaves links
        // that go nowhere, and nothing else in the repo can catch it: the app
        // ships no SSR, so the server only ever emits an empty mount point and
        // neither the hrefs nor the ids exist in the response HTML.
        //
        // So this asserts the property that makes drift impossible rather than
        // re-checking ten slugs: both sides read the same `slug` field.
        $source = file_get_contents(resource_path('js/Pages/Public/Features.jsx'));

        $this->assertIsString($source);
        $this->assertStringContainsString('const slugFor =', $source);
        $this->assertStringContainsString('href={`#${slug}`}', $source);
        $this->assertStringContainsString('const slug = m.slug;', $source);
        $this->assertStringContainsString('id={mod.slug}', $source);

        // The inline form is what this replaced; one left behind means one
        // anchor pair can drift from the other again.
        $this->assertSame(
            0,
            preg_match_all('/(?:mod|m)\.title\.toLowerCase\(\)/', $source),
            'An inline slug regex is back in the JSX; use slugFor() for both href and id.'
        );
    }

    public function test_anchor_ids_do_not_depend_on_the_display_language(): void
    {
        // slugFor() takes the module key, not the module title. Once the titles
        // came out of the locale files, slugFor(m.title) meant a guest who
        // switched to English got #modul-laporan-insight where the Indonesian
        // page had linked to #modul-laporan--insight — every shared anchor, every
        // bookmark and every back-button entry broke on the language switch.
        $source = file_get_contents(resource_path('js/Pages/Public/Features.jsx'));

        $this->assertIsString($source);
        $this->assertStringContainsString('slug: slugFor(mod.key)', $source);
        $this->assertSame(
            0,
            preg_match_all('/slugFor\((?:mod|m)\.title\)/', $source),
            'An anchor id is derived from a translated title; it must come from the stable key.'
        );

        // The key itself must survive the round trip unchanged.
        $this->assertMatchesRegularExpression(
            '/const slugFor = \(key\) => `modul-\$\{key\}`;/',
            $source
        );
    }

    public function test_the_features_page_offsets_its_anchors_for_the_fixed_navbar(): void
    {
        // PublicLayout's nav is `fixed`, so a fragment jump would land the module
        // heading underneath it. scroll-mt-24 is the offset; the scroll spy's
        // rootMargin has to agree with it or the active pill would light up at a
        // different moment than the jump.
        $source = file_get_contents(resource_path('js/Pages/Public/Features.jsx'));

        $this->assertIsString($source);
        $this->assertStringContainsString('scroll-mt-24', $source);
        $this->assertStringContainsString('rootMargin: "-96px 0px -55% 0px"', $source);
    }

    public function test_anchor_navigation_respects_a_reduced_motion_preference(): void
    {
        // scroll-behavior: smooth is gated behind (prefers-reduced-motion:
        // no-preference) in resources/css/app.css, and the click handler reads
        // the same query. Both have to exist or someone who asked for less motion
        // gets an animated scroll they did not consent to.
        $css = file_get_contents(resource_path('css/app.css'));

        $this->assertIsString($css);
        $this->assertStringContainsString('prefers-reduced-motion: no-preference', $css);
        $this->assertStringContainsString('scroll-behavior: smooth', $css);

        $source = file_get_contents(resource_path('js/Pages/Public/Features.jsx'));

        $this->assertIsString($source);
        $this->assertStringContainsString('prefersReducedMotion', $source);
        $this->assertStringContainsString(
            'behavior: prefersReducedMotion() ? "auto" : "smooth"',
            $source
        );
    }
}
