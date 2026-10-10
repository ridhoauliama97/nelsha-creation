import { useTranslation } from 'react-i18next';
import { Head, Link, usePage } from '@inertiajs/react';
import PublicLayout from '@/Layouts/PublicLayout';
import ReviewForm from '@/Components/Store/ReviewForm';
import { IconPackage, IconChevronLeft, IconBuildingBank } from '@tabler/icons-react';

export default function StoreOrderDetail() {
    const { t } = useTranslation();
    const { transaction, canReview, reviewableProducts } = usePage().props;

    const formatPrice = (price) => {
        return new Intl.NumberFormat('id-ID', {
            style: 'currency',
            currency: 'IDR',
            minimumFractionDigits: 0,
        }).format(price);
    };

    const formatDate = (date) => {
        return new Date(date).toLocaleDateString('id-ID', {
            year: 'numeric',
            month: 'long',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit',
        });
    };

    const getStatusColor = (status) => {
        switch (status) {
            case 'pending':
                return 'bg-amber-100 text-amber-800 dark:bg-amber-900 dark:text-amber-200';
            case 'processing':
                return 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200';
            case 'shipped':
                return 'bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-200';
            case 'completed':
                return 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900 dark:text-emerald-200';
            case 'cancelled':
                return 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200';
            default:
                return 'bg-slate-100 text-slate-800 dark:bg-slate-900 dark:text-slate-200';
        }
    };

    const getStatusLabel = (status) => {
        const labels = {
            pending: t('store.orders.status.pending'),
            processing: t('store.orders.status.processing'),
            shipped: t('store.orders.status.shipped'),
            completed: t('store.orders.status.completed'),
            cancelled: t('store.orders.status.cancelled'),
        };
        return labels[status] || status;
    };

    return (
        <PublicLayout active="/toko">
            <Head title={t('store.orderDetail.title', { invoice: transaction.invoice })} />

            <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
                {/* Breadcrumb */}
                <nav className="mb-6 flex items-center gap-2 text-sm text-slate-500 dark:text-slate-400">
                    <Link
                        href={route('store.orders')}
                        className="hover:text-primary-600 dark:hover:text-primary-400"
                    >
                        {t('store.breadcrumb.myOrders')}
                    </Link>
                    <span>/</span>
                    <span className="text-slate-900 dark:text-white">{transaction.invoice}</span>
                </nav>

                <div className="mb-6 flex items-center gap-3">
                    <Link
                        href={route('store.orders')}
                        className="rounded-lg p-2 hover:bg-slate-100 dark:hover:bg-slate-800"
                    >
                        <IconChevronLeft className="h-5 w-5 text-slate-500" />
                    </Link>
                    <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
                        {t('store.orderDetail.title', { invoice: transaction.invoice })}
                    </h1>
                </div>

                <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
                    {/* Order Items */}
                    <div className="space-y-6 lg:col-span-2">
                        <div className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-700 dark:bg-slate-800">
                            <h2 className="mb-4 text-lg font-semibold text-slate-900 dark:text-white">
                                {t('store.orderDetail.items')}
                            </h2>

                            <div className="space-y-4">
                                {transaction.details.map((detail) => (
                                    <div key={detail.id} className="flex items-center gap-4">
                                        <div className="h-16 w-16 flex-shrink-0 overflow-hidden rounded-lg bg-slate-100 dark:bg-slate-900">
                                            {detail.product?.image ? (
                                                <img
                                                    src={detail.product.image}
                                                    alt={detail.product.title}
                                                    className="h-full w-full object-cover"
                                                />
                                            ) : (
                                                <div className="flex h-full w-full items-center justify-center text-slate-400">
                                                    <IconPackage className="h-8 w-8" />
                                                </div>
                                            )}
                                        </div>
                                        <div className="flex-1">
                                            <p className="font-medium text-slate-900 dark:text-white">
                                                {detail.product?.title}
                                            </p>
                                            <p className="text-sm text-slate-500 dark:text-slate-400">
                                                {detail.qty} x {formatPrice(detail.price)}
                                            </p>
                                        </div>
                                        <p className="font-semibold text-slate-900 dark:text-white">
                                            {formatPrice(detail.total)}
                                        </p>
                                    </div>
                                ))}
                            </div>

                            <div className="mt-6 border-t border-slate-200 pt-6 dark:border-slate-700">
                                <div className="flex justify-between text-lg font-bold text-slate-900 dark:text-white">
                                    <span>{t('store.orderDetail.total')}</span>
                                    <span>{formatPrice(transaction.grand_total)}</span>
                                </div>
                            </div>
                        </div>

                        {/* Review Section */}
                        {canReview && reviewableProducts.length > 0 && (
                            <div className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-700 dark:bg-slate-800">
                                <h2 className="mb-4 text-lg font-semibold text-slate-900 dark:text-white">
                                    {t('store.orderDetail.writeReview')}
                                </h2>
                                <p className="mb-4 text-sm text-slate-500 dark:text-slate-400">
                                    {t('store.orderDetail.reviewDesc')}
                                </p>
                                {reviewableProducts.map((product) => (
                                    <div key={product.product_id} className="mb-6 last:mb-0">
                                        <p className="mb-2 font-medium text-slate-900 dark:text-white">
                                            {product.title}
                                        </p>
                                        <ReviewForm productId={product.product_id} />
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>

                    {/* Order Info Sidebar */}
                    <div className="lg:col-span-1">
                        <div className="sticky top-24 rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-700 dark:bg-slate-800">
                            <h2 className="mb-4 text-lg font-semibold text-slate-900 dark:text-white">
                                {t('store.orderDetail.info')}
                            </h2>

                            <div className="space-y-4">
                                <div>
                                    <p className="text-sm text-slate-500 dark:text-slate-400">
                                        {t('store.orderDetail.status')}
                                    </p>
                                    <span
                                        className={`mt-1 inline-block rounded-full px-3 py-1 text-sm font-medium ${getStatusColor(transaction.status)}`}
                                    >
                                        {getStatusLabel(transaction.status)}
                                    </span>
                                </div>

                                <div>
                                    <p className="text-sm text-slate-500 dark:text-slate-400">
                                        {t('store.orderDetail.orderDate')}
                                    </p>
                                    <p className="text-slate-900 dark:text-white">
                                        {formatDate(transaction.created_at)}
                                    </p>
                                </div>

                                <div>
                                    <p className="text-sm text-slate-500 dark:text-slate-400">
                                        {t('store.orderDetail.paymentMethod')}
                                    </p>
                                    <div className="mt-1 flex items-center gap-2">
                                        <IconBuildingBank className="h-5 w-5 text-slate-400" />
                                        <p className="text-slate-900 dark:text-white">
                                            {transaction.bank_account?.bank_name}
                                        </p>
                                    </div>
                                    <p className="text-sm text-slate-500 dark:text-slate-400">
                                        {transaction.bank_account?.account_number} -{' '}
                                        {transaction.bank_account?.account_name}
                                    </p>
                                </div>

                                {transaction.note && (
                                    <div>
                                        <p className="text-sm text-slate-500 dark:text-slate-400">
                                            {t('store.orderDetail.note')}
                                        </p>
                                        <p className="text-slate-900 dark:text-white">
                                            {transaction.note}
                                        </p>
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </PublicLayout>
    );
}
