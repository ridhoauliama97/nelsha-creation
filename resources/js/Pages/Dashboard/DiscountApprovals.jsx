import { Head, Link, router } from '@inertiajs/react';
import { useTranslation } from 'react-i18next';
import DashboardLayout from '@/Layouts/DashboardLayout';
import { IconCheck, IconX, IconAlertCircle, IconEye } from '@tabler/icons-react';
import toast from 'react-hot-toast';

const formatCurrency = (v = 0) =>
    Number(v || 0).toLocaleString('id-ID', {
        style: 'currency',
        currency: 'IDR',
        minimumFractionDigits: 0,
    });

export default function DiscountApprovals({ pendingTransactions }) {
    const { t } = useTranslation();
    const confirm = (action, tx) => {
        if (
            !window.confirm(
                t(
                    action === 'approve'
                        ? 'discountApprovals.confirmApprove'
                        : 'discountApprovals.confirmDeny',
                    { invoice: tx.invoice }
                )
            )
        )
            return;
        router.post(
            route(`discount-approvals.${action}`, tx.id),
            {},
            {
                onSuccess: () =>
                    toast.success(
                        action === 'approve'
                            ? t('discountApprovals.approved')
                            : t('discountApprovals.rejected')
                    ),
                onError: () => toast.error('Gagal'),
            }
        );
    };

    return (
        <>
            <Head title={t('discountApprovals.title')} />
            <div className="space-y-6">
                <div>
                    <h1 className="flex items-center gap-2 text-2xl font-bold text-slate-900 dark:text-white">
                        <IconAlertCircle size={28} className="text-amber-500" />
                        {t('discountApprovals.title')}
                    </h1>
                    <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                        {t('discountApprovals.pendingCount', {
                            count: pendingTransactions.length,
                        })}
                    </p>
                </div>

                {pendingTransactions.length > 0 ? (
                    <div className="space-y-4">
                        {pendingTransactions.map((tx) => (
                            <div
                                key={tx.id}
                                className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900"
                            >
                                <div className="flex items-start justify-between">
                                    <div>
                                        <p className="font-semibold text-slate-800 dark:text-white">
                                            {tx.invoice}
                                        </p>
                                        <p className="text-sm text-slate-500 dark:text-slate-400">
                                            {t('common.columns.cashier')}: {tx.cashier}
                                        </p>
                                        <p className="text-sm text-slate-500 dark:text-slate-400">
                                            {t('common.columns.customer')}: {tx.customer}
                                        </p>
                                    </div>
                                    <Link
                                        href={route('transactions.print', tx.invoice)}
                                        className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                                    >
                                        <IconEye size={18} />
                                    </Link>
                                </div>
                                <div className="mt-3 flex items-center gap-4 text-sm">
                                    <span className="text-slate-500">
                                        Diskon:{' '}
                                        <strong className="text-danger-500">
                                            {formatCurrency(tx.discount)}
                                        </strong>
                                    </span>
                                    <span className="text-slate-500">
                                        {t('common.labels.total')}:{' '}
                                        <strong>{formatCurrency(tx.grand_total)}</strong>
                                    </span>
                                </div>
                                <div className="mt-4 flex gap-3">
                                    <button
                                        onClick={() => confirm('approve', tx)}
                                        className="inline-flex items-center gap-2 rounded-xl bg-success-500 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-success-600"
                                    >
                                        <IconCheck size={18} /> {t('common.buttons.approve')}
                                    </button>
                                    <button
                                        onClick={() => confirm('deny', tx)}
                                        className="inline-flex items-center gap-2 rounded-xl border border-danger-200 px-4 py-2 text-sm font-medium text-danger-600 transition-colors hover:bg-danger-50 dark:border-danger-800 dark:text-danger-400"
                                    >
                                        <IconX size={18} /> {t('common.buttons.deny')}
                                    </button>
                                </div>
                            </div>
                        ))}
                    </div>
                ) : (
                    <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center dark:border-slate-800 dark:bg-slate-900">
                        <IconCheck size={48} className="mx-auto mb-3 text-success-400" />
                        <p className="text-slate-500 dark:text-slate-400">
                            {t('discountApprovals.allVerified')}
                        </p>
                    </div>
                )}
            </div>
        </>
    );
}

DiscountApprovals.layout = (page) => <DashboardLayout children={page} />;
