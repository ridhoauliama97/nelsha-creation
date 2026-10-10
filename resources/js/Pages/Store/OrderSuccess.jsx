import { useTranslation } from 'react-i18next';
import { Head, Link, usePage } from '@inertiajs/react';
import PublicLayout from '@/Layouts/PublicLayout';
import { IconCheck, IconBrandWhatsapp, IconCopy, IconArrowRight } from '@tabler/icons-react';
import { useState } from 'react';

export default function StoreOrderSuccess() {
    const { t } = useTranslation();
    const { transaction, waLink, waNumber } = usePage().props;

    const [copied, setCopied] = useState(false);

    const formatPrice = (price) => {
        return new Intl.NumberFormat('id-ID', {
            style: 'currency',
            currency: 'IDR',
            minimumFractionDigits: 0,
        }).format(price);
    };

    const copyInvoice = () => {
        navigator.clipboard.writeText(transaction.invoice);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
    };

    return (
        <PublicLayout active="/toko">
            <Head title={t('store.success.title')} />

            <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6 lg:px-8">
                <div className="mb-8 text-center">
                    <IconCheck className="mx-auto mb-4 h-20 w-20 text-emerald-500" />
                    <h1 className="mb-2 text-3xl font-bold text-slate-900 dark:text-white">
                        {t('store.success.title')}
                    </h1>
                    <p className="text-slate-600 dark:text-slate-300">
                        {t('store.success.subtitle')}
                    </p>
                </div>

                {/* Order Details */}
                <div className="mb-6 rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-700 dark:bg-slate-800">
                    <h2 className="mb-4 text-lg font-semibold text-slate-900 dark:text-white">
                        {t('store.success.orderDetails')}
                    </h2>

                    <div className="space-y-3">
                        <div className="flex items-center justify-between">
                            <span className="text-slate-600 dark:text-slate-300">
                                {t('store.success.invoiceNumber')}
                            </span>
                            <div className="flex items-center gap-2">
                                <span className="font-mono font-semibold text-slate-900 dark:text-white">
                                    {transaction.invoice}
                                </span>
                                <button
                                    onClick={copyInvoice}
                                    className="p-1 text-slate-400 hover:text-primary-600 dark:hover:text-primary-400"
                                    title={
                                        copied ? t('store.success.copied') : t('store.success.copy')
                                    }
                                    aria-label={
                                        copied ? t('store.success.copied') : t('store.success.copy')
                                    }
                                >
                                    {copied ? (
                                        <IconCheck className="h-4 w-4 text-emerald-500" />
                                    ) : (
                                        <IconCopy className="h-4 w-4" />
                                    )}
                                </button>
                            </div>
                        </div>

                        <div className="flex items-center justify-between">
                            <span className="text-slate-600 dark:text-slate-300">
                                {t('store.success.total')}
                            </span>
                            <span className="font-bold text-primary-600 dark:text-primary-400">
                                {formatPrice(transaction.grand_total)}
                            </span>
                        </div>

                        <div className="flex items-center justify-between">
                            <span className="text-slate-600 dark:text-slate-300">
                                {t('store.success.paymentMethod')}
                            </span>
                            <span className="text-slate-900 dark:text-white">
                                {transaction.bank_account?.bank_name} -{' '}
                                {transaction.bank_account?.account_number}
                            </span>
                        </div>

                        <div className="flex items-center justify-between">
                            <span className="text-slate-600 dark:text-slate-300">
                                {t('store.success.status')}
                            </span>
                            <span className="rounded-full bg-amber-100 px-3 py-1 text-sm font-medium text-amber-800 dark:bg-amber-900 dark:text-amber-200">
                                {t('store.success.statusPending')}
                            </span>
                        </div>
                    </div>

                    {/* Order Items */}
                    <div className="mt-6 border-t border-slate-200 pt-6 dark:border-slate-700">
                        <h3 className="mb-3 text-sm font-semibold text-slate-900 dark:text-white">
                            {t('store.success.items')}
                        </h3>
                        <div className="space-y-2">
                            {transaction.details.map((detail) => (
                                <div key={detail.id} className="flex justify-between text-sm">
                                    <span className="text-slate-600 dark:text-slate-300">
                                        {detail.product?.title} x{detail.qty}
                                    </span>
                                    <span className="text-slate-900 dark:text-white">
                                        {formatPrice(detail.total)}
                                    </span>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>

                {/* WhatsApp Payment Proof */}
                <div className="mb-6 rounded-xl border border-emerald-200 bg-emerald-50 p-6 dark:border-emerald-800 dark:bg-emerald-900/20">
                    <h2 className="mb-2 text-lg font-semibold text-emerald-900 dark:text-emerald-100">
                        {t('store.success.paymentProofTitle')}
                    </h2>
                    <p className="mb-4 text-emerald-700 dark:text-emerald-300">
                        {t('store.success.paymentProofDesc')}
                    </p>

                    {waLink ? (
                        <a
                            href={waLink}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="flex w-full items-center justify-center gap-2 rounded-lg bg-emerald-600 px-6 py-3 text-white transition-colors hover:bg-emerald-700"
                        >
                            <IconBrandWhatsapp className="h-5 w-5" />
                            {t('store.success.sendViaWhatsApp')}
                        </a>
                    ) : (
                        <p className="text-sm text-emerald-600 dark:text-emerald-400">
                            {t('store.success.noWhatsApp')}
                        </p>
                    )}

                    {waNumber && (
                        <p className="mt-3 text-center text-sm text-emerald-600 dark:text-emerald-400">
                            {t('store.success.waNumber')}: {waNumber}
                        </p>
                    )}
                </div>

                {/* Actions */}
                <div className="flex flex-col gap-3 sm:flex-row">
                    <Link
                        href={route('store.orders')}
                        className="flex flex-1 items-center justify-center gap-2 rounded-lg border border-slate-200 px-6 py-3 text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                    >
                        {t('store.success.viewOrders')}
                    </Link>
                    <Link
                        href={route('store.index')}
                        className="flex flex-1 items-center justify-center gap-2 rounded-lg bg-primary-600 px-6 py-3 text-white hover:bg-primary-700"
                    >
                        {t('store.success.continueShopping')}
                        <IconArrowRight className="h-5 w-5" />
                    </Link>
                </div>
            </div>
        </PublicLayout>
    );
}
