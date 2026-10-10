import { useTranslation } from 'react-i18next';
import { Head, Link, router, usePage } from '@inertiajs/react';
import PublicLayout from '@/Layouts/PublicLayout';
import { IconPackage, IconChevronRight } from '@tabler/icons-react';

export default function StoreOrderHistory() {
    const { t } = useTranslation();
    const { orders } = usePage().props;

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
            <Head title={t('store.orders.title')} />

            <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
                <h1 className="mb-8 text-3xl font-bold text-slate-900 dark:text-white">
                    {t('store.orders.title')}
                </h1>

                {orders.data.length > 0 ? (
                    <div className="space-y-4">
                        {orders.data.map((order) => (
                            <Link
                                key={order.id}
                                href={route('store.order.show', order.invoice)}
                                className="block rounded-xl border border-slate-200 bg-white p-4 transition-shadow hover:shadow-md dark:border-slate-700 dark:bg-slate-800"
                            >
                                <div className="mb-3 flex items-center justify-between">
                                    <div className="flex items-center gap-3">
                                        <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary-100 dark:bg-primary-900">
                                            <IconPackage className="h-5 w-5 text-primary-600 dark:text-primary-400" />
                                        </div>
                                        <div>
                                            <p className="font-mono font-semibold text-slate-900 dark:text-white">
                                                {order.invoice}
                                            </p>
                                            <p className="text-sm text-slate-500 dark:text-slate-400">
                                                {formatDate(order.created_at)}
                                            </p>
                                        </div>
                                    </div>
                                    <div className="flex items-center gap-3">
                                        <span
                                            className={`rounded-full px-3 py-1 text-sm font-medium ${getStatusColor(order.status)}`}
                                        >
                                            {getStatusLabel(order.status)}
                                        </span>
                                        <IconChevronRight className="h-5 w-5 text-slate-400" />
                                    </div>
                                </div>

                                <div className="flex items-center justify-between">
                                    <p className="text-sm text-slate-600 dark:text-slate-300">
                                        {order.details.length} {t('store.orders.items')}
                                    </p>
                                    <p className="font-bold text-primary-600 dark:text-primary-400">
                                        {formatPrice(order.grand_total)}
                                    </p>
                                </div>
                            </Link>
                        ))}
                    </div>
                ) : (
                    <div className="py-16 text-center">
                        <IconPackage className="mx-auto mb-4 h-16 w-16 text-slate-300 dark:text-slate-600" />
                        <p className="mb-4 text-lg text-slate-500 dark:text-slate-400">
                            {t('store.orders.empty')}
                        </p>
                        <Link
                            href={route('store.index')}
                            className="inline-flex items-center gap-2 rounded-lg bg-primary-600 px-6 py-3 text-white hover:bg-primary-700"
                        >
                            {t('store.orders.startShopping')}
                        </Link>
                    </div>
                )}

                {/* Pagination */}
                {orders.links && (
                    <div className="mt-8 flex justify-center">
                        <nav className="flex items-center gap-2">
                            {orders.links.map((link, idx) => (
                                <button
                                    key={idx}
                                    onClick={() => link.url && router.get(link.url)}
                                    disabled={!link.url}
                                    className={`rounded-lg px-3 py-2 text-sm ${
                                        link.active
                                            ? 'bg-primary-600 text-white'
                                            : 'bg-white text-slate-700 hover:bg-slate-50 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
                                    } ${!link.url ? 'cursor-not-allowed opacity-50' : ''}`}
                                    dangerouslySetInnerHTML={{ __html: link.label }}
                                />
                            ))}
                        </nav>
                    </div>
                )}
            </div>
        </PublicLayout>
    );
}
