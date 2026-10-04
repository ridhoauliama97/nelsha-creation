import DashboardLayout from '@/Layouts/DashboardLayout';
import { useTranslation } from 'react-i18next';
import { Head, Link, usePage } from '@inertiajs/react';
import {
    IconAlertTriangle,
    IconChartBar,
    IconClock,
    IconReceipt,
    IconTruck,
} from '@tabler/icons-react';

const formatCurrency = (value = 0) =>
    new Intl.NumberFormat('id-ID', {
        style: 'currency',
        currency: 'IDR',
        minimumFractionDigits: 0,
    }).format(value);

// Takes `t` because `t` is a hook and cannot be called at module scope.
const agingBucketLabel = (bucket, t) => {
    const map = {
        current: t('receivables.agingBuckets.current'),
        '0-30': t('receivables.agingBuckets.days30'),
        '31-60': t('receivables.agingBuckets.days60'),
        '61-90': t('receivables.agingBuckets.days90'),
        '90+': t('receivables.agingBuckets.days90Plus'),
        paid: t('receivables.show.status.paid'),
    };
    return map[bucket] || bucket;
};

const agingBucketColor = (bucket) => {
    const map = {
        current: 'bg-success-100 text-success-700 dark:bg-success-950/30 dark:text-success-400',
        '0-30': 'bg-success-100 text-success-700 dark:bg-success-950/30 dark:text-success-400',
        '31-60': 'bg-warning-100 text-warning-700 dark:bg-warning-950/30 dark:text-warning-400',
        '61-90': 'bg-orange-100 text-orange-700 dark:bg-orange-950/30 dark:text-orange-400',
        '90+': 'bg-rose-100 text-rose-700 dark:bg-rose-950/30 dark:text-rose-400',
        paid: 'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400',
    };
    return map[bucket] || 'bg-slate-100 text-slate-600';
};

export default function AgingIndex() {
    const { t } = useTranslation();
    const {
        payableAgingSummary,
        receivableAgingSummary,
        payableNotifications,
        receivableNotifications,
    } = usePage().props;

    const payableTotalOutstanding =
        payableAgingSummary?.reduce((s, b) => s + (b.remaining || 0), 0) || 0;
    const receivableTotalOutstanding =
        receivableAgingSummary?.reduce((s, b) => s + (b.remaining || 0), 0) || 0;

    const payablesDueSoon = payableNotifications?.length || 0;
    const receivablesDueSoon = receivableNotifications?.length || 0;

    return (
        <>
            <Head title={t('reports.aging.headTitle')} />
            <div className="space-y-6">
                <div>
                    <h1 className="flex items-center gap-2 text-2xl font-bold text-slate-900 dark:text-white">
                        <IconChartBar size={28} className="text-primary-500" />
                        {t('reports.aging.headTitle')}
                    </h1>
                    <p className="text-sm text-slate-500 dark:text-slate-400">
                        {t('reports.aging.subtitle')}
                    </p>
                </div>

                {/* Summary Cards */}
                <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
                    <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
                        <div className="mb-3 flex items-center gap-2">
                            <div className="rounded-lg bg-rose-50 p-2 dark:bg-rose-950/30">
                                <IconTruck size={20} className="text-rose-500" />
                            </div>
                            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                                {t('reports.aging.totalPayables')}
                            </p>
                        </div>
                        <p className="text-2xl font-bold text-slate-900 dark:text-white">
                            {formatCurrency(payableTotalOutstanding)}
                        </p>
                        <p className="mt-1 text-xs text-slate-500">
                            {payablesDueSoon} akan jatuh tempo
                        </p>
                    </div>

                    <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
                        <div className="mb-3 flex items-center gap-2">
                            <div className="rounded-lg bg-primary-50 p-2 dark:bg-primary-950/30">
                                <IconReceipt size={20} className="text-primary-500" />
                            </div>
                            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                                {t('reports.aging.totalReceivables')}
                            </p>
                        </div>
                        <p className="text-2xl font-bold text-slate-900 dark:text-white">
                            {formatCurrency(receivableTotalOutstanding)}
                        </p>
                        <p className="mt-1 text-xs text-slate-500">
                            {receivablesDueSoon} akan jatuh tempo
                        </p>
                    </div>

                    <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
                        <div className="mb-3 flex items-center gap-2">
                            <div className="rounded-lg bg-amber-50 p-2 dark:bg-amber-950/30">
                                <IconAlertTriangle size={20} className="text-amber-500" />
                            </div>
                            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                                {t('reports.aging.payablesOverdue')}
                            </p>
                        </div>
                        <p className="text-2xl font-bold text-amber-600">
                            {formatCurrency(
                                (payableAgingSummary?.find((b) => b.bucket === '90+')?.remaining ||
                                    0) +
                                    (payableAgingSummary?.find((b) => b.bucket === '61-90')
                                        ?.remaining || 0)
                            )}
                        </p>
                        <p className="mt-1 text-xs text-slate-500">
                            {t('reports.aging.days61Plus')}
                        </p>
                    </div>

                    <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
                        <div className="mb-3 flex items-center gap-2">
                            <div className="rounded-lg bg-rose-50 p-2 dark:bg-rose-950/30">
                                <IconReceipt size={20} className="text-rose-500" />
                            </div>
                            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                                {t('reports.aging.receivablesOverdue')}
                            </p>
                        </div>
                        <p className="text-2xl font-bold text-rose-600">
                            {formatCurrency(
                                (receivableAgingSummary?.find((b) => b.bucket === '90+')
                                    ?.remaining || 0) +
                                    (receivableAgingSummary?.find((b) => b.bucket === '61-90')
                                        ?.remaining || 0)
                            )}
                        </p>
                        <p className="mt-1 text-xs text-slate-500">
                            {t('reports.aging.days61Plus')}
                        </p>
                    </div>
                </div>

                <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                    {/* Payable Aging */}
                    <div className="rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
                        <div className="border-b border-slate-100 px-5 py-4 dark:border-slate-800">
                            <h2 className="flex items-center gap-2 text-lg font-semibold text-slate-900 dark:text-white">
                                <IconTruck size={20} className="text-rose-500" />
                                {t('reports.aging.payableAging')}
                            </h2>
                        </div>
                        <div className="p-5">
                            <div className="mb-6 space-y-3">
                                {payableAgingSummary?.map((bucket) => (
                                    <div
                                        key={bucket.bucket}
                                        className="flex items-center justify-between"
                                    >
                                        <span
                                            className={`rounded-full px-2.5 py-1 text-xs font-semibold ${agingBucketColor(bucket.bucket)}`}
                                        >
                                            {agingBucketLabel(bucket.bucket, t)}
                                        </span>
                                        <div className="text-right">
                                            <p className="text-sm font-bold text-slate-800 dark:text-white">
                                                {formatCurrency(bucket.remaining)}
                                            </p>
                                            <p className="text-xs text-slate-500">
                                                {bucket.count} nota
                                            </p>
                                        </div>
                                    </div>
                                ))}
                            </div>

                            {payableNotifications?.length > 0 && (
                                <div>
                                    <h3 className="mb-3 flex items-center gap-1.5 text-sm font-semibold text-slate-700 dark:text-slate-200">
                                        <IconClock size={16} className="text-warning-500" />
                                        {t('reports.aging.dueSoon')}
                                    </h3>
                                    <div className="space-y-2">
                                        {payableNotifications.map((item) => (
                                            <Link
                                                key={item.id}
                                                href={route('payables.show', item.id)}
                                                className="flex items-center justify-between rounded-xl border border-slate-100 p-3 transition-colors hover:bg-slate-50 dark:border-slate-800 dark:hover:bg-slate-800/50"
                                            >
                                                <div>
                                                    <p className="text-sm font-medium text-slate-800 dark:text-white">
                                                        {item.title}
                                                    </p>
                                                    <p className="text-xs text-slate-500">
                                                        {item.time}
                                                    </p>
                                                </div>
                                                <div className="text-right">
                                                    <p className="text-sm font-semibold text-warning-600">
                                                        {item.subtitle}
                                                    </p>
                                                </div>
                                            </Link>
                                        ))}
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Receivable Aging */}
                    <div className="rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
                        <div className="border-b border-slate-100 px-5 py-4 dark:border-slate-800">
                            <h2 className="flex items-center gap-2 text-lg font-semibold text-slate-900 dark:text-white">
                                <IconReceipt size={20} className="text-primary-500" />
                                {t('reports.aging.receivableAging')}
                            </h2>
                        </div>
                        <div className="p-5">
                            <div className="mb-6 space-y-3">
                                {receivableAgingSummary?.map((bucket) => (
                                    <div
                                        key={bucket.bucket}
                                        className="flex items-center justify-between"
                                    >
                                        <span
                                            className={`rounded-full px-2.5 py-1 text-xs font-semibold ${agingBucketColor(bucket.bucket)}`}
                                        >
                                            {agingBucketLabel(bucket.bucket, t)}
                                        </span>
                                        <div className="text-right">
                                            <p className="text-sm font-bold text-slate-800 dark:text-white">
                                                {formatCurrency(bucket.remaining)}
                                            </p>
                                            <p className="text-xs text-slate-500">
                                                {bucket.count} nota
                                            </p>
                                        </div>
                                    </div>
                                ))}
                            </div>

                            {receivableNotifications?.length > 0 && (
                                <div>
                                    <h3 className="mb-3 flex items-center gap-1.5 text-sm font-semibold text-slate-700 dark:text-slate-200">
                                        <IconClock size={16} className="text-warning-500" />
                                        {t('reports.aging.dueSoon')}
                                    </h3>
                                    <div className="space-y-2">
                                        {receivableNotifications.map((item) => (
                                            <Link
                                                key={item.id}
                                                href={route('receivables.show', item.id)}
                                                className="flex items-center justify-between rounded-xl border border-slate-100 p-3 transition-colors hover:bg-slate-50 dark:border-slate-800 dark:hover:bg-slate-800/50"
                                            >
                                                <div>
                                                    <p className="text-sm font-medium text-slate-800 dark:text-white">
                                                        {item.title}
                                                    </p>
                                                    <p className="text-xs text-slate-500">
                                                        {item.time}
                                                    </p>
                                                </div>
                                                <div className="text-right">
                                                    <p className="text-sm font-semibold text-warning-600">
                                                        {item.subtitle}
                                                    </p>
                                                </div>
                                            </Link>
                                        ))}
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </div>
        </>
    );
}

AgingIndex.layout = (page) => <DashboardLayout children={page} />;
