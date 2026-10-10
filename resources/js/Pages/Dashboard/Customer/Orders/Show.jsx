import { useTranslation } from 'react-i18next';
import DashboardLayout from '@/Layouts/DashboardLayout';
import { Head, usePage } from '@inertiajs/react';
import ReviewForm from '@/Components/Store/ReviewForm';
import { IconPackage, IconBuildingBank } from '@tabler/icons-react';

export default function CustomerOrderShow() {
    const { t } = useTranslation();
    const { transaction, canReview, reviewableProducts } = usePage().props;

    const formatCurrency = (value) =>
        new Intl.NumberFormat('id-ID', {
            style: 'currency',
            currency: 'IDR',
            minimumFractionDigits: 0,
        }).format(value);

    const statusBadge = (status) => {
        const tones = {
            pending: 'bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300',
            processing: 'bg-accent-100 text-accent-700 dark:bg-accent-900/40 dark:text-accent-300',
            shipped: 'bg-primary-100 text-primary-700 dark:bg-primary-900/40 dark:text-primary-300',
            completed:
                'bg-success-100 text-success-700 dark:bg-success-900/40 dark:text-success-300',
            cancelled: 'bg-danger-100 text-danger-700 dark:bg-danger-900/40 dark:text-danger-300',
        };
        return tones[status] ?? 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300';
    };

    return (
        <>
            <Head
                title={t('customerDashboard.orderDetail.title', { invoice: transaction.invoice })}
            />
            <div className="space-y-6">
                <div>
                    <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
                        {t('customerDashboard.orderDetail.title', { invoice: transaction.invoice })}
                    </h1>
                    <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                        {t('customerDashboard.orderDetail.subtitle')}
                    </p>
                </div>

                <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
                    {/* Items */}
                    <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900 lg:col-span-2">
                        <h3 className="mb-4 text-sm font-semibold text-slate-700 dark:text-slate-300">
                            {t('customerDashboard.orderDetail.items')}
                        </h3>
                        <ul className="divide-y divide-slate-100 dark:divide-slate-800">
                            {transaction.details?.map((detail) => (
                                <li key={detail.id} className="flex items-center gap-3 py-3">
                                    <div className="h-12 w-12 shrink-0 overflow-hidden rounded-lg bg-slate-100 dark:bg-slate-800">
                                        {detail.product?.image ? (
                                            <img
                                                src={detail.product.image}
                                                alt={detail.product.title}
                                                className="h-full w-full object-cover"
                                            />
                                        ) : (
                                            <div className="flex h-full w-full items-center justify-center text-slate-400">
                                                <IconPackage className="h-6 w-6" />
                                            </div>
                                        )}
                                    </div>
                                    <div className="min-w-0 flex-1">
                                        <p className="truncate text-sm font-medium text-slate-800 dark:text-slate-200">
                                            {detail.product?.title}
                                        </p>
                                        <p className="text-xs text-slate-400">
                                            {detail.qty} × {formatCurrency(detail.price)}
                                        </p>
                                    </div>
                                    <span className="text-sm font-semibold text-slate-900 dark:text-white">
                                        {formatCurrency(detail.qty * detail.price)}
                                    </span>
                                </li>
                            ))}
                            <li className="flex justify-between pt-3 font-bold">
                                <span>{t('customerDashboard.orderDetail.total')}</span>
                                <span className="text-primary-600 dark:text-primary-400">
                                    {formatCurrency(transaction.grand_total)}
                                </span>
                            </li>
                        </ul>

                        {/* Review forms — admin confirmed orders only */}
                        {canReview && reviewableProducts.length > 0 && (
                            <div className="mt-6 border-t border-slate-100 pt-5 dark:border-slate-800">
                                <h4 className="mb-1 font-semibold text-slate-900 dark:text-white">
                                    {t('customerDashboard.orderDetail.reviewTitle')}
                                </h4>
                                <p className="mb-4 text-xs text-slate-500 dark:text-slate-400">
                                    {t('customerDashboard.orderDetail.reviewHint')}
                                </p>
                                {reviewableProducts.map((product) => (
                                    <div key={product.product_id} className="mb-5 last:mb-0">
                                        <p className="mb-2 text-sm font-medium text-slate-800 dark:text-slate-200">
                                            {product.title}
                                        </p>
                                        <ReviewForm productId={product.product_id} />
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>

                    {/* Info sidebar */}
                    <div className="space-y-4">
                        <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
                            <h3 className="mb-3 text-sm font-semibold text-slate-700 dark:text-slate-300">
                                {t('customerDashboard.orderDetail.info')}
                            </h3>
                            <dl className="space-y-3 text-sm">
                                <div>
                                    <dt className="text-xs text-slate-400">
                                        {t('storeOrders.table.status')}
                                    </dt>
                                    <dd>
                                        <span
                                            className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${statusBadge(transaction.status)}`}
                                        >
                                            {t(`storeOrders.statuses.${transaction.status}`)}
                                        </span>
                                    </dd>
                                </div>
                                <div>
                                    <dt className="text-xs text-slate-400">
                                        {t('storeOrders.table.payment')}
                                    </dt>
                                    <dd className="text-slate-700 dark:text-slate-300">
                                        {transaction.payment_status === 'paid'
                                            ? t('storeOrders.payment.paid')
                                            : t('storeOrders.payment.unpaid')}
                                    </dd>
                                </div>
                                <div>
                                    <dt className="text-xs text-slate-400">
                                        {t('customerDashboard.orderDetail.bank')}
                                    </dt>
                                    <dd className="flex items-center gap-2 text-slate-700 dark:text-slate-300">
                                        <IconBuildingBank size={16} />
                                        {transaction.bank_account
                                            ? `${transaction.bank_account.bank_name} — ${transaction.bank_account.account_number}`
                                            : '—'}
                                    </dd>
                                </div>
                                {transaction.note && (
                                    <div>
                                        <dt className="text-xs text-slate-400">
                                            {t('storeOrders.table.note')}
                                        </dt>
                                        <dd className="text-slate-700 dark:text-slate-300">
                                            {transaction.note}
                                        </dd>
                                    </div>
                                )}
                            </dl>
                        </div>

                        {transaction.status === 'pending' && (
                            <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-700 dark:border-amber-800 dark:bg-amber-900/20 dark:text-amber-300">
                                {t('customerDashboard.orderDetail.pendingHint')}
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </>
    );
}

CustomerOrderShow.layout = (page) => <DashboardLayout children={page} />;
