import { Head, usePage } from '@inertiajs/react';
import { useTranslation } from 'react-i18next';
import PublicLayout from '@/Layouts/PublicLayout';
import DocsArticle from '@/Components/Documentation/DocsArticle';

/** One rendered documentation page, in the public chrome. */
export default function DocumentationShow({
    document: doc,
    html,
    toc,
    previous,
    next,
    indexUrl,
    availableLocales,
}) {
    const { t } = useTranslation();

    // See Pages/Documentation/Show.jsx: the fallback banner names the reader's
    // language, which needs the display name off the shared `locale` prop.
    const locale = usePage().props.locale ?? {};
    const current = typeof locale === 'string' ? locale : locale.current;
    const names = typeof locale === 'string' ? {} : (locale.names ?? {});

    return (
        <PublicLayout active="/dokumentasi">
            <Head title={`${doc.title} — Nelsha Creations`} />

            <section className="px-6 py-14">
                <div className="mx-auto max-w-5xl">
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
            </section>
        </PublicLayout>
    );
}