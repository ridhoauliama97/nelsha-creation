import { useState } from 'react';
import { Link, router } from '@inertiajs/react';
import { IconChevronRight, IconChevronLeft, IconDots } from '@tabler/icons-react';
import { useTranslation } from 'react-i18next';
import Select from '@/Components/Dashboard/Select';

/**
 * Pagination — robust & responsive.
 * Handles Laravel paginator links: prev/next (locale-proof), ellipsis,
 * disabled states, and wraps gracefully on mobile.
 */
export default function Pagination({ links }) {
    const { t } = useTranslation();
    // Hooks must run unconditionally, so perPage is initialised before the
    // short-circuit below. Reading it in useState is a one-time read of the URL.
    const [perPage, setPerPage] = useState(
        () => new URLSearchParams(window.location.search).get('per_page') || '10'
    );

    if (!links || links.length <= 3) return null;

    const changePerPage = (value) => {
        setPerPage(value);
        const url = new URL(window.location.href);
        url.searchParams.set('per_page', value);
        router.get(
            url.pathname + url.search,
            {},
            {
                preserveState: true,
                preserveScroll: true,
            }
        );
    };

    const numericLabels = links
        .map((l) => l.label)
        .filter((label) => /^\d+$/.test(label))
        .map(Number);

    const current = links.find((l) => l.active && /^\d+$/.test(l.label))?.label || '?';
    const total = numericLabels.length ? Math.max(...numericLabels) : '?';

    const baseBtn =
        'inline-flex items-center justify-center min-w-[34px] h-[34px] text-sm border rounded-lg bg-white text-slate-500 hover:bg-slate-100 dark:bg-slate-950 dark:text-slate-400 dark:hover:bg-slate-900 dark:border-slate-800 transition-colors';
    const activeBtn =
        'border-primary-500 bg-primary-50 text-primary-700 font-semibold dark:bg-primary-950/60 dark:text-primary-300 dark:border-primary-700';
    const disabledBtn = 'opacity-40 pointer-events-none';

    const isPrev = (item, i) =>
        i === 0 || item.label.includes('Previous') || item.label.includes('Sebelumnya');
    const isNext = (item, i) =>
        i === links.length - 1 || item.label.includes('Next') || item.label.includes('Berikutnya');
    const isEllipsis = (item) =>
        !item.url &&
        !/^\d+$/.test(item.label) &&
        !isPrev(item, 0) &&
        !isNext(item, links.length - 1);

    const previousLabel = t('common.pagination.previousPage');
    const nextLabel = t('common.pagination.nextPage');

    return (
        <nav
            aria-label={t('common.pagination.label')}
            className="mt-4 flex flex-col items-start justify-between gap-3 sm:flex-row sm:items-center lg:mt-5"
        >
            <div className="order-2 flex flex-wrap items-center gap-3 sm:order-1">
                <p className="text-sm text-slate-500 dark:text-slate-400">
                    {t('common.pagination.page')}{' '}
                    <span className="font-medium text-slate-700 dark:text-slate-200">
                        {current}
                    </span>{' '}
                    {t('common.pagination.of')}{' '}
                    <span className="font-medium text-slate-700 dark:text-slate-200">{total}</span>
                </p>

                <label className="flex items-center gap-1.5 text-sm text-slate-500 dark:text-slate-400">
                    <span className="hidden sm:inline">{t('common.pagination.show')}</span>
                    <Select
                        value={perPage}
                        onChange={changePerPage}
                        options={[
                            { value: '10', label: '10' },
                            { value: '25', label: '25' },
                            { value: '50', label: '50' },
                        ]}
                        size="sm"
                    />
                    <span className="hidden sm:inline">{t('common.pagination.perPage')}</span>
                </label>
            </div>

            <ul className="order-1 flex flex-wrap items-center justify-end gap-1.5 sm:order-2">
                {links.map((item, i) => {
                    if (isPrev(item, i)) {
                        return item.url ? (
                            <Link
                                key={i}
                                href={item.url}
                                className={baseBtn}
                                aria-label={previousLabel}
                                title={previousLabel}
                            >
                                <IconChevronLeft size={18} strokeWidth={1.5} />
                            </Link>
                        ) : (
                            <span
                                key={i}
                                className={`${baseBtn} ${disabledBtn}`}
                                aria-disabled="true"
                                aria-label={previousLabel}
                                title={previousLabel}
                            >
                                <IconChevronLeft size={18} strokeWidth={1.5} />
                            </span>
                        );
                    }

                    if (isNext(item, i)) {
                        return item.url ? (
                            <Link
                                key={i}
                                href={item.url}
                                className={baseBtn}
                                aria-label={nextLabel}
                                title={nextLabel}
                            >
                                <IconChevronRight size={18} strokeWidth={1.5} />
                            </Link>
                        ) : (
                            <span
                                key={i}
                                className={`${baseBtn} ${disabledBtn}`}
                                aria-disabled="true"
                                aria-label={nextLabel}
                                title={nextLabel}
                            >
                                <IconChevronRight size={18} strokeWidth={1.5} />
                            </span>
                        );
                    }

                    if (isEllipsis(item) || !item.url) {
                        return (
                            <span
                                key={i}
                                className={`${baseBtn} ${disabledBtn}`}
                                aria-disabled="true"
                            >
                                <IconDots size={16} />
                            </span>
                        );
                    }

                    return (
                        <Link
                            key={i}
                            href={item.url}
                            aria-current={item.active ? 'page' : undefined}
                            className={`${baseBtn} px-2.5 ${item.active ? activeBtn : ''}`}
                        >
                            {item.label}
                        </Link>
                    );
                })}
            </ul>
        </nav>
    );
}
