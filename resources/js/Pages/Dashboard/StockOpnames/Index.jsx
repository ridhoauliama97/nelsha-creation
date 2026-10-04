import DashboardLayout from '@/Layouts/DashboardLayout';
import { useTranslation } from 'react-i18next';
import { Head, Link, router } from '@inertiajs/react';
import Button from '@/Components/Dashboard/Button';
import Table from '@/Components/Dashboard/Table';
import Pagination from '@/Components/Dashboard/Pagination';
import Select from '@/Components/Dashboard/Select';
import { useAuthorization } from '@/Utils/authorization';
import { IconCirclePlus, IconClipboardCheck, IconEye, IconSearch } from '@tabler/icons-react';

function formatDateTime(value) {
    if (!value) return '-';

    return new Intl.DateTimeFormat('id-ID', {
        dateStyle: 'medium',
        timeStyle: 'short',
    }).format(new Date(value));
}

export default function Index({ stockOpnames, filters, warehouses = [] }) {
    const { t } = useTranslation();
    const { can } = useAuthorization();
    const canCreateStockOpnames = can('stock-opnames-create');

    const handleFilterChange = (key, value) => {
        router.get(
            route('stock-opnames.index'),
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
            <Head title={t('stock.opname.title')} />

            <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                    <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
                        {t('stock.opname.title')}
                    </h1>
                    <p className="text-sm text-slate-500 dark:text-slate-400">
                        {t('stock.opname.indexSubtitle')}
                    </p>
                </div>
                {canCreateStockOpnames && (
                    <Button
                        type="link"
                        href={route('stock-opnames.create')}
                        icon={<IconCirclePlus size={18} strokeWidth={1.5} />}
                        className="bg-primary-500 text-white shadow-lg shadow-primary-500/30 hover:bg-primary-600"
                        label={t('stock.opname.createSession')}
                    />
                )}
            </div>

            <div className="mb-4 grid grid-cols-1 gap-3 rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900 md:grid-cols-5">
                <div className="relative">
                    <input
                        type="text"
                        value={filters.search || ''}
                        onChange={(event) => handleFilterChange('search', event.target.value)}
                        placeholder={t('stock.opname.index.searchPlaceholder')}
                        className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50 px-4 pr-11 text-sm text-slate-800 outline-none transition focus:border-primary-500 focus:ring-2 focus:ring-primary-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                    />
                    <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center pr-4 text-slate-400">
                        <IconSearch size={18} />
                    </div>
                </div>

                <Select
                    value={filters.status || ''}
                    onChange={(value) => handleFilterChange('status', value)}
                    options={[
                        {
                            value: '',
                            label: t('pricingRules.index.filters.allStatuses'),
                        },
                        {
                            value: 'draft',
                            label: t('stock.opname.statuses.draft'),
                        },
                        {
                            value: 'finalized',
                            label: t('stock.opname.statuses.finalized'),
                        },
                    ]}
                    size="sm"
                />

                <Select
                    value={filters.warehouse_id || ''}
                    onChange={(value) => handleFilterChange('warehouse_id', value)}
                    options={[
                        {
                            value: '',
                            label: t('transactions.history.allWarehouses'),
                        },
                        ...warehouses.map((w) => ({
                            value: w.id,
                            label: `${w.code} — ${w.name}`,
                        })),
                    ]}
                    size="sm"
                />

                {/* Each date input is a direct grid child on `px-4`, matching the filter
                    rows in StockMutations / AuditLogs / CashierShifts. They used to be
                    nested in a `grid-cols-2` on `px-3`, which squeezed them into a single
                    `md:grid-cols-5` track — too narrow for the value text plus the native
                    calendar picker indicator, which then sat on top of the digits. */}
                <input
                    type="date"
                    value={filters.date_from || ''}
                    onChange={(event) => handleFilterChange('date_from', event.target.value)}
                    className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50 px-4 text-sm text-slate-800 outline-none transition focus:border-primary-500 focus:ring-2 focus:ring-primary-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                />
                <input
                    type="date"
                    value={filters.date_to || ''}
                    onChange={(event) => handleFilterChange('date_to', event.target.value)}
                    className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50 px-4 text-sm text-slate-800 outline-none transition focus:border-primary-500 focus:ring-2 focus:ring-primary-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                />
            </div>

            <Table.Card title={t('stock.opname.sessionList')}>
                <Table>
                    <Table.Thead>
                        <tr>
                            <Table.Th>{t('stock.opname.code')}</Table.Th>
                            <Table.Th>{t('common.labels.status')}</Table.Th>
                            <Table.Th>{t('stock.opname.itemCount')}</Table.Th>
                            <Table.Th>{t('stock.createdBy')}</Table.Th>
                            <Table.Th>{t('stock.opname.finalizedAt')}</Table.Th>
                            <Table.Th className="w-24 text-center">
                                {t('common.labels.action')}
                            </Table.Th>
                        </tr>
                    </Table.Thead>
                    <Table.Tbody>
                        {stockOpnames.data.length > 0 ? (
                            stockOpnames.data.map((stockOpname) => (
                                <tr
                                    key={stockOpname.id}
                                    className="transition-colors hover:bg-slate-50 dark:hover:bg-slate-800/50"
                                >
                                    <Table.Td>
                                        <div>
                                            <p className="font-semibold text-slate-800 dark:text-slate-200">
                                                {stockOpname.code}
                                            </p>
                                            <p className="text-xs text-slate-500 dark:text-slate-400">
                                                {stockOpname.notes ||
                                                    t('stock.opname.index.noNotes')}
                                            </p>
                                        </div>
                                    </Table.Td>
                                    <Table.Td>
                                        <span
                                            className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${
                                                stockOpname.status === 'finalized'
                                                    ? 'bg-success-100 text-success-700 dark:bg-success-950/40 dark:text-success-400'
                                                    : 'bg-warning-100 text-warning-700 dark:bg-warning-950/40 dark:text-warning-400'
                                            }`}
                                        >
                                            {stockOpname.status === 'finalized'
                                                ? 'Finalized'
                                                : 'Draft'}
                                        </span>
                                    </Table.Td>
                                    <Table.Td>{stockOpname.items_count}</Table.Td>
                                    <Table.Td>{stockOpname.creator?.name || '-'}</Table.Td>
                                    <Table.Td>
                                        {stockOpname.finalized_at
                                            ? `${stockOpname.finalizer?.name || '-'} • ${formatDateTime(stockOpname.finalized_at)}`
                                            : '-'}
                                    </Table.Td>
                                    <Table.Td className="text-center">
                                        <Link
                                            href={route('stock-opnames.show', stockOpname.id)}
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
                                        {t('stock.opname.empty')}
                                    </div>
                                }
                            >
                                <div className="mx-auto mb-3 flex h-16 w-16 items-center justify-center rounded-full bg-slate-100 dark:bg-slate-800">
                                    <IconClipboardCheck size={28} className="text-slate-400" />
                                </div>
                            </Table.Empty>
                        )}
                    </Table.Tbody>
                </Table>
            </Table.Card>

            {stockOpnames.last_page > 1 && <Pagination links={stockOpnames.links} />}
        </>
    );
}

Index.layout = (page) => <DashboardLayout children={page} />;
