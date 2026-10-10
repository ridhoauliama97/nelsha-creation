import { Head, usePage } from '@inertiajs/react';
import { useTranslation } from 'react-i18next';
import DashboardLayout from '@/Layouts/DashboardLayout';
import DocsCatalog from '@/Components/Documentation/DocsCatalog';
import { IconBook2 } from '@tabler/icons-react';

/**
 * The dashboard copy of the documentation index.
 *
 * Reachable by any authenticated user — admin or cashier — with no permission
 * middleware, because a cashier who cannot read how the till works cannot do
 * their job. The catalogue is the same repository scan the public reader uses;
 * only the links differ, since they are built for `docs.show`.
 */
function DocumentationIndex({ categories, availableLocales, untranslated }) {
    const { t } = useTranslation();

    // The untranslated-notice sentence names the language the reader asked for,
    // which is not the one t() knows about: it needs the display name from the
    // shared `locale` prop ({current, available, names}). Read defensively for the
    // same reason DocsLanguageSwitcher does — a page sending its own top-level
    // `locale` would make locale.current undefined here.
    const locale = usePage().props.locale ?? {};
    const current = typeof locale === 'string' ? locale : locale.current;
    const names = typeof locale === 'string' ? {} : (locale.names ?? {});

    return (
        <div className="mx-auto max-w-5xl">
            <Head title={`${t('documentation.dashboardHeading')} — Nelsha Creations`} />

            <div className="mb-6 flex items-start gap-3">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-primary-500 to-primary-600">
                    <IconBook2 size={22} className="text-white" />
                </div>
                <div>
                    <h1 className="text-2xl font-bold text-slate-800 dark:text-white">
                        {t('documentation.dashboardHeading')}
                    </h1>
                    <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                        {t('documentation.dashboardIntro')}
                    </p>
                </div>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-700 dark:bg-slate-800/50">
                <DocsCatalog
                    categories={categories}
                    untranslated={untranslated}
                    availableLocales={availableLocales}
                    labels={{
                        categories: t('documentation.categories', { returnObjects: true }),
                        languageLabel: t('documentation.languageLabel'),
                        switchTo: t('documentation.switchTo'),
                        search: t('documentation.search'),
                        searchPlaceholder: t('documentation.searchPlaceholder'),
                        results: t('documentation.results'),
                        empty: t('documentation.empty'),
                        emptyHint: t('documentation.emptyHint'),
                        untranslatedIndexNotice: t('documentation.untranslatedIndexNotice'),
                        untranslatedLanguage: names[current] ?? current,
                    }}
                />
            </div>
        </div>
    );
}

DocumentationIndex.layout = (page) => <DashboardLayout children={page} />;

export default DocumentationIndex;
