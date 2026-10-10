import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import DashboardLayout from '@/Layouts/DashboardLayout';
import { Head, router } from '@inertiajs/react';
import Button from '@/Components/Dashboard/Button';
import Modal from '@/Components/Dashboard/Modal';
import Table from '@/Components/Dashboard/Table';
import Pagination from '@/Components/Dashboard/Pagination';
import {
    IconBuildingStore,
    IconCircleCheck,
    IconClock,
    IconPackage,
    IconTruck,
    IconX,
    IconCashBanknote,
    IconDotsVertical,
    IconFileSearch,
} from '@tabler/icons-react';

const STATUS_META = [
    { key: '', icon: IconBuildingStore },
    { key: 'pending', icon: IconClock },
    { key: 'processing', icon: IconPackage },
    { key: 'shipped', icon: IconTruck },
    { key: 'completed', icon: IconCircleCheck },
    { key: 'cancelled', icon: IconX },
    { key: 'unpaid', icon: IconCashBanknote },
];

const TRANSITIONS = {
    pending: ['processing', 'cancelled'],
    processing: ['shipped', 'cancelled'],
    shipped: ['completed'],
    completed: [],
    cancelled: [],
};

export default function StoreOrders({ orders, summary, filters }) {
    const { t } = useTranslation();
    const [detailSearch, setDetailSearch] = useState(filters.search);
    const [detailOrder, setDetailOrder] = useState(null);
    const [cancelling, setCancelling] = useState(null);

    const handleSearch = (e) => {
        e.preventDefault();
        router.get(route('store-orders.index'), {
            search: detailSearch,
            status: filters.status,
        });
    };

    const statusLabel = (status) => t(`storeOrders.statuses.${status}`);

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

    const filterAction = (statusKey) => {
        router.get(route('store-orders.index'), {
            search: filters.search,
            status: statusKey === '' ? '' : filters.status === statusKey ? '' : statusKey,
        });
    };

    const transition = (transaction, next) => {
        router.patch(
            route('store-orders.updateStatus', transaction.id),
            { status: next },
            { preserveScroll: true }
        );
    };

    const formatCurrency = (value) =>
        new Intl.NumberFormat('id-ID', {
            style: 'currency',
            currency: 'IDR',
            minimumFractionDigits: 0,
        }).format(value);

    return (
        <>
            <Head title={t('storeOrders.title')} />
            <div className="space-y-6">
                <div>
                    <h1 className="flex items-center gap-2 text-2xl font-bold text-slate-900 dark:text-white">
                        <IconBuildingStore size={26} className="text-primary-500" />
                        {t('storeOrders.title')}
                    </h1>
                    <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                        {t('storeOrders.subtitle')}
                    </p>
                </div>

                {/* Summary cards */}
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-7">
                    {STATUS_META.map((meta) => {
                        const Icon = meta.icon;
                        const value = meta.key === '' ? summary.total : summary[meta.key];
                        const active = filters.status === meta.key;
                        return (
                            <button
                                key={meta.key}
                                type="button"
                                onClick={() => filterAction(meta.key)}
                                className={`flex flex-col items-start gap-1 rounded-2xl border p-4 text-left transition-colors ${
                                    active
                                        ? 'border-primary-400 bg-primary-50 dark:border-primary-700 dark:bg-primary-900/20'
                                        : 'border-slate-200 bg-white hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-slate-700'
                                }`}
                            >
                                <span className="flex items-center gap-2 text-xs font-medium text-slate-500 dark:text-slate-400">
                                    <Icon size={15} />
                                    {t(`storeOrders.tabs.${meta.key || 'all'}`)}
                                </span>
                                <span className="text-xl font-bold text-slate-900 dark:text-white">
                                    {value}
                                </span>
                            </button>
                        );
                    })}
                </div>

                {summary.unpaid_amount > 0 && (
                    <div className="flex items-center justify-between rounded-2xl border border-warning-200 bg-warning-50 p-4 dark:border-warning-800 dark:bg-warning-900/20">
                        <span className="text-sm font-medium text-warning-700 dark:text-warning-300">
                            {t('storeOrders.unpaidBanner.title')}
                        </span>
                        <span className="text-sm font-bold text-warning-700 dark:text-warning-300">
                            {formatCurrency(summary.unpaid_amount)}
                        </span>
                    </div>
                )}

                <Table.Card title={t('storeOrders.orderList')}>
                    <div className="mb-4 px-4">
                        <form onSubmit={handleSearch} className="w-full sm:w-80">
                            <div className="relative">
                                <input
                                    type="search"
                                    value={detailSearch}
                                    onChange={(e) => setDetailSearch(e.target.value)}
                                    className="block h-11 w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-2 pr-11 text-sm text-slate-800 placeholder-slate-400 transition-all duration-200 focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:placeholder-slate-500"
                                    placeholder={t('storeOrders.searchPlaceholder')}
                                />
                                <button
                                    type="submit"
                                    className="absolute inset-y-0 right-0 flex items-center pr-4 text-slate-400 hover:text-primary-500"
                                    aria-label={t('common.buttons.search')}
                                >
                                    <IconFileSearch size={18} strokeWidth={1.5} />
                                </button>
                            </div>
                        </form>
                    </div>
                    <Table className="w-full">
                        <Table.Thead>
                            <tr>
                                <Table.Th>{t('storeOrders.table.invoice')}</Table.Th>
                                <Table.Th>{t('storeOrders.table.customer')}</Table.Th>
                                <Table.Th>{t('storeOrders.table.items')}</Table.Th>
                                <Table.Th>{t('storeOrders.table.total')}</Table.Th>
                                <Table.Th>{t('storeOrders.table.payment')}</Table.Th>
                                <Table.Th>{t('storeOrders.table.status')}</Table.Th>
                                <Table.Th />
                            </tr>
                        </Table.Thead>
                        <Table.Tbody>
                            {orders.data.length > 0 ? (
                                orders.data.map((order) => (
                                    <tr
                                        key={order.id}
                                        className="transition-colors hover:bg-slate-50 dark:hover:bg-slate-800/50"
                                    >
                                        <Table.Td>
                                            <button
                                                type="button"
                                                onClick={() => setDetailOrder(order)}
                                                className="font-mono font-semibold text-primary-600 hover:underline dark:text-primary-400"
                                            >
                                                {order.invoice}
                                            </button>
                                            <p className="text-xs text-slate-400">
                                                {order.created_at}
                                            </p>
                                        </Table.Td>
                                        <Table.Td className="text-sm">
                                            {order.customer?.name ?? '—'}
                                            <p className="text-xs text-slate-400">
                                                {order.customer?.no_telp}
                                            </p>
                                        </Table.Td>
                                        <Table.Td className="text-sm">
                                            {order.details?.length ?? 0}
                                        </Table.Td>
                                        <Table.Td className="font-semibold">
                                            {formatCurrency(order.grand_total)}
                                        </Table.Td>
                                        <Table.Td>
                                            <span
                                                className={`rounded px-2 py-0.5 text-xs font-medium ${
                                                    order.payment_status === 'paid'
                                                        ? 'bg-success-100 text-success-700 dark:bg-success-900/40 dark:text-success-300'
                                                        : 'bg-warning-100 text-warning-700 dark:bg-warning-900/40 dark:text-warning-300'
                                                }`}
                                            >
                                                {order.payment_status === 'paid'
                                                    ? t('storeOrders.payment.paid')
                                                    : t('storeOrders.payment.unpaid')}
                                            </span>
                                        </Table.Td>
                                        <Table.Td>
                                            <span
                                                className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${statusBadge(order.status)}`}
                                            >
                                                {statusLabel(order.status)}
                                            </span>
                                        </Table.Td>
                                        <Table.Td>
                                            <div className="flex items-center justify-end gap-2">
                                                {order.payment_status !== 'paid' &&
                                                    order.status !== 'cancelled' && (
                                                        <Button
                                                            type="button"
                                                            size="sm"
                                                            icon={<IconCashBanknote size={15} />}
                                                            className="border border-success-200 bg-success-100 text-success-700 hover:bg-success-200 dark:border-success-800 dark:bg-success-900/40 dark:text-success-300"
                                                            onClick={() =>
                                                                router.patch(
                                                                    route(
                                                                        'transactions.confirm-payment',
                                                                        order.id
                                                                    ),
                                                                    {},
                                                                    { preserveScroll: true }
                                                                )
                                                            }
                                                        >
                                                            {t(
                                                                'storeOrders.actions.confirmPayment'
                                                            )}
                                                        </Button>
                                                    )}
                                                {(TRANSITIONS[order.status] ?? []).map((next) => {
                                                    if (next === 'cancelled') {
                                                        return (
                                                            <Button
                                                                key={next}
                                                                type="button"
                                                                icon={<IconX size={15} />}
                                                                className="border border-danger-200 bg-danger-100 text-danger-700 hover:bg-danger-200 dark:border-danger-800 dark:bg-danger-900/40 dark:text-danger-300"
                                                                onClick={() => setCancelling(order)}
                                                            >
                                                                {t('storeOrders.actions.cancel')}
                                                            </Button>
                                                        );
                                                    }
                                                    return (
                                                        <Button
                                                            key={next}
                                                            type="button"
                                                            icon={
                                                                next === 'shipped' ? (
                                                                    <IconTruck size={15} />
                                                                ) : next === 'completed' ? (
                                                                    <IconCircleCheck size={15} />
                                                                ) : (
                                                                    <IconPackage size={15} />
                                                                )
                                                            }
                                                            className="border border-slate-200 bg-slate-100 text-slate-600 hover:bg-slate-200 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
                                                            onClick={() => transition(order, next)}
                                                        >
                                                            {t(`storeOrders.actions.${next}`)}
                                                        </Button>
                                                    );
                                                })}
                                                <button
                                                    type="button"
                                                    onClick={() => setDetailOrder(order)}
                                                    className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
                                                    aria-label={t('storeOrders.table.detail')}
                                                >
                                                    <IconDotsVertical size={16} />
                                                </button>
                                            </div>
                                        </Table.Td>
                                    </tr>
                                ))
                            ) : (
                                <tr>
                                    <Table.Td className="py-12 text-center text-slate-400">
                                        <IconBuildingStore className="mx-auto mb-3 h-12 w-12" />
                                        <p>{t('storeOrders.empty')}</p>
                                    </Table.Td>
                                </tr>
                            )}
                        </Table.Tbody>
                    </Table>
                    <div className="mt-4 px-4">
                        <Pagination links={orders.links} />
                    </div>
                </Table.Card>

                {/* Detail modal */}
                <Modal
                    show={detailOrder}
                    onClose={() => setDetailOrder(null)}
                    maxWidth="lg"
                    title={detailOrder?.invoice}
                >
                    {detailOrder && (
                        <div className="space-y-4">
                            <div className="grid grid-cols-2 gap-3 text-sm">
                                <div>
                                    <p className="text-xs text-slate-400">
                                        {t('storeOrders.table.customer')}
                                    </p>
                                    <p className="font-medium text-slate-800 dark:text-slate-200">
                                        {detailOrder.customer?.name}
                                    </p>
                                    <p className="text-xs text-slate-400">
                                        {detailOrder.customer?.no_telp}
                                    </p>
                                </div>
                                <div>
                                    <p className="text-xs text-slate-400">
                                        {t('storeOrders.table.address')}
                                    </p>
                                    <p className="text-slate-700 dark:text-slate-300">
                                        {detailOrder.customer?.address || '—'}
                                    </p>
                                </div>
                                <div>
                                    <p className="text-xs text-slate-400">
                                        {t('storeOrders.table.payment')}
                                    </p>
                                    <p className="text-slate-700 dark:text-slate-300">
                                        {detailOrder.bank_account
                                            ? `${detailOrder.bank_account.bank_name} — ${detailOrder.bank_account.account_number}`
                                            : '—'}
                                    </p>
                                </div>
                                <div>
                                    <p className="text-xs text-slate-400">
                                        {t('storeOrders.table.note')}
                                    </p>
                                    <p className="text-slate-700 dark:text-slate-300">
                                        {detailOrder.note || '—'}
                                    </p>
                                </div>
                            </div>

                            <div className="rounded-xl border border-slate-200 dark:border-slate-700">
                                {detailOrder.details?.map((detail) => (
                                    <div
                                        key={detail.id}
                                        className="flex items-center justify-between border-b border-slate-100 px-4 py-2 text-sm last:border-b-0 dark:border-slate-700"
                                    >
                                        <span className="text-slate-700 dark:text-slate-300">
                                            {detail.product?.title} ×{detail.qty}
                                        </span>
                                        <span className="font-medium text-slate-900 dark:text-white">
                                            {formatCurrency(detail.qty * detail.price)}
                                        </span>
                                    </div>
                                ))}
                                <div className="flex items-center justify-between px-4 py-3 font-bold">
                                    <span>{t('storeOrders.table.total')}</span>
                                    <span className="text-primary-600 dark:text-primary-400">
                                        {formatCurrency(detailOrder.grand_total)}
                                    </span>
                                </div>
                            </div>

                            {(TRANSITIONS[detailOrder.status] ?? []).length > 0 && (
                                <div className="flex justify-end gap-2">
                                    {(TRANSITIONS[detailOrder.status] ?? []).map((next) => (
                                        <Button
                                            key={next}
                                            type="button"
                                            onClick={() => {
                                                if (next === 'cancelled') {
                                                    setDetailOrder(null);
                                                    setCancelling(detailOrder);
                                                } else {
                                                    transition(detailOrder, next);
                                                    setDetailOrder(null);
                                                }
                                            }}
                                        >
                                            {t(`storeOrders.actions.${next}`)}
                                        </Button>
                                    ))}
                                </div>
                            )}
                        </div>
                    )}
                </Modal>

                {/* Cancel confirmation */}
                <Modal show={cancelling} onClose={() => setCancelling(null)} maxWidth="sm">
                    <div className="flex items-start gap-4">
                        <IconX className="mt-1 h-8 w-8 text-danger-500" />
                        <div>
                            <h3 className="font-semibold text-slate-900 dark:text-white">
                                {t('storeOrders.cancelTitle')}
                            </h3>
                            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                                {t('storeOrders.cancelHint')}
                            </p>
                        </div>
                    </div>
                    <div className="mt-6 flex justify-end gap-2">
                        <Button type="button" onClick={() => setCancelling(null)}>
                            {t('common.buttons.cancel')}
                        </Button>
                        <Button
                            type="delete"
                            processing={false}
                            onClick={() => {
                                transition(cancelling, 'cancelled');
                                setCancelling(null);
                            }}
                        >
                            {t('storeOrders.actions.cancel')}
                        </Button>
                    </div>
                </Modal>
            </div>
        </>
    );
}
