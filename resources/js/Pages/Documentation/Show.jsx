import { Head, usePage } from '@inertiajs/react';
import { useTranslation } from 'react-i18next';
import DashboardLayout from '@/Layouts/DashboardLayout';
import DocsArticle from '@/Components/Documentation/DocsArticle';

/**
 * One rendered documentation page, in the dashboard chrome.
 *
 * The sidebar links to this path, so Breadcrumb picks it up from Menu() without
 * the page having to describe itself — see Utils/Menu.jsx and
 * Components/Dashboard/Breadcrumb.jsx.
 */
function DocumentationShow({
    document: doc,
    html,
    toc,
    previous,
    next,
    indexUrl,
    availableLocales,
}) {
    const { t } = useTranslation();

    // The fallback banner names the reader's language; see Index.jsx.
    const locale = usePage().props.locale ?? {};
    const current = typeof locale === 'string' ? locale : locale.current;
    const names = typeof locale === 'string' ? {} : (locale.names ?? {});

    return (
        <div className="mx-auto max-w-5xl">
            <Head title={`${doc.title} — Nelsha Creations`} />

            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-700 dark:bg-slate-800/50 md:p-8">
                <DocsArticle
                    document={doc}
                    html={html}
                    toc={toc}
                    previous={previous}
                    next={next}
                    indexUrl={indexUrl}
                    availableLocales={availableLocales}
                    labels={{
                        categories: t('documentation.categories', { returnObjects: true }),
                        languageLabel: t('documentation.languageLabel'),
                        switchTo: t('documentation.switchTo'),
                        breadcrumb: t('documentation.breadcrumb'),
                        backToIndex: t('documentation.backToIndex'),
                        onThisPage: t('documentation.onThisPage'),
                        viewSource: t('documentation.viewSource'),
                        untranslatedFallback: t('documentation.untranslatedNotice', {
                            language: names[current] ?? current,
                        }),
                        pagination: t('documentation.pagination'),
                        previous: t('documentation.previous'),
                        next: t('documentation.next'),
                    }}
                />
            </div>
        </div>
    );
}

DocumentationShow.layout = (page) => <DashboardLayout children={page} />;

export default DocumentationShow;
