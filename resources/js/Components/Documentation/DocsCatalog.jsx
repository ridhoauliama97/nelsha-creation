import { useState } from 'react';
import { Link } from '@inertiajs/react';
import { IconArrowRight, IconBook2, IconLanguage, IconSearch } from '@tabler/icons-react';
import DocsLanguageSwitcher from '@/Components/Documentation/DocsLanguageSwitcher';

/**
 * Strip diacritics and case so "retur" finds "Retur Penjualan" and "gudang"
 * finds a differently-cased title.
 *
 * i18next can do this server-side, but the catalogue arrives as plain strings from
 * the repository and doing it once here keeps the controller free of UI concerns.
 */
const normalize = (value) =>
    String(value ?? '')
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase();

/**
 * Substitute {{placeholders}} in a translated sentence.
 *
 * The banner used to be a hand-written .replace() chain that filled {{count}} and
 * {{total}} and quietly left {{language}} alone — so the catalogue notice shipped
 * a literal `{{language}}` to every reader who had not switched away from the
 * source language. Filling every key that was asked for means a placeholder added
 * to the locale files later cannot slip through the same way.
 *
 * The counts live here rather than at the call site because `total` is computed
 * from `categories` in this component, so the page cannot pass them.
 */
const fill = (template, values) =>
    String(template ?? '').replace(/\{\{(\w+)\}\}/g, (whole, key) =>
        values[key] !== undefined ? String(values[key]) : whole
    );

/**
 * The documentation index, shared by the public reader and the dashboard one.
 *
 * Every entry already carries a server-rendered `url`, which is what lets one
 * component serve `/dokumentasi` and `/dashboard/documentation` without knowing
 * which route family it is inside.
 */
export default function DocsCatalog({
    categories,
    untranslated = 0,
    availableLocales = [],
    labels,
}) {
    const [search, setSearch] = useState('');

    const total = categories.reduce((sum, category) => sum + category.entries.length, 0);

    // Deliberately not memoised. It was, with `labels` in the dependency list —
    // and `labels` is a fresh object literal on every render, so the memo never hit
    // and only pretended to be an optimisation. Filtering ~40 already-rendered
    // cards on each keystroke costs nothing.
    const query = normalize(search).trim();

    const visible = query
        ? categories
              .map((category) => ({
                  ...category,
                  // Matched against the *translated* category name, so typing
                  // "inventory" still finds it while the interface is Indonesian.
                  entries: category.entries.filter((entry) =>
                      normalize(
                          `${entry.title} ${entry.summary} ${labels.categories[category.key] ?? ''}`
                      ).includes(query)
                  ),
              }))
              .filter((category) => category.entries.length > 0)
        : categories;

    const shown = visible.reduce((sum, category) => sum + category.entries.length, 0);

    return (
        <div>
            {/* Language + search. The switcher sits here as well as on a document
                because the summaries below are document content too — a reader who
                cannot reach the right language from the index is stuck looking at
                Indonesian cards with no explanation. */}
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                <DocsLanguageSwitcher
                    locales={availableLocales}
                    label={labels.languageLabel}
                    switchTo={labels.switchTo}
                />

                {/* role="status" so the count is announced as it changes: the
                    filtered list is a silent visual change otherwise, and a
                    screen reader user has no other way to know the search landed. */}
                <p
                    role="status"
                    aria-live="polite"
                    className="text-xs font-medium uppercase tracking-wider text-slate-400 dark:text-slate-500"
                >
                    {fill(labels.results, { count: shown })}
                </p>
            </div>

            <div className="relative mb-6">
                <IconSearch
                    size={18}
                    aria-hidden="true"
                    className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 dark:text-slate-500"
                />
                <input
                    type="search"
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                    placeholder={labels.searchPlaceholder}
                    aria-label={labels.search}
                    enterKeyHint="search"
                    autoComplete="off"
                    spellCheck={false}
                    className="min-h-touch w-full rounded-xl border border-slate-200 bg-white py-3 pl-11 pr-4 text-sm text-slate-800 shadow-sm transition-colors placeholder:text-slate-400 focus:border-primary-400 focus:outline-none focus:ring-2 focus:ring-primary-500/20 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:placeholder:text-slate-500"
                />
            </div>

            {/* One warning for the whole index rather than a badge on every card:
                the cards are already in the source language, so marking each one
                would be the same sentence repeated dozens of times. */}
            {untranslated > 0 && (
                <p className="dark:bg:amber-950/30 mb-8 flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900 dark:border-amber-800 dark:text-amber-200">
                    <IconLanguage size={16} aria-hidden="true" className="mt-0.5 shrink-0" />
                    <span>
                        {fill(labels.untranslatedIndexNotice, {
                            count: untranslated,
                            total,
                            language: labels.untranslatedLanguage,
                        })}
                    </span>
                </p>
            )}

            {visible.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-slate-300 px-6 py-14 text-center dark:border-slate-700">
                    <IconBook2
                        size={32}
                        aria-hidden="true"
                        className="mx-auto mb-3 text-slate-300 dark:text-slate-600"
                    />
                    <p className="font-medium text-slate-700 dark:text-slate-200">{labels.empty}</p>
                    <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                        {labels.emptyHint}
                    </p>
                </div>
            ) : (
                <div className="space-y-12">
                    {visible.map((category) => (
                        <section
                            key={category.key}
                            // Names the heading so a screen reader announces
                            // which group it has entered rather than just "section".
                            aria-labelledby={`docs-category-${category.key}`}
                        >
                            <h2
                                id={`docs-category-${category.key}`}
                                className="mb-4 flex items-center gap-3 text-lg font-bold text-slate-900 dark:text-white"
                            >
                                <span
                                    aria-hidden="true"
                                    className="h-1 w-8 rounded-full bg-gradient-to-r from-primary-500 to-primary-600"
                                />
                                {labels.categories[category.key] ?? category.key}
                                <span className="text-sm font-normal text-slate-400 dark:text-slate-500">
                                    {category.entries.length}
                                </span>
                            </h2>

                            <div className="grid gap-3 sm:grid-cols-2">
                                {category.entries.map((entry) => (
                                    <Link
                                        key={entry.slug}
                                        href={entry.url}
                                        className="group rounded-xl border border-slate-200 bg-white p-5 transition-all hover:border-primary-300 hover:shadow-md dark:border-slate-700 dark:bg-slate-800/60 dark:hover:border-primary-700"
                                    >
                                        <div className="mb-2 flex items-start justify-between gap-3">
                                            <h3 className="font-semibold text-slate-900 transition-colors group-hover:text-primary-600 dark:text-white dark:group-hover:text-primary-400">
                                                {entry.title}
                                            </h3>
                                            <IconArrowRight
                                                size={16}
                                                aria-hidden="true"
                                                className="mt-1 shrink-0 text-slate-400 transition-all group-hover:translate-x-0.5 group-hover:text-primary-500"
                                            />
                                        </div>
                                        {entry.summary && (
                                            <p className="text-sm text-slate-500 dark:text-slate-400">
                                                {entry.summary}
                                            </p>
                                        )}
                                    </Link>
                                ))}
                            </div>
                        </section>
                    ))}
                </div>
            )}
        </div>
    );
}
