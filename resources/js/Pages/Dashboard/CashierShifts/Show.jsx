import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Head, Link, router, usePage } from '@inertiajs/react';
import DashboardLayout from '@/Layouts/DashboardLayout';
import {
    IconArrowLeft,
    IconCashBanknote,
    IconPrinter,
    IconReceipt,
    IconRotateClockwise2,
    IconWallet,
} from '@tabler/icons-react';
import { useAuthorization } from '@/Utils/authorization';
import { formatCurrency, formatDateTime as localeDateTime } from '@/Utils/format';

// Shift timestamps read as a full date here rather than the medium style the shared
// helper defaults to, and an absent value renders as a dash instead of
// "Invalid Date". Both are this page's behaviour, so both are kept.
const formatDateTime = (value) => {
    if (!value) return '-';

    return localeDateTime(value, { dateStyle: 'full', timeStyle: 'short' });
};

function MetricCard({ title, value, icon: Icon }) {
    return (
        <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center gap-2 text-sm text-slate-500 dark:text-slate-400">
                <Icon size={18} />
                <span>{title}</span>
            </div>
            <p className="mt-3 text-xl font-semibold text-slate-900 dark:text-white">{value}</p>
        </div>
    );
}

export default function Show({ cashierShift, canForceClose = false }) {
    const { t } = useTranslation();
    const { auth, errors } = usePage().props;
    const { can } = useAuthorization();
    const [actualCash, setActualCash] = useState(
        cashierShift.actual_cash !== null ? String(cashierShift.actual_cash) : ''
    );
    const [closeNotes, setCloseNotes] = useState(cashierShift.close_notes || '');

    const canCloseShift = useMemo(() => {
        if (cashierShift.status !== 'open') return false;

        return (
            can('cashier-shifts-close') &&
            (cashierShift.user?.id === auth?.user?.id || auth?.super || canForceClose)
        );
    }, [
        auth?.super,
        auth?.user?.id,
        can,
        canForceClose,
        cashierShift.status,
        cashierShift.user?.id,
    ]);

    const actualCashNumber = Number(actualCash || 0);
    const difference =
        actualCash === '' ? null : actualCashNumber - Number(cashierShift.expected_cash || 0);

    const handleCloseShift = (event) => {
        event.preventDefault();

        router.post(route('cashier-shifts.close', cashierShift.id), {
            actual_cash: actualCashNumber,
            close_notes: closeNotes,
        });
    };

    return (
        <>
            <Head title={t('cashierShifts.show.headTitle', { id: cashierShift.id })} />

            <div className="space-y-6">
                <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
                    <div>
                        <Link
                            href={route('cashier-shifts.index')}
                            className="mb-3 inline-flex items-center gap-2 text-sm font-medium text-slate-500 transition hover:text-primary-600 dark:text-slate-400 dark:hover:text-primary-400"
                        >
                            <IconArrowLeft size={16} />
                            <span>{t('cashierShifts.show.backToHistory')}</span>
                        </Link>
                        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
                            Shift Kasir {cashierShift.user?.name || '-'}
                        </h1>
                        <p className="text-sm text-slate-500 dark:text-slate-400">
                            Dibuka {formatDateTime(cashierShift.opened_at)}
                        </p>
                    </div>
                    {cashierShift.status !== 'open' && (
                        <button
                            type="button"
                            onClick={() =>
                                window.open(
                                    route('cashier-shifts.report', {
                                        cashierShift: cashierShift.id,
                                        type: 'z',
                                    }),
                                    '_blank'
                                )
                            }
                            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                        >
                            <IconPrinter size={18} />
                            <span>{t('cashierShifts.show.printZReport')}</span>
                        </button>
                    )}
                    <span
                        className={`inline-flex rounded-full px-3 py-1.5 text-sm font-semibold ${
                            cashierShift.status === 'open'
                                ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400'
                                : cashierShift.status === 'force_closed'
                                  ? 'bg-rose-100 text-rose-700 dark:bg-rose-950/40 dark:text-rose-400'
                                  : 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
                        }`}
                    >
                        {cashierShift.status === 'open'
                            ? t('cashierShifts.show.status.open')
                            : cashierShift.status === 'force_closed'
                              ? t('cashierShifts.show.status.forceClosed')
                              : t('cashierShifts.show.status.closed')}
                    </span>
                </div>

                <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
                    <MetricCard
                        title={t('cashierShifts.show.openingCash')}
                        value={formatCurrency(cashierShift.opening_cash)}
                        icon={IconWallet}
                    />
                    <MetricCard
                        title={t('cashierShifts.show.expectedCash')}
                        value={formatCurrency(cashierShift.expected_cash)}
                        icon={IconCashBanknote}
                    />
                    <MetricCard
                        title={t('cashierShifts.show.cashSales')}
                        value={formatCurrency(cashierShift.cash_sales_total)}
                        icon={IconReceipt}
                    />
                    <MetricCard
                        title={t('cashierShifts.show.cashRefunds')}
                        value={formatCurrency(cashierShift.cash_refund_total)}
                        icon={IconRotateClockwise2}
                    />
                </div>

                <div className="grid gap-6 xl:grid-cols-[1.2fr_0.8fr]">
                    <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
                        <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
                            {t('cashierShifts.show.summary')}
                        </h2>
                        <div className="mt-5 grid gap-4 md:grid-cols-2">
                            <div>
                                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                                    {t('common.columns.cashier')}
                                </p>
                                <p className="mt-2 text-sm text-slate-900 dark:text-white">
                                    {cashierShift.user?.name || '-'}
                                </p>
                            </div>
                            <div>
                                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                                    {t('cashierShifts.show.warehouse')}
                                </p>
                                <p className="mt-2 text-sm text-slate-900 dark:text-white">
                                    {cashierShift.warehouse?.name || '-'}
                                </p>
                            </div>
                            <div>
                                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                                    {t('cashierShifts.show.openedBy')}
                                </p>
                                <p className="mt-2 text-sm text-slate-900 dark:text-white">
                                    {cashierShift.opened_by?.name || '-'}
                                </p>
                            </div>
                            <div>
                                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                                    {t('cashierShifts.show.closedAt')}
                                </p>
                                <p className="mt-2 text-sm text-slate-900 dark:text-white">
                                    {formatDateTime(cashierShift.closed_at)}
                                </p>
                            </div>
                            <div>
                                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                                    {t('cashierShifts.show.closedBy')}
                                </p>
                                <p className="mt-2 text-sm text-slate-900 dark:text-white">
                                    {cashierShift.closed_by?.name || '-'}
                                </p>
                            </div>
                            <div>
                                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                                    {t('cashierShifts.show.totalTransactions')}
                                </p>
                                <p className="mt-2 text-sm text-slate-900 dark:text-white">
                                    {cashierShift.transactions_count}
                                </p>
                            </div>
                            <div>
                                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                                    {t('cashierShifts.show.totalReturns')}
                                </p>
                                <p className="mt-2 text-sm text-slate-900 dark:text-white">
                                    {cashierShift.sales_returns_count}
                                </p>
                            </div>
                            <div>
                                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                                    {t('cashierShifts.show.nonCashSales')}
                                </p>
                                <p className="mt-2 text-sm text-slate-900 dark:text-white">
                                    {formatCurrency(cashierShift.non_cash_sales_total)}
                                </p>
                            </div>
                            <div>
                                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                                    {t('cashierShifts.show.nonCashRefunds')}
                                </p>
                                <p className="mt-2 text-sm text-slate-900 dark:text-white">
                                    {formatCurrency(cashierShift.non_cash_refund_total)}
                                </p>
                            </div>
                        </div>

                        <div className="mt-5 grid gap-4 md:grid-cols-2">
                            <div className="rounded-2xl bg-slate-50 p-4 dark:bg-slate-800/60">
                                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                                    {t('cashierShifts.show.shiftNotes')}
                                </p>
                                <p className="mt-2 text-sm text-slate-700 dark:text-slate-300">
                                    {cashierShift.notes || t('cashierShifts.show.noOpeningNotes')}
                                </p>
                            </div>
                            <div className="rounded-2xl bg-slate-50 p-4 dark:bg-slate-800/60">
                                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                                    {t('cashierShifts.show.closingNotes')}
                                </p>
                                <p className="mt-2 text-sm text-slate-700 dark:text-slate-300">
                                    {cashierShift.close_notes ||
                                        t('cashierShifts.show.noClosingNotes')}
                                </p>
                            </div>
                        </div>
                    </div>

                    <div className="space-y-6">
                        <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
                            <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
                                {t('cashierShifts.show.cashClosing')}
                            </h2>
                            <div className="mt-4 space-y-3">
                                <div className="flex items-center justify-between rounded-xl bg-slate-50 px-4 py-3 dark:bg-slate-800/60">
                                    <span className="text-sm text-slate-500 dark:text-slate-400">
                                        {t('cashierShifts.show.expectedCash')}
                                    </span>
                                    <span className="font-semibold text-slate-900 dark:text-white">
                                        {formatCurrency(cashierShift.expected_cash)}
                                    </span>
                                </div>
                                <div className="flex items-center justify-between rounded-xl bg-slate-50 px-4 py-3 dark:bg-slate-800/60">
                                    <span className="text-sm text-slate-500 dark:text-slate-400">
                                        {t('cashierShifts.show.actualCash')}
                                    </span>
                                    <span className="font-semibold text-slate-900 dark:text-white">
                                        {cashierShift.actual_cash === null
                                            ? '-'
                                            : formatCurrency(cashierShift.actual_cash)}
                                    </span>
                                </div>
                                <div className="flex items-center justify-between rounded-xl bg-slate-50 px-4 py-3 dark:bg-slate-800/60">
                                    <span className="text-sm text-slate-500 dark:text-slate-400">
                                        {t('common.columns.difference')}
                                    </span>
                                    <span className="font-semibold text-slate-900 dark:text-white">
                                        {cashierShift.cash_difference === null
                                            ? '-'
                                            : formatCurrency(cashierShift.cash_difference)}
                                    </span>
                                </div>
                            </div>
                        </div>

                        {canCloseShift && (
                            <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
                                <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
                                    {t('cashierShifts.show.closeShift')}
                                </h2>
                                <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                                    {t('cashierShifts.show.closeShiftHint')}
                                </p>
                                <form onSubmit={handleCloseShift} className="mt-4 space-y-4">
                                    <div>
                                        <label className="mb-2 block text-sm font-medium text-slate-700 dark:text-slate-300">
                                            {t('cashierShifts.show.physicalCash')}
                                        </label>
                                        <input
                                            type="number"
                                            min="0"
                                            value={actualCash}
                                            onChange={(event) => setActualCash(event.target.value)}
                                            className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50 px-4 text-sm text-slate-800 outline-none transition focus:border-primary-500 focus:ring-2 focus:ring-primary-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                                        />
                                        {errors?.actual_cash && (
                                            <p className="mt-2 text-xs text-rose-500">
                                                {errors.actual_cash}
                                            </p>
                                        )}
                                    </div>
                                    <div>
                                        <label className="mb-2 block text-sm font-medium text-slate-700 dark:text-slate-300">
                                            {t('cashierShifts.show.closingNotes')}
                                        </label>
                                        <textarea
                                            rows={4}
                                            value={closeNotes}
                                            onChange={(event) => setCloseNotes(event.target.value)}
                                            className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-800 outline-none transition focus:border-primary-500 focus:ring-2 focus:ring-primary-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                                            placeholder={t('common.labels.optional')}
                                        />
                                    </div>
                                    {difference !== null && (
                                        <div
                                            className={`rounded-xl px-4 py-3 text-sm ${
                                                difference === 0
                                                    ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/30 dark:text-emerald-300'
                                                    : 'bg-amber-50 text-amber-700 dark:bg-amber-950/30 dark:text-amber-300'
                                            }`}
                                        >
                                            {t('cashierShifts.show.closingDifference', {
                                                amount: formatCurrency(difference),
                                            })}
                                        </div>
                                    )}
                                    <button
                                        type="submit"
                                        className="inline-flex items-center gap-2 rounded-xl bg-primary-500 px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-primary-600"
                                    >
                                        <IconCashBanknote size={18} />
                                        <span>{t('cashierShifts.show.finaliseClosing')}</span>
                                    </button>
                                </form>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </>
    );
}

Show.layout = (page) => <DashboardLayout children={page} />;
