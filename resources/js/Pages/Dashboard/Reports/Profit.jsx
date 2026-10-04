import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Head, router } from '@inertiajs/react';
import DashboardLayout from '@/Layouts/DashboardLayout';
import InputSelect from '@/Components/Dashboard/InputSelect';
import Pagination from '@/Components/Dashboard/Pagination';
import {
    IconCoin,
    IconDatabaseOff,
    IconPercentage,
    IconReceipt,
    IconTrendingUp,
    IconFilter,
    IconX,
    IconSearch,
} from '@tabler/icons-react';

// Summary Card with gradient
const SummaryCard = ({ title, value, description, icon, gradient }) => (
    <div
        className={`relative overflow-hidden rounded-2xl bg-gradient-to-br p-5 ${gradient} text-white shadow-lg`}
    >
        <div className="absolute right-0 top-0 h-24 w-24 opacity-20">
            {React.cloneElement(icon, {
                size: 96,
                strokeWidth: 0.5,
                className: 'transform translate-x-4 -translate-y-4',
            })}
        </div>
        <div className="relative z-10">
            <div className="mb-2 flex items-center gap-2">
                <div className="rounded-xl bg-white/20 p-2">
                    {React.cloneElement(icon, { size: 18 })}
                </div>
                <span className="text-sm font-medium opacity-90">{title}</span>
            </div>
            <p className="text-2xl font-bold">{value}</p>
            <p className="mt-1 text-sm opacity-80">{description}</p>
        </div>
    </div>
);

const defaultFilters = {
    start_date: '',
    end_date: '',
    invoice: '',
    cashier_id: '',
    customer_id: '',
};

const formatCurrency = (value = 0) =>
    new Intl.NumberFormat('id-ID', {
        style: 'currency',
        currency: 'IDR',
        minimumFractionDigits: 0,
    }).format(value);

const ProfitReport = ({ transactions, summary, filters, cashiers, customers }) => {
    const { t } = useTranslation();
    const [showFilters, setShowFilters] = useState(false);
    const [filterData, setFilterData] = useState({
        ...defaultFilters,
        ...filters,
    });
    const [selectedCashier, setSelectedCashier] = useState(null);
    const [selectedCustomer, setSelectedCustomer] = useState(null);

    useEffect(() => {
        setFilterData({ ...defaultFilters, ...filters });
        setSelectedCashier(cashiers.find((c) => String(c.id) === filters.cashier_id) || null);
        setSelectedCustomer(customers.find((c) => String(c.id) === filters.customer_id) || null);
    }, [filters, cashiers, customers]);

    const handleChange = (field, value) => setFilterData((prev) => ({ ...prev, [field]: value }));

    const applyFilters = (e) => {
        e.preventDefault();
        router.get(route('reports.profits.index'), filterData, {
            preserveState: true,
            preserveScroll: true,
        });
        setShowFilters(false);
    };

    const resetFilters = () => {
        setFilterData(defaultFilters);
        setSelectedCashier(null);
        setSelectedCustomer(null);
        router.get(route('reports.profits.index'), defaultFilters, {
            replace: true,
            preserveScroll: true,
        });
    };

    const rows = transactions?.data ?? [];
    const links = transactions?.links ?? [];
    const currentPage = transactions?.current_page ?? 1;
    const perPage = transactions?.per_page ? Number(transactions?.per_page) : rows.length || 1;

    const hasActiveFilters =
        filterData.invoice ||
        filterData.start_date ||
        filterData.end_date ||
        filterData.cashier_id ||
        filterData.customer_id;

    const stats = {
        profit_total: summary?.profit_total ?? 0,
        average_profit: summary?.average_profit ?? 0,
        orders_count: summary?.orders_count ?? 0,
        margin: summary?.margin ?? 0,
        best_invoice: summary?.best_invoice ?? '-',
        best_profit: summary?.best_profit ?? 0,
    };

    const summaryCards = [
        {
            title: t('reports.profit.totalProfit'),
            value: formatCurrency(stats.profit_total),
            description: t('reports.profit.totalProfitHint'),
            icon: <IconCoin />,
            gradient: 'from-success-500 to-success-700',
        },
        {
            title: t('reports.profit.averageProfit'),
            value: formatCurrency(stats.average_profit),
            description: t('reports.insights.transactionCount', {
                count: stats.orders_count,
            }),
            icon: <IconTrendingUp />,
            gradient: 'from-primary-500 to-primary-700',
        },
        {
            title: t('reports.profit.grossMargin'),
            value: `${stats.margin}%`,
            description: t('reports.profit.grossMarginHint'),
            icon: <IconPercentage />,
            gradient: 'from-warning-500 to-warning-600',
        },
        {
            title: t('reports.profit.bestTransaction'),
            value: stats.best_invoice,
            description: formatCurrency(stats.best_profit),
            icon: <IconReceipt />,
            gradient: 'from-accent-500 to-accent-700',
        },
    ];

    return (
        <>
            <Head title={t('reports.profit.headTitle')} />

            <div className="space-y-6">
                {/* Header */}
                <div
                    data-tour="reports-header"
                    className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center"
                >
                    <div>
                        <h1 className="flex items-center gap-2 text-2xl font-bold text-slate-900 dark:text-white">
                            <IconCoin size={28} className="text-success-500" />
                            {t('reports.profit.headTitle')}
                        </h1>
                        <p className="text-sm text-slate-500 dark:text-slate-400">
                            {t('reports.profit.subtitle')}
                        </p>
                    </div>
                    <button
                        onClick={() => setShowFilters(!showFilters)}
                        className={`inline-flex items-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-medium transition-colors ${
                            showFilters || hasActiveFilters
                                ? 'border-primary-200 bg-primary-50 text-primary-700 dark:border-primary-800 dark:bg-primary-950/50 dark:text-primary-400'
                                : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
                        }`}
                    >
                        <IconFilter size={18} />
                        <span>Filter</span>
                        {hasActiveFilters && (
                            <span className="h-2 w-2 rounded-full bg-primary-500"></span>
                        )}
                    </button>
                </div>

                {/* Summary Cards */}
                <div
                    data-tour="reports-summary"
                    className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"
                >
                    {summaryCards.map((card) => (
                        <SummaryCard key={card.title} {...card} />
                    ))}
                </div>

                {/* Filters */}
                {showFilters && (
                    <div
                        data-tour="reports-filters"
                        className="animate-slide-up rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900"
                    >
                        <form onSubmit={applyFilters}>
                            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-5">
                                <div>
                                    <label className="mb-2 block text-sm font-medium text-slate-700 dark:text-slate-300">
                                        {t('reports.insights.startDate')}
                                    </label>
                                    <input
                                        type="date"
                                        value={filterData.start_date}
                                        onChange={(e) => handleChange('start_date', e.target.value)}
                                        className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50 px-4 text-slate-800 transition-all focus:border-primary-500 focus:ring-2 focus:ring-primary-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                                    />
                                </div>
                                <div>
                                    <label className="mb-2 block text-sm font-medium text-slate-700 dark:text-slate-300">
                                        {t('reports.insights.endDate')}
                                    </label>
                                    <input
                                        type="date"
                                        value={filterData.end_date}
                                        onChange={(e) => handleChange('end_date', e.target.value)}
                                        className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50 px-4 text-slate-800 transition-all focus:border-primary-500 focus:ring-2 focus:ring-primary-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                                    />
                                </div>
                                <div>
                                    <label className="mb-2 block text-sm font-medium text-slate-700 dark:text-slate-300">
                                        {t('transactions.invoice')}
                                    </label>
                                    <input
                                        type="text"
                                        placeholder="TRX-..."
                                        value={filterData.invoice}
                                        onChange={(e) => handleChange('invoice', e.target.value)}
                                        className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50 px-4 text-slate-800 placeholder-slate-400 transition-all focus:border-primary-500 focus:ring-2 focus:ring-primary-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                                    />
                                </div>
                                <InputSelect
                                    label="Kasir"
                                    data={cashiers}
                                    selected={selectedCashier}
                                    setSelected={(v) => {
                                        setSelectedCashier(v);
                                        handleChange('cashier_id', v ? String(v.id) : '');
                                    }}
                                    placeholder={t('reports.insights.allCashiers')}
                                    searchable
                                />
                                <InputSelect
                                    label="Pelanggan"
                                    data={customers}
                                    selected={selectedCustomer}
                                    setSelected={(v) => {
                                        setSelectedCustomer(v);
                                        handleChange('customer_id', v ? String(v.id) : '');
                                    }}
                                    placeholder={t('reports.insights.allCustomers')}
                                    searchable
                                />
                            </div>
                            <div className="mt-4 flex justify-end gap-2">
                                {hasActiveFilters && (
                                    <button
                                        type="button"
                                        onClick={resetFilters}
                                        className="rounded-xl border border-slate-200 px-4 py-2.5 text-slate-600 transition-colors hover:bg-slate-100 dark:border-slate-700 dark:text-slate-400"
                                    >
                                        <IconX size={18} />
                                    </button>
                                )}
                                <button
                                    type="submit"
                                    className="inline-flex items-center gap-2 rounded-xl bg-primary-500 px-6 py-2.5 font-medium text-white transition-colors hover:bg-primary-600"
                                >
                                    <IconSearch size={18} />
                                    {t('common.buttons.apply')}
                                </button>
                            </div>
                        </form>
                    </div>
                )}

                {/* Table & Mobile Cards */}
                {rows.length > 0 ? (
                    <div
                        data-tour="reports-table"
                        className="rounded-2xl border-0 bg-transparent shadow-none sm:overflow-hidden sm:border sm:border-slate-200 sm:bg-white sm:dark:border-slate-800 sm:dark:bg-slate-900"
                    >
                        <div className="hidden overflow-x-auto sm:block">
                            <table className="w-full">
                                <thead>
                                    <tr className="border-b border-slate-100 dark:border-slate-800">
                                        <th className="px-4 py-4 text-left text-xs font-semibold uppercase text-slate-500">
                                            {t('common.labels.rowNumber')}
                                        </th>
                                        <th className="px-4 py-4 text-left text-xs font-semibold uppercase text-slate-500">
                                            {t('transactions.invoice')}
                                        </th>
                                        <th className="px-4 py-4 text-left text-xs font-semibold uppercase text-slate-500">
                                            {t('common.labels.date')}
                                        </th>
                                        <th className="px-4 py-4 text-left text-xs font-semibold uppercase text-slate-500">
                                            {t('common.columns.cashier')}
                                        </th>
                                        <th className="px-4 py-4 text-left text-xs font-semibold uppercase text-slate-500">
                                            {t('common.columns.customer')}
                                        </th>
                                        <th className="px-4 py-4 text-center text-xs font-semibold uppercase text-slate-500">
                                            {t('common.columns.item')}
                                        </th>
                                        <th className="px-4 py-4 text-right text-xs font-semibold uppercase text-slate-500">
                                            {t('transactions.title')}
                                        </th>
                                        <th className="px-4 py-4 text-right text-xs font-semibold uppercase text-slate-500">
                                            Profit
                                        </th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                                    {rows.map((trx, i) => (
                                        <tr
                                            key={trx.id}
                                            className="transition-colors hover:bg-slate-50 dark:hover:bg-slate-800/50"
                                        >
                                            <td className="px-4 py-4 text-sm text-slate-600">
                                                {i + 1 + (currentPage - 1) * perPage}
                                            </td>
                                            <td className="px-4 py-4 text-sm font-semibold text-slate-900 dark:text-white">
                                                {trx.invoice}
                                            </td>
                                            <td className="px-4 py-4 text-sm text-slate-600 dark:text-slate-400">
                                                {trx.created_at}
                                            </td>
                                            <td className="px-4 py-4 text-sm text-slate-600 dark:text-slate-400">
                                                {trx.cashier?.name ?? '-'}
                                            </td>
                                            <td className="px-4 py-4 text-sm text-slate-600 dark:text-slate-400">
                                                {trx.customer?.name ?? '-'}
                                            </td>
                                            <td className="px-4 py-4 text-center">
                                                <span className="rounded-full bg-primary-100 px-2 py-0.5 text-xs font-medium text-primary-700 dark:bg-primary-900/50 dark:text-primary-400">
                                                    {trx.total_items ?? 0}
                                                </span>
                                            </td>
                                            <td className="px-4 py-4 text-right text-sm text-slate-900 dark:text-white">
                                                {formatCurrency(trx.grand_total ?? 0)}
                                            </td>
                                            <td className="px-4 py-4 text-right text-sm font-semibold text-success-600 dark:text-success-400">
                                                {formatCurrency(trx.total_profit ?? 0)}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>

                        {/* Mobile Cards */}
                        <div className="flex flex-col gap-3 px-1 sm:hidden">
                            {rows.map((trx, i) => (
                                <div
                                    key={trx.id}
                                    className="space-y-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900"
                                >
                                    <div className="flex items-start justify-between">
                                        <div className="space-y-1">
                                            <p className="text-xs text-slate-500 dark:text-slate-400">
                                                No {i + 1 + (currentPage - 1) * perPage}
                                            </p>
                                            <p className="text-base font-semibold text-slate-900 dark:text-white">
                                                {trx.invoice}
                                            </p>
                                            <p className="text-xs text-slate-500 dark:text-slate-400">
                                                {trx.created_at}
                                            </p>
                                        </div>
                                        <div className="space-y-1 text-right">
                                            <p className="text-sm font-semibold text-slate-900 dark:text-white">
                                                {formatCurrency(trx.grand_total ?? 0)}
                                            </p>
                                            <p className="text-xs font-semibold text-success-600 dark:text-success-400">
                                                Profit {formatCurrency(trx.total_profit ?? 0)}
                                            </p>
                                        </div>
                                    </div>
                                    <div className="grid grid-cols-2 gap-2 text-sm text-slate-600 dark:text-slate-300">
                                        <div>
                                            <p className="text-xs text-slate-500 dark:text-slate-400">
                                                {t('common.columns.cashier')}
                                            </p>
                                            <p className="font-medium">
                                                {trx.cashier?.name ?? '-'}
                                            </p>
                                        </div>
                                        <div className="text-right">
                                            <p className="text-xs text-slate-500 dark:text-slate-400">
                                                {t('common.columns.customer')}
                                            </p>
                                            <p className="font-medium">
                                                {trx.customer?.name ?? '-'}
                                            </p>
                                        </div>
                                        <div>
                                            <p className="text-xs text-slate-500 dark:text-slate-400">
                                                {t('common.columns.item')}
                                            </p>
                                            <p className="font-medium">{trx.total_items ?? 0}</p>
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                ) : (
                    <div className="flex flex-col items-center justify-center rounded-2xl border border-slate-200 bg-white py-16 dark:border-slate-800 dark:bg-slate-900">
                        <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-slate-100 dark:bg-slate-800">
                            <IconDatabaseOff size={32} className="text-slate-400" />
                        </div>
                        <h3 className="mb-1 text-lg font-medium text-slate-800 dark:text-slate-200">
                            {t('reports.empty.title')}
                        </h3>
                        <p className="text-sm text-slate-500">{t('reports.empty.filtered')}</p>
                    </div>
                )}

                {links.length > 3 && <Pagination links={links} />}
            </div>
        </>
    );
};

ProfitReport.layout = (page) => <DashboardLayout children={page} />;

export default ProfitReport;
