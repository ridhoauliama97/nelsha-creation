import DashboardLayout from '@/Layouts/DashboardLayout';
import { useTranslation } from 'react-i18next';
import { Head, router } from '@inertiajs/react';
import Table from '@/Components/Dashboard/Table';
import Pagination from '@/Components/Dashboard/Pagination';
import Select from '@/Components/Dashboard/Select';
import { IconHistory } from '@tabler/icons-react';
import { formatDateTime } from '@/Utils/format';

export default function Index({ stockMutations, products, warehouses = [], filters }) {
    const { t } = useTranslation();
    const updateFilter = (key, value) => {
        router.get(
            route('stock-mutations.index'),
            {
                ...filters,
                [key]: value,
            },
            {
                preserveState: true,
                replace: true,
            }
        );
    };

    return (
        <>
            <Head title={t('stock.mutation.title')} />

            <div className="mb-6">
                <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
                    {t('stock.mutation.title')}
                </h1>
                <p className="text-sm text-slate-500 dark:text-slate-400">
                    {t('stock.mutation.subtitle')}
                </p>
            </div>

            <div className="mb-4 grid grid-cols-1 gap-3 rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900 md:grid-cols-5">
                <Select
                    value={filters.product_id || ''}
                    onChange={(value) => updateFilter('product_id', value)}
                    options={[
                        {
                            value: '',
                            label: t('stock.mutation.allProducts'),
                        },
                        ...products.map((product) => ({
                            value: product.id,
                            label: product.title,
                        })),
                    ]}
                    size="sm"
                />

                <Select
                    value={filters.mutation_type || ''}
                    onChange={(value) => updateFilter('mutation_type', value)}
                    options={[
                        {
                            value: '',
                            label: t('stock.mutation.allTypes'),
                        },
                        { value: 'in', label: t('stock.mutation.types.in') },
                        { value: 'out', label: t('stock.mutation.types.out') },
                        {
                            value: 'adjustment',
                            label: t('stock.mutation.types.adjustment'),
                        },
                    ]}
                    size="sm"
                />

                <Select
                    value={filters.warehouse_id || ''}
                    onChange={(value) => updateFilter('warehouse_id', value)}
                    options={[
                        {
                            value: '',
                            label: t('transactions.history.allWarehouses'),
                        },
                        ...warehouses.map((w) => ({
                            value: w.id,
                            label: t('transactions.history.warehouseOption', {
                                code: w.code,
                                name: w.name,
                            }),
                        })),
                    ]}
                    size="sm"
                />

                <input
                    type="date"
                    value={filters.date_from || ''}
                    onChange={(event) => updateFilter('date_from', event.target.value)}
                    className="h-11 rounded-xl border border-slate-200 bg-slate-50 px-4 text-sm text-slate-800 outline-none transition focus:border-primary-500 focus:ring-2 focus:ring-primary-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                />

                <input
                    type="date"
                    value={filters.date_to || ''}
                    onChange={(event) => updateFilter('date_to', event.target.value)}
                    className="h-11 rounded-xl border border-slate-200 bg-slate-50 px-4 text-sm text-slate-800 outline-none transition focus:border-primary-500 focus:ring-2 focus:ring-primary-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                />
            </div>

            <Table.Card title={t('stock.mutation.historyCard')}>
                <Table>
                    <Table.Thead>
                        <tr>
                            <Table.Th>{t('products.title')}</Table.Th>
                            <Table.Th>{t('stock.mutation.type')}</Table.Th>
                            <Table.Th>{t('common.labels.quantity')}</Table.Th>
                            <Table.Th>{t('stock.mutation.beforeAfter')}</Table.Th>
                            <Table.Th>{t('settings.warehouse.title')}</Table.Th>
                            <Table.Th>{t('stock.mutation.reference')}</Table.Th>
                            <Table.Th>{t('stock.createdBy')}</Table.Th>
                            <Table.Th>{t('common.labels.time')}</Table.Th>
                        </tr>
                    </Table.Thead>
                    <Table.Tbody>
                        {stockMutations.data.length > 0 ? (
                            stockMutations.data.map((mutation) => (
                                <tr
                                    key={mutation.id}
                                    className="transition-colors hover:bg-slate-50 dark:hover:bg-slate-800/50"
                                >
                                    <Table.Td>
                                        <div>
                                            <p className="font-medium text-slate-800 dark:text-slate-200">
                                                {mutation.product?.title || '-'}
                                            </p>
                                            <p className="text-xs text-slate-500 dark:text-slate-400">
                                                {mutation.product?.barcode ||
                                                    mutation.product?.sku ||
                                                    '-'}
                                            </p>
                                        </div>
                                    </Table.Td>
                                    <Table.Td>
                                        <span className="inline-flex rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                                            {mutation.mutation_type}
                                        </span>
                                    </Table.Td>
                                    <Table.Td>{mutation.qty}</Table.Td>
                                    <Table.Td>
                                        {mutation.stock_before} → {mutation.stock_after}
                                    </Table.Td>
                                    <Table.Td>{mutation.warehouse?.name || '-'}</Table.Td>
                                    <Table.Td>
                                        <div>
                                            <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
                                                {mutation.reference_type}
                                            </p>
                                            <p className="text-xs text-slate-500 dark:text-slate-400">
                                                {mutation.notes || '-'}
                                            </p>
                                        </div>
                                    </Table.Td>
                                    <Table.Td>{mutation.creator?.name || '-'}</Table.Td>
                                    <Table.Td>{formatDateTime(mutation.created_at)}</Table.Td>
                                </tr>
                            ))
                        ) : (
                            <Table.Empty
                                colSpan={8}
                                message={
                                    <div className="text-slate-500 dark:text-slate-400">
                                        {t('stock.mutation.empty')}
                                    </div>
                                }
                            >
                                <div className="mx-auto mb-3 flex h-16 w-16 items-center justify-center rounded-full bg-slate-100 dark:bg-slate-800">
                                    <IconHistory size={28} className="text-slate-400" />
                                </div>
                            </Table.Empty>
                        )}
                    </Table.Tbody>
                </Table>
            </Table.Card>

            {stockMutations.last_page > 1 && <Pagination links={stockMutations.links} />}
        </>
    );
}

Index.layout = (page) => <DashboardLayout children={page} />;
