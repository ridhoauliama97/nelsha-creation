import { useTranslation } from 'react-i18next';
import DashboardLayout from '@/Layouts/DashboardLayout';
import { Head, Link, router, usePage } from '@inertiajs/react';
import Pagination from '@/Components/Dashboard/Pagination';
import { IconPackage, IconChevronRight, IconShoppingCart } from '@tabler/icons-react';

export default function CustomerOrders() {
    const { t } = useTranslation();
    const { orders } = usePage().props;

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
            <Head title={t('customerDashboard.orders.title')} />
            <div className="space-y-6">
                <div>
                    <h1 className="flex items-center gap-2 text-2xl font-bold text-slate-900 dark:text-white">
                        <IconShoppingCart size={26} className="text-primary-500" />
                        {t('customerDashboard.orders.title')}
                    </h1>
                    <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                        {t('customerDashboard.orders.subtitle')}
                    </p>
                </div>

                {orders.data.length > 0 ? (
                    <div className="space-y-3">
                        {orders.data.map((order) => (
                            <Link
                                key={order.id}
                                href={route('customer-orders.show', order.invoice)}
                                className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 transition-colors hover:border-primary-300 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-primary-700 sm:flex-row sm:items-center"
                            >
                                <div className="flex-1">
                                    <p className="font-mono font-semibold text-primary-600 dark:text-primary-400">
                                        {order.invoice}
                                    </p>
                                    <p className="text-xs text-slate-400">
                                        {order.created_at} · {order.details?.length ?? 0}{' '}
                                        {t('customerDashboard.itemsSuffix')}
                                    </p>
                                    <p className="mt-1 truncate text-xs text-slate-500 dark:text-slate-400">
                                        {order.details
                                            ?.map((d) => d.product?.title)
                                            .filter(Boolean)
                                            .join(', ') || '—'}
                                    </p>
                                </div>
                                <div className="flex items-center gap-3">
                                    <span className="font-semibold text-slate-900 dark:text-white">
                                        {formatCurrency(order.grand_total)}
                                    </span>
                                    <span
                                        className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${statusBadge(order.status)}`}
                                    >
                                        {t(`storeOrders.statuses.${order.status}`)}
                                    </span>
                                    <IconChevronRight className="h-5 w-5 text-slate-400" />
                                </div>
                            </Link>
                        ))}
                    </div>
                ) : (
                    <div className="rounded-2xl border border-slate-200 bg-white py-16 text-center dark:border-slate-800 dark:bg-slate-900">
                        <IconPackage className="mx-auto mb-3 h-14 w-14 text-slate-300 dark:text-slate-600" />
                        <p className="mb-4 text-slate-500 dark:text-slate-400">
                            {t('customerDashboard.orders.empty')}
                        </p>
                        <Link
                            href={route('store.index')}
                            className="inline-flex items-center gap-2 rounded-lg bg-primary-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-primary-700"
                        >
                            {t('customerDashboard.orders.startShopping')}
                        </Link>
                    </div>
                )}

                {orders.links && (
                    <div className="flex justify-center">
                        <Pagination links={orders.links} />
                    </div>
                )}
            </div>
        </>
    );
}

CustomerOrders.layout = (page) => <DashboardLayout children={page} />;
