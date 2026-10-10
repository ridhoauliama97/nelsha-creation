import { useTranslation } from 'react-i18next';
import DashboardLayout from '@/Layouts/DashboardLayout';
import { Head, Link } from '@inertiajs/react';
import {
    IconClock,
    IconCircleCheck,
    IconPackage,
    IconTruck,
    IconX,
    IconCreditCard,
    IconBell,
    IconUser,
    IconShoppingCart,
} from '@tabler/icons-react';

export default function CustomerHome({ summary, recentOrders, bankAccounts, customer }) {
    const { t } = useTranslation();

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

    const cards = [
        { label: t('customerDashboard.cards.total'), value: summary.total, icon: IconShoppingCart },
        { label: t('customerDashboard.cards.pending'), value: summary.pending, icon: IconClock },
        {
            label: t('customerDashboard.cards.processing'),
            value: summary.processing,
            icon: IconPackage,
        },
        { label: t('customerDashboard.cards.shipped'), value: summary.shipped, icon: IconTruck },
        {
            label: t('customerDashboard.cards.completed'),
            value: summary.completed,
            icon: IconCircleCheck,
        },
        { label: t('customerDashboard.cards.cancelled'), value: summary.cancelled, icon: IconX },
    ];

    const profileItems = [
        {
            label: t('sidebar.items.customerOrders'),
            href: route('customer-orders.index'),
            icon: IconShoppingCart,
        },
        {
            label: t('sidebar.items.customerBank'),
            href: route('customer.bank-accounts'),
            icon: IconCreditCard,
        },
        { label: t('sidebar.items.customerProfile'), href: route('profile.edit'), icon: IconUser },
        {
            label: t('sidebar.items.customerNotifications'),
            href: route('customer.notifications'),
            icon: IconBell,
        },
    ];

    return (
        <>
            <Head title={t('customerDashboard.title')} />
            <div className="space-y-6">
                <div>
                    <h1 className="flex items-center gap-2 text-2xl font-bold text-slate-900 dark:text-white">
                        <IconShoppingCart size={26} className="text-primary-500" />
                        {t('customerDashboard.title')}
                    </h1>
                    <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                        {t('customerDashboard.subtitle', { name: customer?.name ?? '' })}
                    </p>
                </div>

                {/* Summary cards */}
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-6">
                    {cards.map(({ label, value, icon: Icon }) => (
                        <div
                            key={label}
                            className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900"
                        >
                            <span className="flex items-center gap-2 text-xs font-medium text-slate-500 dark:text-slate-400">
                                <Icon size={15} />
                                {label}
                            </span>
                            <span className="mt-1 block text-xl font-bold text-slate-900 dark:text-white">
                                {value}
                            </span>
                        </div>
                    ))}
                </div>

                {/* Total spent badge */}
                <div className="flex items-center justify-between rounded-2xl border border-success-200 bg-success-50 p-4 dark:border-success-800 dark:bg-success-900/20">
                    <span className="text-sm font-medium text-success-700 dark:text-success-300">
                        {t('customerDashboard.totalSpent')}
                    </span>
                    <span className="text-sm font-bold text-success-700 dark:text-success-300">
                        {formatCurrency(summary.total_spent)}
                    </span>
                </div>

                <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
                    {/* Recent orders */}
                    <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900 lg:col-span-2">
                        <h3 className="mb-4 text-sm font-semibold text-slate-700 dark:text-slate-300">
                            {t('customerDashboard.recentOrders')}
                        </h3>
                        {recentOrders.length > 0 ? (
                            <ul className="divide-y divide-slate-100 dark:divide-slate-800">
                                {recentOrders.map((order) => (
                                    <li
                                        key={order.invoice}
                                        className="flex items-center justify-between gap-3 py-3"
                                    >
                                        <div>
                                            <Link
                                                href={route('customer-orders.show', order.invoice)}
                                                className="font-mono text-sm font-semibold text-primary-600 hover:underline dark:text-primary-400"
                                            >
                                                {order.invoice}
                                            </Link>
                                            <p className="text-xs text-slate-400">
                                                {order.date} · {order.items}{' '}
                                                {t('customerDashboard.itemsSuffix')}
                                            </p>
                                        </div>
                                        <div className="flex items-center gap-3">
                                            <span className="text-sm font-semibold text-slate-900 dark:text-white">
                                                {formatCurrency(order.total)}
                                            </span>
                                            <span
                                                className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${statusBadge(order.status)}`}
                                            >
                                                {t(`storeOrders.statuses.${order.status}`)}
                                            </span>
                                        </div>
                                    </li>
                                ))}
                            </ul>
                        ) : (
                            <div className="py-8 text-center text-sm text-slate-400">
                                <IconPackage className="mx-auto mb-2 h-10 w-10" />
                                {t('customerDashboard.emptyOrders')}
                            </div>
                        )}
                    </div>

                    {/* Quick links + bank summary */}
                    <div className="space-y-4">
                        <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
                            <h3 className="mb-3 text-sm font-semibold text-slate-700 dark:text-slate-300">
                                {t('customerDashboard.quickLinks')}
                            </h3>
                            <ul className="space-y-2 text-sm">
                                {profileItems.map(({ label, href, icon: Icon }) => (
                                    <li key={label}>
                                        <Link
                                            href={href}
                                            className="flex items-center gap-2 rounded-lg px-2 py-2 text-slate-700 transition-colors hover:bg-slate-50 dark:text-slate-300 dark:hover:bg-slate-800"
                                        >
                                            <Icon size={16} />
                                            {label}
                                        </Link>
                                    </li>
                                ))}
                            </ul>
                        </div>

                        <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
                            <h3 className="mb-3 text-sm font-semibold text-slate-700 dark:text-slate-300">
                                {t('customerDashboard.bankAccounts')}
                            </h3>
                            {bankAccounts.length > 0 ? (
                                <ul className="space-y-2 text-sm text-slate-700 dark:text-slate-300">
                                    {bankAccounts.map((acc) => (
                                        <li
                                            key={acc.id}
                                            className="rounded-lg border border-slate-100 p-2 dark:border-slate-800"
                                        >
                                            <p className="font-medium">{acc.bank_name}</p>
                                            <p className="text-xs text-slate-400">
                                                {acc.account_number} — {acc.account_name}
                                            </p>
                                        </li>
                                    ))}
                                </ul>
                            ) : (
                                <p className="text-sm text-slate-400">
                                    {t('customerDashboard.noBankAccounts')}
                                </p>
                            )}
                        </div>
                    </div>
                </div>
            </div>
        </>
    );
}

CustomerHome.layout = (page) => <DashboardLayout children={page} />;
