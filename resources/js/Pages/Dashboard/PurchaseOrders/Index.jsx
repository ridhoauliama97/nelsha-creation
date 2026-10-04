import DashboardLayout from '@/Layouts/DashboardLayout';
import { useTranslation } from 'react-i18next';
import { Head, Link, router } from '@inertiajs/react';
import Button from '@/Components/Dashboard/Button';
import Table from '@/Components/Dashboard/Table';
import Pagination from '@/Components/Dashboard/Pagination';
import Select from '@/Components/Dashboard/Select';
import { useAuthorization } from '@/Utils/authorization';
import { IconCirclePlus, IconEye, IconSearch, IconShoppingCart } from '@tabler/icons-react';

// Plain module-scope function, not a component: `t` comes in as an argument.
const statusBadge = (status, t) => {
    const base = 'inline-flex rounded-full px-2.5 py-1 text-xs font-semibold';
    const map = {
        draft: 'bg-warning-100 text-warning-700 dark:bg-warning-950/30 dark:text-warning-400',
        ordered: 'bg-primary-100 text-primary-700 dark:bg-primary-950/30 dark:text-primary-400',
        partial_received:
            'bg-accent-100 text-accent-700 dark:bg-accent-950/30 dark:text-accent-400',
        completed: 'bg-success-100 text-success-700 dark:bg-success-950/30 dark:text-success-400',
        cancelled: 'bg-rose-100 text-rose-700 dark:bg-rose-950/30 dark:text-rose-400',
    };
    const labels = {
        draft: t('purchaseOrders.statuses.draft'),
        ordered: t('purchaseOrders.statuses.ordered'),
        partial_received: t('purchaseOrders.statuses.partialReceived'),
        completed: t('purchaseOrders.statuses.completed'),
        cancelled: t('purchaseOrders.statuses.cancelled'),
    };
    return (
        <span className={`${base} ${map[status] || map.draft}`}>{labels[status] || status}</span>
    );
};

const statusOptions = (t) => [
    {
        value: '',
        label: t('pricingRules.index.filters.allStatuses'),
    },
    { value: 'draft', label: t('purchaseOrders.statuses.draft') },
    { value: 'ordered', label: t('purchaseOrders.statuses.ordered') },
    {
        value: 'partial_received',
        label: t('purchaseOrders.statuses.partialReceived'),
    },
    { value: 'completed', label: t('purchaseOrders.statuses.completed') },
    { value: 'cancelled', label: t('purchaseOrders.statuses.cancelled') },
];

export default function Index({ orders, filters, suppliers }) {
    const { t } = useTranslation();
    const { can } = useAuthorization();

    const handleFilterChange = (key, value) => {
        router.get(
            route('purchase-orders.index'),
            { ...filters, [key]: value },
            { preserveState: true, replace: true }
        );
    };

    return (
        <>
            <Head title={t('purchaseOrders.title')} />
            <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                    <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
                        {t('purchaseOrders.title')}
                    </h1>
                    <p className="text-sm text-slate-500 dark:text-slate-400">
                        {t('purchaseOrders.indexSubtitle')}
                    </p>
                </div>
                {can('purchase-orders-create') && (
                    <Button
                        type="link"
                        href={route('purchase-orders.create')}
                        icon={<IconCirclePlus size={18} />}
                        className="bg-primary-500 text-white shadow-lg shadow-primary-500/30 hover:bg-primary-600"
                        label={t('purchaseOrders.createPO')}
                    />
                )}
            </div>

            <div className="mb-4 grid grid-cols-1 gap-3 rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900 md:grid-cols-4">
                <div className="relative md:col-span-2">
                    <input
                        type="text"
                        value={filters.search || ''}
                        onChange={(e) => handleFilterChange('search', e.target.value)}
                        placeholder={t('purchaseOrders.index.searchPlaceholder')}
                        className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50 px-4 pr-11 text-sm text-slate-800 outline-none transition focus:border-primary-500 focus:ring-2 focus:ring-primary-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                    />
                    <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center pr-4 text-slate-400">
                        <IconSearch size={18} />
                    </div>
                </div>
                <Select
                    value={filters.status || ''}
                    onChange={(value) => handleFilterChange('status', value)}
                    options={statusOptions(t)}
                    size="sm"
                />
                <Select
                    value={filters.supplier || ''}
                    onChange={(value) => handleFilterChange('supplier', value)}
                    options={[
                        {
                            value: '',
                            label: t('purchaseOrders.index.allSuppliers'),
                        },
                        ...suppliers.map((s) => ({ value: s.id, label: s.name })),
                    ]}
                    size="sm"
                />
            </div>

            <Table.Card title={t('purchaseOrders.listCard')}>
                <Table>
                    <Table.Thead>
                        <tr>
                            <Table.Th>{t('purchaseOrders.document')}</Table.Th>
                            <Table.Th>{t('suppliers.title')}</Table.Th>
                            <Table.Th>{t('common.labels.status')}</Table.Th>
                            <Table.Th>{t('purchaseOrders.items')}</Table.Th>
                            <Table.Th>{t('stock.createdBy')}</Table.Th>
                            <Table.Th className="w-24 text-center">
                                {t('common.labels.action')}
                            </Table.Th>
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
                                        <p className="font-semibold text-slate-800 dark:text-slate-200">
                                            {order.document_number}
                                        </p>
                                        <p className="text-xs text-slate-500">
                                            {order.created_at?.split('T')[0]}
                                        </p>
                                    </Table.Td>
                                    <Table.Td>{order.supplier?.name || '-'}</Table.Td>
                                    <Table.Td>{statusBadge(order.status, t)}</Table.Td>
                                    <Table.Td>{order.items_count}</Table.Td>
                                    <Table.Td>{order.creator?.name || '-'}</Table.Td>
                                    <Table.Td className="text-center">
                                        <Link
                                            href={route('purchase-orders.show', order.id)}
                                            className="inline-flex rounded-xl border border-slate-200 bg-slate-50 p-2 text-slate-600 transition hover:border-primary-300 hover:text-primary-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:border-primary-700 dark:hover:text-primary-400"
                                        >
                                            <IconEye size={18} />
                                        </Link>
                                    </Table.Td>
                                </tr>
                            ))
                        ) : (
                            <Table.Empty
                                colSpan={6}
                                message={
                                    <div className="text-slate-500 dark:text-slate-400">
                                        {t('purchaseOrders.empty')}
                                    </div>
                                }
                            >
                                <div className="mx-auto mb-3 flex h-16 w-16 items-center justify-center rounded-full bg-slate-100 dark:bg-slate-800">
                                    <IconShoppingCart size={28} className="text-slate-400" />
                                </div>
                            </Table.Empty>
                        )}
                    </Table.Tbody>
                </Table>
            </Table.Card>

            {orders.last_page > 1 && <Pagination links={orders.links} />}
        </>
    );
}

Index.layout = (page) => <DashboardLayout children={page} />;
