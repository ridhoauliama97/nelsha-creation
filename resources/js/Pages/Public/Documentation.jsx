import { Head, usePage } from '@inertiajs/react';
import { useTranslation } from 'react-i18next';
import PublicLayout from '@/Layouts/PublicLayout';
import DocsCatalog from '@/Components/Documentation/DocsCatalog';
import { IconBook2, IconBrandGithub } from '@tabler/icons-react';

/**
 * The guest-facing documentation index.
 *
 * The catalogue itself comes from the repository scan in
 * App\Support\Documentation\DocsRepository, so this page is layout and copy only —
 * adding docs/features/foo.md makes it appear here with no change to this file.
 */
export default function Documentation({
    categories,
    repositoryUrl,
    availableLocales,
    untranslated,
}) {
    const { t } = useTranslation();

    // See Pages/Documentation/Index.jsx: the notice names the reader's language,
    // so it needs the display name off the shared `locale` prop, read defensively.
    const locale = usePage().props.locale ?? {};
    const current = typeof locale === 'string' ? locale : locale.current;
    const names = typeof locale === 'string' ? {} : (locale.names ?? {});

    return (
        <PublicLayout active="/dokumentasi">
            <Head title={`${t('documentation.heading')} — Nelsha Creations`} />

            <section className="bg-gradient-to-b from-primary-50 px-6 pb-14 pt-20 dark:from-primary-950/40">
                <div className="mx-auto max-w-4xl text-center">
                    <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-primary-100 bg-primary-50 px-4 py-2 text-sm font-medium text-primary-600 dark:border-primary-900 dark:bg-primary-950/50 dark:text-primary-400">
                        <IconBook2 size={16} />
                        {t('documentation.badge')}
                    </div>
                    <h1 className="text-4xl font-extrabold text-slate-900 md:text-5xl dark:text-white">
                        {t('documentation.heading')}
                    </h1>
                    <p className="mx-auto mt-5 max-w-2xl text-lg text-slate-600 dark:text-slate-400">
                        {t('documentation.intro')}
                    </p>
                </div>
            </section>

            <section className="px-6 pb-20">
                <div className="mx-auto max-w-5xl">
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
            </section>

            <section className="px-6 pb-20">
                <div className="mx-auto max-w-3xl rounded-2xl border border-slate-200 bg-white p-8 text-center dark:border-slate-700 dark:bg-slate-800/60">
                    <h2 className="mb-2 text-xl font-bold text-slate-900 dark:text-white">
                        {t('documentation.ctaHeading')}
                    </h2>
                    <p className="mb-6 text-slate-600 dark:text-slate-400">
                        {t('documentation.ctaBody')}
                    </p>
                    <div className="flex flex-col items-center justify-center gap-3 sm:flex-row">
                        <a
                            href={repositoryUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-primary-500 to-primary-600 px-6 py-3 font-semibold text-white shadow-lg shadow-primary-500/25 transition-all hover:from-primary-600 hover:to-primary-700"
                        >
                            <IconBrandGithub size={18} />
                            {t('documentation.ctaGithub')}
                        </a>
                        <a
                            href={`${repositoryUrl}/discussions`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 px-6 py-3 text-sm font-semibold text-slate-600 transition-colors hover:border-primary-300 dark:border-slate-700 dark:text-slate-300 dark:hover:border-primary-700"
                        >
                            {t('documentation.ctaDiscussions')}
                        </a>
                    </div>
                </div>
            </section>
        </PublicLayout>
    );
}