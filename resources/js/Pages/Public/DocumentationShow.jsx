import { Head } from '@inertiajs/react';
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

    return (
        <PublicLayout active="/dokumentasi">
            <Head title={`${doc.title} — Larapos`} />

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
                            untranslatedFallback: t('documentation.untranslatedFallback'),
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