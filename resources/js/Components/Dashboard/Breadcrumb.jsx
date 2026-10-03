import { Fragment } from 'react';
import { Link, usePage } from '@inertiajs/react';
import { IconChevronRight } from '@tabler/icons-react';
import { useTranslation } from 'react-i18next';
import Menu from '@/Utils/Menu';
import { isActiveUrl } from '@/Utils/activeUrl';

const toPath = (href) => {
    if (typeof href !== 'string') return null;
    if (!href.startsWith('http')) return href;
    try {
        return new URL(href).pathname;
    } catch {
        return null;
    }
};

/** Segment count of a route — the proxy for "how deep in the app is this". */
const depthOf = (href) => {
    const path = toPath(href);
    return path ? path.split('/').filter(Boolean).length : 0;
};

/**
 * Resolve the crumb trail for `url` from the sidebar.
 *
 * Longest-match is essential and easy to get wrong: `/dashboard` is a prefix of
 * `/dashboard/products`, so walking the menu and returning the *first* match puts
 * "Overview > Dashboard" on every page in the app. `Utils/activeUrl` documents the
 * same rule, and `Sidebar` gets it from `resolveActiveHrefs`.
 *
 * Exported separately from the component so the matching rule can be exercised
 * without rendering anything.
 */
export function buildCrumbs(menuNavigation, url, fallbackRoot) {
    const matches = [];

    for (const section of menuNavigation) {
        for (const detail of section.details) {
            // Only crumbs the current role can actually reach, so the trail cannot
            // reveal a module that exists but they have no permission for.
            if (detail.permissions !== true) {
                continue;
            }

            const children = Object.hasOwn(detail, 'subdetails')
                ? detail.subdetails.filter((sub) => sub.permissions === true)
                : [detail];

            const hit = children.find((child) => isActiveUrl(url, child.href));

            if (hit) {
                matches.push({ section, hit, landing: children[0]?.href ?? null });
            }
        }
    }

    if (matches.length > 0) {
        const winner = matches.reduce((best, candidate) =>
            depthOf(candidate.hit.href) > depthOf(best.hit.href) ? candidate : best
        );

        return [
            // The section heading is a collapse toggle, not a link, so the parent
            // crumb borrows its first visible child as a landing page.
            { title: winner.section.title, href: winner.landing },
            { title: winner.hit.title, href: winner.hit.href },
        ];
    }

    // Reached by every page the sidebar does not link to: the POS, the profile
    // pages, and the settings create/edit routes. Anchored on the dashboard rather
    // than inventing a label from the URL segment, which would leak route names
    // into the chrome.
    return [{ title: fallbackRoot, href: route('dashboard') }];
}

/**
 * Breadcrumb derived from the sidebar, so it can never drift from the menu.
 *
 * `Menu()` is a plain function that calls `usePage()`/`useTranslation()` during the
 * caller's render — the same convention `Sidebar` and `Navbar` already use. That is
 * what lets the crumbs follow a language switch for free: the titles come from
 * `t()` at call time, not from a snapshot taken at module load.
 */
export default function Breadcrumb({ className = '' }) {
    const { t } = useTranslation();
    const { url } = usePage();

    const crumbs = buildCrumbs(Menu(), url, t('sidebar.items.dashboard'));
    const lastIndex = crumbs.length - 1;

    return (
        <nav aria-label={t('common.ui.breadcrumb')} className={className}>
            <ol className="flex min-w-0 items-center gap-1.5 text-sm">
                {crumbs.map((crumb, index) => {
                    const isLast = index === lastIndex;

                    return (
                        <Fragment key={`${crumb.href ?? 'root'}-${index}`}>
                            {index > 0 && (
                                <IconChevronRight
                                    size={14}
                                    strokeWidth={2}
                                    aria-hidden="true"
                                    className="shrink-0 text-slate-300 dark:text-slate-600"
                                />
                            )}
                            <li className="min-w-0">
                                {isLast || !crumb.href ? (
                                    <span
                                        aria-current={isLast ? 'page' : undefined}
                                        className={`block truncate font-medium ${
                                            isLast
                                                ? 'text-slate-800 dark:text-slate-100'
                                                : 'text-slate-500 dark:text-slate-400'
                                        }`}
                                    >
                                        {crumb.title}
                                    </span>
                                ) : (
                                    <Link
                                        href={crumb.href}
                                        className="block truncate rounded transition-colors hover:text-primary-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500/40 dark:hover:text-primary-400"
                                    >
                                        {crumb.title}
                                    </Link>
                                )}
                            </li>
                        </Fragment>
                    );
                })}
            </ol>
        </nav>
    );
}
