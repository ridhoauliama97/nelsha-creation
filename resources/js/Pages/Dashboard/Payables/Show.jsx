import { useEffect, useState, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { Head, Link, useForm, usePage } from '@inertiajs/react';
import DashboardLayout from '@/Layouts/DashboardLayout';
import Select from '@/Components/Dashboard/Select';
import { IconArrowLeft, IconCreditCard, IconCash, IconPrinter } from '@tabler/icons-react';
import toast from 'react-hot-toast';
import { useAuthorization } from '@/Utils/authorization';
import { formatCurrency, formatDate as localeDate } from '@/Utils/format';

const formatDate = (value) => {
    if (!value) return '-';
    const d = new Date(value);
    if (Number.isNaN(d.getTime())) return value;
    return localeDate(d);
};

export default function PayableShow({ payable, bankAccounts = [] }) {
    const { t } = useTranslation();
    const { flash, storeProfile } = usePage().props;
    const { can } = useAuthorization();
    const [showForm, setShowForm] = useState(false);
    const [showPreview, setShowPreview] = useState(false);
    const printRef = useRef(null);
    const { data, setData, post, processing, reset, errors } = useForm({
        amount: '',
        paid_at: new Date().toISOString().slice(0, 10),
        method: 'cash',
        bank_account_id: '',
        note: '',
    });
    const canPayPayable = can('payables-pay');

    useEffect(() => {
        if (flash?.success) toast.success(flash.success);
        if (flash?.error) toast.error(flash.error);
    }, [flash]);

    // Plain local function inside the component, called from three places and
    // returning translated text — so `t` comes in as an argument.
    const statusBadge = (value, t) => {
        const base = 'px-2 py-1 text-xs font-semibold rounded-full';
        switch (value) {
            case 'paid':
                return (
                    <span className={`${base} bg-success-100 text-success-700`}>
                        {t('payables.show.status.paid')}
                    </span>
                );
            case 'partial':
                return (
                    <span className={`${base} bg-primary-100 text-primary-700`}>
                        {t('payables.show.status.partial')}
                    </span>
                );
            case 'overdue':
                return (
                    <span className={`${base} bg-rose-100 text-rose-700`}>
                        {t('payables.show.status.overdue')}
                    </span>
                );
            default:
                return (
                    <span className={`${base} bg-amber-100 text-amber-700`}>
                        {t('payables.show.status.unpaid')}
                    </span>
                );
        }
    };

    const submitPayment = (e) => {
        e.preventDefault();
        post(route('payables.pay', payable.id), {
            preserveScroll: true,
            onSuccess: () => {
                reset();
                setShowForm(false);
            },
        });
    };

    return (
        <>
            <Head title={t('payables.show.headTitle', { number: payable.document_number })} />
            <div className="space-y-6">
                <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                        <Link
                            href={route('payables.index')}
                            className="inline-flex items-center gap-2 rounded-xl bg-slate-100 px-3 py-2 text-slate-700 transition-colors hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
                        >
                            <IconArrowLeft size={18} />
                            {t('common.buttons.back')}
                        </Link>
                        <div>
                            <p className="text-xs text-slate-500">{t('common.columns.document')}</p>
                            <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
                                {payable.document_number}
                            </h1>
                        </div>
                    </div>
                    <div className="flex items-center gap-2">
                        <div>{statusBadge(payable.status, t)}</div>
                    </div>
                </div>

                <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
                    <div
                        ref={printRef}
                        className="space-y-4 rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900 lg:col-span-2 print:border-0 print:shadow-none"
                    >
                        <div className="grid grid-cols-2 gap-4 text-sm">
                            <div>
                                <p className="text-slate-500">{t('suppliers.title')}</p>
                                <p className="font-semibold text-slate-800 dark:text-white">
                                    {payable.supplier?.name || '-'}
                                </p>
                                {payable.supplier?.phone && (
                                    <p className="text-xs text-slate-500">
                                        {payable.supplier.phone}
                                    </p>
                                )}
                            </div>
                            <div className="text-right">
                                <p className="text-slate-500">{t('payables.show.dueDate')}</p>
                                <p className="font-semibold text-slate-800 dark:text-white">
                                    {formatDate(payable.due_date)}
                                </p>
                            </div>
                        </div>
                        <div className="grid grid-cols-3 gap-3">
                            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-700 dark:bg-slate-800">
                                <p className="text-xs text-slate-500">{t('common.labels.total')}</p>
                                <p className="text-lg font-bold text-slate-900 dark:text-white">
                                    {formatCurrency(payable.total)}
                                </p>
                            </div>
                            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-700 dark:bg-slate-800">
                                <p className="text-xs text-slate-500">{t('common.labels.paid')}</p>
                                <p className="text-lg font-bold text-success-600">
                                    {formatCurrency(payable.paid)}
                                </p>
                            </div>
                            <div className="rounded-xl border border-amber-100 bg-amber-50 p-3 dark:border-amber-800 dark:bg-amber-900/20">
                                <p className="text-xs text-amber-700">
                                    {t('common.labels.remaining')}
                                </p>
                                <p className="text-lg font-bold text-amber-700">
                                    {formatCurrency(payable.remaining)}
                                </p>
                            </div>
                        </div>
                        <div className="flex items-center justify-between">
                            <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">
                                {t('payables.show.paymentHistory')}
                            </p>
                            {payable.status !== 'paid' && canPayPayable && (
                                <button
                                    type="button"
                                    onClick={() => setShowForm(!showForm)}
                                    className="h-11 rounded-xl bg-primary-500 px-3 text-sm font-semibold text-white transition-colors hover:bg-primary-600"
                                >
                                    {t('payables.show.addPayment')}
                                </button>
                            )}
                        </div>

                        <div className="space-y-2">
                            {payable.payments?.length ? (
                                payable.payments.map((pay) => (
                                    <div
                                        key={pay.id}
                                        className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-700 dark:bg-slate-800"
                                    >
                                        <div>
                                            <p className="text-sm font-semibold text-slate-800 dark:text-white">
                                                {formatCurrency(pay.amount)}
                                            </p>
                                            <p className="text-xs text-slate-500">
                                                {formatDate(pay.paid_at)} •{' '}
                                                {pay.method || t('payables.show.methodUnknown')}
                                                {pay.bank_account &&
                                                    ` • ${pay.bank_account.bank_name}`}
                                            </p>
                                            {pay.note && (
                                                <p className="mt-1 text-xs text-slate-500">
                                                    {pay.note}
                                                </p>
                                            )}
                                        </div>
                                        <span className="text-xs text-slate-500">
                                            {pay.user?.name || '-'}
                                        </span>
                                    </div>
                                ))
                            ) : (
                                <div className="text-sm text-slate-500">
                                    {t('payables.show.noPayments')}
                                </div>
                            )}
                        </div>
                    </div>

                    <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900 print:hidden">
                        <p className="mb-3 text-sm font-semibold text-slate-800 dark:text-white">
                            {t('payables.show.debtDetails')}
                        </p>
                        <div className="space-y-2 text-sm text-slate-600 dark:text-slate-400">
                            <div className="flex justify-between">
                                <span>{t('common.columns.number')}</span>
                                <span className="font-semibold text-slate-800 dark:text-white">
                                    {payable.document_number}
                                </span>
                            </div>
                            <div className="flex justify-between">
                                <span>{t('payables.show.dueDate')}</span>
                                <span>{formatDate(payable.due_date)}</span>
                            </div>
                            <div className="flex justify-between">
                                <span>{t('common.labels.status')}</span>
                                <span>{statusBadge(payable.status, t)}</span>
                            </div>
                        </div>

                        {showForm && canPayPayable && (
                            <form onSubmit={submitPayment} className="mt-4 space-y-3">
                                <div>
                                    <label className="text-sm font-medium text-slate-700 dark:text-slate-200">
                                        {t('common.labels.amount')}
                                    </label>
                                    <input
                                        type="number"
                                        min="1"
                                        value={data.amount}
                                        onChange={(e) => setData('amount', e.target.value)}
                                        className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm focus:border-primary-500 focus:ring-2 focus:ring-primary-500/20 dark:border-slate-700 dark:bg-slate-800"
                                        required
                                    />
                                    {errors.amount && (
                                        <p className="mt-1 text-xs text-danger-500">
                                            {errors.amount}
                                        </p>
                                    )}
                                </div>
                                <div>
                                    <label className="text-sm font-medium text-slate-700 dark:text-slate-200">
                                        {t('payables.show.paidAt')}
                                    </label>
                                    <input
                                        type="date"
                                        value={data.paid_at}
                                        onChange={(e) => setData('paid_at', e.target.value)}
                                        className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm focus:border-primary-500 focus:ring-2 focus:ring-primary-500/20 dark:border-slate-700 dark:bg-slate-800"
                                        required
                                    />
                                </div>
                                <div className="grid grid-cols-2 gap-2">
                                    <button
                                        type="button"
                                        onClick={() => setData('method', 'cash')}
                                        className={`flex h-11 items-center justify-center gap-2 rounded-xl border-2 text-sm font-semibold ${
                                            data.method === 'cash'
                                                ? 'border-primary-500 bg-primary-50 text-primary-700'
                                                : 'border-slate-200 dark:border-slate-700'
                                        }`}
                                    >
                                        <IconCash size={16} />
                                        {t('transactions.print.paymentMethods.cash')}
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setData('method', 'bank_transfer')}
                                        className={`flex h-11 items-center justify-center gap-2 rounded-xl border-2 text-sm font-semibold ${
                                            data.method === 'bank_transfer'
                                                ? 'border-primary-500 bg-primary-50 text-primary-700'
                                                : 'border-slate-200 dark:border-slate-700'
                                        }`}
                                    >
                                        <IconCreditCard size={16} />
                                        {t('transactions.print.paymentMethods.bankTransfer')}
                                    </button>
                                </div>
                                {data.method === 'bank_transfer' && (
                                    <div>
                                        <label className="text-sm font-medium text-slate-700 dark:text-slate-200">
                                            {t('common.columns.account')}
                                        </label>
                                        <Select
                                            value={data.bank_account_id}
                                            onChange={(value) => setData('bank_account_id', value)}
                                            options={bankAccounts.map((bank) => ({
                                                value: bank.id,
                                                label: t('payables.show.bankOption', {
                                                    name: bank.bank_name,
                                                    number: bank.account_number,
                                                }),
                                            }))}
                                            placeholder={t('payables.show.pickBank')}
                                            className="w-full"
                                        />
                                    </div>
                                )}
                                <div>
                                    <label className="text-sm font-medium text-slate-700 dark:text-slate-200">
                                        {t('common.labels.optional')}
                                    </label>
                                    <textarea
                                        rows={2}
                                        value={data.note}
                                        onChange={(e) => setData('note', e.target.value)}
                                        className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm focus:border-primary-500 focus:ring-2 focus:ring-primary-500/20 dark:border-slate-700 dark:bg-slate-800"
                                        placeholder={t('payables.show.paymentNotePlaceholder')}
                                    />
                                </div>
                                <button
                                    type="submit"
                                    disabled={processing}
                                    className="flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-primary-500 text-sm font-semibold text-white transition-colors hover:bg-primary-600 disabled:opacity-50"
                                >
                                    {t('payables.show.savePayment')}
                                </button>
                            </form>
                        )}

                        <div className="mt-4">
                            <button
                                type="button"
                                onClick={() => setShowPreview(true)}
                                className="flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-slate-800 text-sm font-semibold text-white hover:bg-slate-900"
                            >
                                <IconPrinter size={18} />
                                {t('payables.show.previewPdf')}
                            </button>
                        </div>
                    </div>
                </div>
            </div>

            {showPreview && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4">
                    <div className="relative w-full max-w-3xl overflow-hidden rounded-2xl bg-white shadow-2xl dark:bg-slate-900">
                        <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3 dark:border-slate-800">
                            <div>
                                <p className="text-xs text-slate-500">
                                    {t('payables.show.previewTitle')}
                                </p>
                                <p className="text-sm font-semibold text-slate-800 dark:text-white">
                                    {payable.document_number}
                                </p>
                            </div>
                            <div className="flex items-center gap-2">
                                <a
                                    href={route('pdf.payables.show', payable.id)}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="inline-flex items-center gap-2 rounded-lg bg-primary-500 px-3 py-2 text-sm font-semibold text-white hover:bg-primary-600"
                                >
                                    <IconPrinter size={16} />
                                    {t('payables.show.pdfPrint')}
                                </a>
                                <button
                                    onClick={() => setShowPreview(false)}
                                    className="rounded-lg bg-slate-100 px-3 py-2 text-sm text-slate-700 dark:bg-slate-800 dark:text-slate-300"
                                >
                                    {t('common.buttons.close')}
                                </button>
                            </div>
                        </div>
                        <div className="bg-slate-50 p-6 dark:bg-slate-900">
                            <div className="print-area rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
                                <div className="flex items-start justify-between gap-4">
                                    <div className="flex items-center gap-3">
                                        <div className="flex h-12 w-12 items-center justify-center overflow-hidden rounded-md border border-slate-200">
                                            {storeProfile?.logo ? (
                                                <img
                                                    src={storeProfile.logo}
                                                    alt={storeProfile.name}
                                                    className="max-h-full max-w-full object-contain"
                                                />
                                            ) : (
                                                <span className="font-bold text-primary-600">
                                                    {storeProfile?.name?.[0] || 'T'}
                                                </span>
                                            )}
                                        </div>
                                        <div>
                                            <p className="text-lg font-bold text-slate-900 dark:text-white">
                                                {storeProfile?.name}
                                            </p>
                                            {storeProfile?.address && (
                                                <p className="text-xs text-slate-500">
                                                    {storeProfile.address}
                                                </p>
                                            )}
                                        </div>
                                    </div>
                                    <div className="text-right">
                                        <p className="text-xs text-slate-500">
                                            {t('common.columns.document')}
                                        </p>
                                        <p className="text-lg font-bold text-slate-900 dark:text-white">
                                            {payable.document_number}
                                        </p>
                                        <p className="text-xs text-slate-500">
                                            Jatuh tempo: {formatDate(payable.due_date)}
                                        </p>
                                    </div>
                                </div>

                                <div className="mt-4 grid grid-cols-2 gap-4 text-sm">
                                    <div>
                                        <p className="text-slate-500">{t('suppliers.title')}</p>
                                        <p className="font-semibold text-slate-800 dark:text-white">
                                            {payable.supplier?.name || '-'}
                                        </p>
                                        {payable.supplier?.phone && (
                                            <p className="text-xs text-slate-500">
                                                {payable.supplier.phone}
                                            </p>
                                        )}
                                    </div>
                                    <div className="text-right">
                                        <p className="text-slate-500">
                                            {t('common.labels.status')}
                                        </p>
                                        <p className="font-semibold text-slate-800 dark:text-white">
                                            {statusBadge(payable.status, t)}
                                        </p>
                                    </div>
                                </div>

                                <div className="mt-4 grid grid-cols-3 gap-3">
                                    <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-700 dark:bg-slate-800">
                                        <p className="text-xs text-slate-500">
                                            {t('common.labels.total')}
                                        </p>
                                        <p className="text-lg font-bold text-slate-900 dark:text-white">
                                            {formatCurrency(payable.total)}
                                        </p>
                                    </div>
                                    <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-700 dark:bg-slate-800">
                                        <p className="text-xs text-slate-500">
                                            {t('common.labels.paid')}
                                        </p>
                                        <p className="text-lg font-bold text-success-600">
                                            {formatCurrency(payable.paid)}
                                        </p>
                                    </div>
                                    <div className="rounded-xl border border-amber-100 bg-amber-50 p-3 dark:border-amber-800 dark:bg-amber-900/20">
                                        <p className="text-xs text-amber-700">
                                            {t('common.labels.remaining')}
                                        </p>
                                        <p className="text-lg font-bold text-amber-700">
                                            {formatCurrency(payable.remaining)}
                                        </p>
                                    </div>
                                </div>

                                <div className="mt-4">
                                    <p className="mb-2 text-sm font-semibold text-slate-700 dark:text-slate-200">
                                        {t('payables.show.paymentHistory')}
                                    </p>
                                    <div className="space-y-2 text-sm">
                                        {payable.payments?.length ? (
                                            payable.payments.map((pay) => (
                                                <div
                                                    key={pay.id}
                                                    className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-700 dark:bg-slate-800"
                                                >
                                                    <div>
                                                        <p className="font-semibold text-slate-800 dark:text-white">
                                                            {formatCurrency(pay.amount)}
                                                        </p>
                                                        <p className="text-xs text-slate-500">
                                                            {formatDate(pay.paid_at)} •{' '}
                                                            {pay.method ||
                                                                t('payables.show.methodUnknown')}
                                                            {pay.bank_account &&
                                                                ` • ${pay.bank_account.bank_name}`}
                                                        </p>
                                                    </div>
                                                    <span className="text-xs text-slate-500">
                                                        {pay.user?.name || '-'}
                                                    </span>
                                                </div>
                                            ))
                                        ) : (
                                            <div className="text-xs text-slate-500">
                                                {t('payables.show.noPayments')}
                                            </div>
                                        )}
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            <style>{`
                @media print {
                    body * { visibility: hidden; }
                    .print-area, .print-area * { visibility: visible; }
                    .print-area {
                        position: absolute;
                        left: 0;
                        top: 0;
                        width: 100%;
                    }
                }
            `}</style>
        </>
    );
}

PayableShow.layout = (page) => <DashboardLayout children={page} />;
