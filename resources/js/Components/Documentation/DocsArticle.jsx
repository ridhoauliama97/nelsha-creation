import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from '@inertiajs/react';
import {
    IconArrowLeft,
    IconArrowRight,
    IconBrandGithub,
    IconChevronDown,
    IconLanguage,
    IconList,
} from '@tabler/icons-react';
import DocsLanguageSwitcher from '@/Components/Documentation/DocsLanguageSwitcher';

/**
 * Styles for CommonMark's HTML output.
 *
 * Tailwind's preflight strips every default element style, and
 * @tailwindcss/typography is not a dependency of this project, so the rendered
 * markdown needs these classes spelled out. Kept as one literal string because the
 * Tailwind scanner only sees class names that appear whole in a .jsx file.
 */
const PROSE = [
    'text-[15px] leading-relaxed text-slate-600 dark:text-slate-300',
    // Routes, permission names and Windows paths are routine in these docs and
    // would otherwise widen the whole article. Tailwind has no wrap-anywhere
    // utility at v3 (it lands in v4), hence the arbitrary property.
    '[overflow-wrap:anywhere]',
    '[&_h2]:mt-8 [&_h2]:mb-3 [&_h2]:scroll-mt-24 [&_h2]:text-xl [&_h2]:font-bold [&_h2]:text-slate-900 dark:[&_h2]:text-white',
    '[&_h3]:mt-6 [&_h3]:mb-2 [&_h3]:scroll-mt-24 [&_h3]:text-base [&_h3]:font-bold [&_h3]:text-slate-900 dark:[&_h3]:text-white',
    '[&_h4]:mt-5 [&_h4]:mb-2 [&_h4]:scroll-mt-24 [&_h4]:text-sm [&_h4]:font-semibold [&_h4]:text-slate-800 dark:[&_h4]:text-slate-100',
    '[&_p]:my-3',
    '[&_strong]:font-semibold [&_strong]:text-slate-800 dark:[&_strong]:text-slate-100',
    '[&_a]:font-medium [&_a]:text-primary-600 [&_a]:underline [&_a]:decoration-primary-200 hover:[&_a]:text-primary-700 dark:[&_a]:text-primary-400 dark:[&_a]:decoration-primary-800 dark:hover:[&_a]:text-primary-300',
    '[&_ul]:my-3 [&_ul]:list-disc [&_ul]:space-y-1 [&_ul]:pl-6',
    '[&_ol]:my-3 [&_ol]:list-decimal [&_ol]:space-y-1 [&_ol]:pl-6',
    '[&_li]:pl-1 [&_li::marker]:text-slate-400 dark:[&_li::marker]:text-slate-600',
    '[&_code]:rounded [&_code]:bg-slate-100 [&_code]:px-1.5 [&_code]:py-0.5 [&_code]:font-mono [&_code]:text-[13px] [&_code]:text-slate-800 dark:[&_code]:bg-slate-800 dark:[&_code]:text-slate-100',
    '[&_pre]:my-4 [&_pre]:overflow-x-auto [&_pre]:rounded-xl [&_pre]:bg-slate-900 [&_pre]:p-4 [&_pre]:text-slate-100',
    '[&_pre_code]:bg-transparent [&_pre_code]:p-0 [&_pre_code]:text-[13px]',
    // The wrapper comes from ScrollableTableRenderer, which keeps Tailwind classes
    // out of PHP. Its tabindex="0" is what makes the horizontal scroll reachable
    // by keyboard, so the focus ring here is required rather than decorative.
    '[&_.docs-table-scroll]:my-4 [&_.docs-table-scroll]:overflow-x-auto [&_.docs-table-scroll]:rounded-xl [&_.docs-table-scroll]:border [&_.docs-table-scroll]:border-slate-200 [&_.docs-table-scroll]:focus-visible:outline-none [&_.docs-table-scroll]:focus-visible:ring-2 [&_.docs-table-scroll]:focus-visible:ring-primary-500/40 dark:[&_.docs-table-scroll]:border-slate-700',
    // min-w-full rather than w-full: the table fills the box but is still allowed
    // to exceed it, which is what gives the wrapper something to scroll.
    '[&_table]:min-w-full [&_table]:border-collapse [&_table]:text-left [&_table]:text-xs',
    '[&_th]:border [&_th]:border-slate-200 [&_th]:bg-slate-50 [&_th]:px-2 [&_th]:py-2 [&_th]:font-semibold [&_th]:text-slate-700 [&_th]:whitespace-nowrap dark:[&_th]:border-slate-700 dark:[&_th]:bg-slate-800/60 dark:[&_th]:text-slate-200',
    '[&_td]:border [&_td]:border-slate-200 [&_td]:px-2 [&_td]:py-2 [&_td]:align-top dark:[&_td]:border-slate-700',
    '[&_blockquote]:my-4 [&_blockquote]:rounded-r-lg [&_blockquote]:border-l-4 [&_blockquote]:border-primary-300 [&_blockquote]:bg-primary-50/50 [&_blockquote]:px-4 [&_blockquote]:py-2 dark:[&_blockquote]:border-primary-800 dark:[&_blockquote]:bg-primary-950/20',
    '[&_hr]:my-6 [&_hr]:border-slate-200 dark:[&_hr]:border-slate-700',
    '[&_img]:my-4 [&_img]:w-full [&_img]:rounded-xl [&_img]:border [&_img]:border-slate-200 dark:[&_img]:border-slate-700',
    // CommonMark renders the permalink anchor *before* the heading text:
    // `<h2><a class="heading-permalink">¶</a>Daftar Isi</h2>`. So the gap that
    // separates the pilcrow from the words is margin on its right — ml-2 pushes
    // the ¶ away from the heading edge instead and leaves ¶Daftar Isi glued
    // together. mr-1.5 is the gap; opacity keeps it out of the way until hover.
    '[&_.heading-permalink]:-mr-1 [&_.heading-permalink]:mr-1.5 [&_.heading-permalink]:select-none [&_.heading-permalink]:text-slate-300 [&_.heading-permalink]:opacity-0 [&_.heading-permalink]:transition-opacity [&_.heading-permalink]:no-underline hover:[&_.heading-permalink]:text-primary-500 [&_h2:hover>.heading-permalink]:opacity-100 [&_h3:hover>.heading-permalink]:opacity-100 [&_h4:hover>.heading-permalink]:opacity-100 dark:[&_.heading-permalink]:text-slate-600',
].join(' ');

/** Every heading id in the table of contents, in document order. */
function flattenIds(items) {
    return items.flatMap((item) => [item.id, ...flattenIds(item.children)]);
}

function TocList({ toc, activeId, onNavigate }) {
    return (
        <ul className="space-y-0.5 border-l border-slate-200 dark:border-slate-700">
            {toc.map((item) => (
                <li key={item.id}>
                    <a
                        href={`#${item.id}`}
                        onClick={onNavigate}
                        aria-current={activeId === item.id ? 'location' : undefined}
                        // 44px on touch, compact in the desktop rail. A bare
                        // py-0.5 link is ~24px, which clears WCAG 2.2's minimum
                        // by nothing and is a miss on a phone.
                        className={`-ml-px flex min-h-touch items-center border-l-2 py-1.5 pl-3 text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary-500/40 lg:min-h-0 ${
                            activeId === item.id
                                ? 'border-primary-500 font-medium text-primary-600 dark:text-primary-400'
                                : 'border-transparent text-slate-500 hover:border-slate-300 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-100'
                        }`}
                    >
                        {item.title}
                    </a>
                    {item.children.length > 0 && (
                        <div className="mt-0.5 pl-3">
                            <TocList
                                toc={item.children}
                                activeId={activeId}
                                onNavigate={onNavigate}
                            />
                        </div>
                    )}
                </li>
            ))}
        </ul>
    );
}

/**
 * One rendered documentation page: header, article, table of contents, prev/next.
 *
 * Shared by the public reader and the dashboard one — `indexUrl`, `document.url`
 * and the neighbour links are all server-rendered, so this component contains no
 * route names and cannot drift between the two layouts.
 */
export default function DocsArticle({
    // Aliased, not destructured as `document`: the scroll-spy below needs the
    // browser's global `document`, and shadowing it here would break it.
    document: doc,
    html,
    toc,
    previous,
    next,
    indexUrl,
    availableLocales = [],
    labels,
}) {
    const ids = useMemo(() => flattenIds(toc), [toc]);
    const visibleRef = useRef(new Set());
    const [activeId, setActiveId] = useState(null);

    useEffect(() => {
        if (ids.length === 0) return undefined;

        const headings = ids
            .map((id) => document.getElementById(id))
            .filter((heading) => heading !== null);

        if (headings.length === 0) return undefined;

        // rootMargin keeps a heading "current" while it sits just below the sticky
        // dashboard navbar instead of only once it has scrolled under it.
        // root: null is deliberate — the dashboard scrolls a nested container, and
        // viewport-intersection still updates for that, where a scroll listener
        // on window would never fire.
        const observer = new IntersectionObserver(
            (entries) => {
                entries.forEach((entry) => {
                    if (entry.isIntersecting) {
                        visibleRef.current.add(entry.target.id);
                    } else {
                        visibleRef.current.delete(entry.target.id);
                    }
                });

                const nextId = ids.find((id) => visibleRef.current.has(id)) ?? null;
                setActiveId((current) => (current === nextId ? current : nextId));
            },
            { rootMargin: '-100px 0px -65% 0px' }
        );

        headings.forEach((heading) => observer.observe(heading));

        return () => observer.disconnect();
    }, [ids]);

    const goTo = (event) => {
        // The heading ids are already the fragment targets, but the dashboard
        // scrolls a nested container, so offset the jump past the sticky navbar.
        event.preventDefault();

        const target = document.getElementById(event.currentTarget.getAttribute('href').slice(1));

        if (!target) return;

        target.scrollIntoView({ behavior: 'smooth', block: 'start' });

        // Moving focus with the scroll is what makes the jump usable without a
        // mouse: leaving it on the link leaves a screen reader announcing the link
        // text while the viewport has already moved somewhere else entirely.
        if (!target.hasAttribute('tabindex')) {
            target.setAttribute('tabindex', '-1');
        }

        target.focus({ preventScroll: true });
        setActiveId(target.id);
    };

    return (
        <article>
            {/* Breadcrumb + source */}
            <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
                <nav aria-label={labels.breadcrumb}>
                    <ol className="flex flex-wrap items-center gap-1.5 text-sm">
                        <li>
                            <Link
                                href={indexUrl}
                                className="inline-flex min-h-touch items-center gap-1.5 rounded transition-colors hover:text-primary-600 dark:hover:text-primary-400"
                            >
                                <IconArrowLeft size={14} aria-hidden="true" />
                                {labels.backToIndex}
                            </Link>
                        </li>
                        <li aria-hidden="true" className="text-slate-300 dark:text-slate-600">
                            /
                        </li>
                        <li className="self-center text-slate-500 dark:text-slate-400">
                            {labels.categories[doc.category] ?? doc.category}
                        </li>
                    </ol>
                </nav>

                <a
                    href={doc.sourceUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-touch items-center gap-1.5 rounded-lg border border-slate-200 px-3 text-xs font-medium text-slate-600 transition-colors hover:border-primary-300 hover:text-primary-600 dark:border-slate-700 dark:text-slate-300 dark:hover:border-primary-700"
                >
                    <IconBrandGithub size={14} aria-hidden="true" />
                    {labels.viewSource}
                </a>
            </div>

            {/* Fallback notice — the reader asked for a language this document has
                no translation in, so it is being shown in the source language
                rather than silently reading as if it were translated. */}
            {!doc.translated && (
                <p className="mb-6 flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900 dark:border-amber-800 dark:bg-amber-950/30 dark:text-amber-200">
                    <IconLanguage size={16} aria-hidden="true" className="mt-0.5 shrink-0" />
                    <span>{labels.untranslatedFallback}</span>
                </p>
            )}

            {/* Title */}
            <header className="mb-8 border-b border-slate-200 pb-6 dark:border-slate-700">
                <div className="mb-3">
                    <DocsLanguageSwitcher
                        locales={availableLocales}
                        label={labels.languageLabel}
                        switchTo={labels.switchTo}
                    />
                </div>
                <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white md:text-3xl">
                    {doc.title}
                </h1>
                {doc.summary && (
                    <p className="mt-3 text-base text-slate-600 dark:text-slate-400">
                        {doc.summary}
                    </p>
                )}
            </header>

            {/* Table of contents — collapsed into a disclosure on small screens,
                where a sticky rail would eat the article width. */}
            {toc.length > 0 && (
                <details className="group mb-6 rounded-xl border border-slate-200 bg-white px-4 py-3 dark:border-slate-700 dark:bg-slate-800/60 lg:hidden">
                    <summary className="flex min-h-touch cursor-pointer list-none items-center justify-between text-sm font-medium text-slate-700 dark:text-slate-200 [&::-webkit-details-marker]:hidden">
                        <span className="inline-flex items-center gap-2">
                            <IconList size={16} aria-hidden="true" />
                            {labels.onThisPage}
                        </span>
                        <IconChevronDown
                            size={16}
                            aria-hidden="true"
                            className="shrink-0 transition-transform group-open:rotate-180"
                        />
                    </summary>
                    <nav aria-label={labels.onThisPage} className="mt-3">
                        <TocList toc={toc} activeId={activeId} onNavigate={goTo} />
                    </nav>
                </details>
            )}

            <div
                className={
                    toc.length > 0 ? 'lg:grid lg:grid-cols-[minmax(0,1fr)_15rem] lg:gap-10' : ''
                }
            >
                {/* Safe by construction: DocumentationController renders these
                    documents through CommonMark with `html_input: strip` and
                    `allow_unsafe_links: false`, so no raw markup in docs/ can
                    reach the browser as a tag or a script URL. */}
                <div className={PROSE} dangerouslySetInnerHTML={{ __html: html }} />

                {toc.length > 0 && (
                    <nav aria-label={labels.onThisPage} className="hidden lg:block">
                        <div className="sticky top-4">
                            <p className="mb-3 flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                                <IconList size={14} aria-hidden="true" />
                                {labels.onThisPage}
                            </p>
                            <TocList toc={toc} activeId={activeId} onNavigate={goTo} />
                        </div>
                    </nav>
                )}
            </div>

            {/* Previous / next */}
            {(previous || next) && (
                <nav
                    aria-label={labels.pagination}
                    className="mt-12 grid gap-3 border-t border-slate-200 pt-6 dark:border-slate-700 sm:grid-cols-2"
                >
                    {previous ? (
                        <Link
                            href={previous.url}
                            className="group rounded-xl border border-slate-200 p-4 transition-all hover:border-primary-300 hover:shadow-md dark:border-slate-700 dark:hover:border-primary-700"
                        >
                            <span className="flex items-center gap-1.5 text-xs font-medium text-slate-400 dark:text-slate-500">
                                <IconArrowLeft size={14} aria-hidden="true" />
                                {labels.previous}
                            </span>
                            <span className="mt-1 block font-semibold text-slate-800 transition-colors group-hover:text-primary-600 dark:text-slate-200 dark:group-hover:text-primary-400">
                                {previous.title}
                            </span>
                        </Link>
                    ) : (
                        <span />
                    )}

                    {next && (
                        <Link
                            href={next.url}
                            className="group rounded-xl border border-slate-200 p-4 text-right transition-all hover:border-primary-300 hover:shadow-md dark:border-slate-700 dark:hover:border-primary-700"
                        >
                            <span className="flex items-center justify-end gap-1.5 text-xs font-medium text-slate-400 dark:text-slate-500">
                                {labels.next}
                                <IconArrowRight size={14} aria-hidden="true" />
                            </span>
                            <span className="mt-1 block font-semibold text-slate-800 transition-colors group-hover:text-primary-600 dark:text-slate-200 dark:group-hover:text-primary-400">
                                {next.title}
                            </span>
                        </Link>
                    )}
                </nav>
            )}
        </article>
    );
}
