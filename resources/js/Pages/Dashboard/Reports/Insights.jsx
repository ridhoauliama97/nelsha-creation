import DashboardLayout from '@/Layouts/DashboardLayout';
import { useTranslation } from 'react-i18next';
import InputSelect from '@/Components/Dashboard/InputSelect';
import Table from '@/Components/Dashboard/Table';
import { Head, router } from '@inertiajs/react';
import { useEffect, useMemo, useRef, useState } from 'react';
import Chart from 'chart.js/auto';
import {
    IconChartBar,
    IconClock,
    IconCoin,
    IconDatabaseOff,
    IconFilter,
    IconPackage,
    IconReceipt2,
    IconSearch,
    IconTrendingUp,
    IconUsers,
    IconX,
} from '@tabler/icons-react';

const defaultFilters = {
    start_date: '',
    end_date: '',
    cashier_id: '',
    customer_id: '',
    category_id: '',
};

const formatCurrency = (value = 0) =>
    new Intl.NumberFormat('id-ID', {
        style: 'currency',
        currency: 'IDR',
        minimumFractionDigits: 0,
    }).format(value);

const formatPercentage = (value = 0) =>
    new Intl.NumberFormat('id-ID', {
        minimumFractionDigits: 0,
        maximumFractionDigits: 2,
    }).format(value);

const formatDateTime = (value) =>
    value
        ? new Intl.DateTimeFormat('id-ID', {
              dateStyle: 'medium',
              timeStyle: 'short',
          }).format(new Date(value))
        : '-';

const coverageStatusConfig = (t) => ({
    critical: {
        label: t('reports.insights.coverage.critical'),
        className: 'bg-rose-100 text-rose-700 dark:bg-rose-950/50 dark:text-rose-300',
    },
    low: {
        label: t('reports.insights.coverage.low'),
        className: 'bg-amber-100 text-amber-700 dark:bg-amber-950/50 dark:text-amber-300',
    },
    healthy: {
        label: t('reports.insights.coverage.healthy'),
        className: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300',
    },
    no_movement: {
        label: t('reports.insights.coverage.noMovement'),
        className: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300',
    },
});

const promoStatusConfig = (t) => ({
    active: {
        label: t('common.labels.active'),
        className: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300',
    },
    scheduled: {
        label: t('pricingRules.index.summary.scheduled'),
        className: 'bg-sky-100 text-sky-700 dark:bg-sky-950/50 dark:text-sky-300',
    },
    expired: {
        label: t('pricingRules.index.summary.expired'),
        className: 'bg-amber-100 text-amber-700 dark:bg-amber-950/50 dark:text-amber-300',
    },
    inactive: {
        label: t('common.labels.inactive'),
        className: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300',
    },
});

const promoKindLabel = (t) => ({
    standard_discount: t('pricingRules.discountTypes.percentage'),
    qty_break: t('pricingRules.index.kindShort.qtyBreak'),
    bundle_price: t('pricingRules.index.kindShort.bundle'),
    buy_x_get_y: t('pricingRules.index.kindShort.buyGet'),
});

// A factory, not a constant: `t` is a hook and cannot be called at module scope.
const crmCampaignTypeLabel = (t) => ({
    promo_broadcast: t('reports.insights.campaignTypes.promoBroadcast'),
    invoice_share: t('reports.insights.campaignTypes.invoiceShare'),
    due_date_reminder: t('reports.insights.campaignTypes.dueReminder'),
    repeat_order_reminder: t('reports.insights.campaignTypes.repeatOrder'),
});

function SummaryCard({ title, value, description, icon: Icon, gradient }) {
    return (
        <div
            className={`relative overflow-hidden rounded-2xl bg-gradient-to-br p-5 ${gradient} text-white shadow-lg`}
        >
            <div className="relative z-10">
                <div className="mb-2 flex items-center gap-2">
                    <div className="rounded-xl bg-white/20 p-2">
                        <Icon size={18} />
                    </div>
                    <span className="text-sm font-medium opacity-90">{title}</span>
                </div>
                <p className="text-2xl font-bold">{value}</p>
                <p className="mt-1 text-sm opacity-80">{description}</p>
            </div>
        </div>
    );
}

function EmptyState({ message }) {
    return (
        <div className="flex h-40 items-center justify-center">
            <div className="text-center">
                <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-full bg-slate-100 dark:bg-slate-800">
                    <IconDatabaseOff size={24} className="text-slate-400" />
                </div>
                <p className="text-sm text-slate-500 dark:text-slate-400">{message}</p>
            </div>
        </div>
    );
}

function ChartCard({ title, subtitle, chartRef, hasData }) {
    // Its own hook: ChartCard is a real component declared above Insights, so it
    // cannot borrow the parent's `t`.
    const { t } = useTranslation();

    return (
        <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
            <div className="mb-4">
                <h2 className="text-lg font-semibold text-slate-900 dark:text-white">{title}</h2>
                <p className="text-sm text-slate-500 dark:text-slate-400">{subtitle}</p>
            </div>
            {hasData ? (
                <div className="h-72">
                    <canvas ref={chartRef} />
                </div>
            ) : (
                <EmptyState message={t('reports.insights.emptyPeriod')} />
            )}
        </div>
    );
}

export default function Insights({
    filters,
    cashiers,
    customers,
    categories,
    summary,
    salesByHour,
    salesByDay,
    topSellingProducts,
    lowPerformingProducts,
    marginByProduct,
    marginByCategory,
    cashierPerformance,
    repeatCustomerMetrics,
    stockCoverage,
    promoMonitor,
    loyaltyPerformance,
    crmOperations,
}) {
    const { t } = useTranslation();
    const [showFilters, setShowFilters] = useState(false);
    const [marginView, setMarginView] = useState('product');
    const [filterData, setFilterData] = useState({
        ...defaultFilters,
        ...filters,
    });

    const [selectedCashier, setSelectedCashier] = useState(null);
    const [selectedCustomer, setSelectedCustomer] = useState(null);
    const [selectedCategory, setSelectedCategory] = useState(null);

    const salesHourChartRef = useRef(null);
    const salesHourChart = useRef(null);
    const salesDayChartRef = useRef(null);
    const salesDayChart = useRef(null);

    useEffect(() => {
        setFilterData({
            ...defaultFilters,
            ...filters,
        });
        setSelectedCashier(
            cashiers.find((item) => String(item.id) === String(filters.cashier_id || '')) || null
        );
        setSelectedCustomer(
            customers.find((item) => String(item.id) === String(filters.customer_id || '')) || null
        );
        setSelectedCategory(
            categories.find((item) => String(item.id) === String(filters.category_id || '')) || null
        );
    }, [filters, cashiers, customers, categories]);

    const hasActiveFilters =
        filterData.start_date ||
        filterData.end_date ||
        filterData.cashier_id ||
        filterData.customer_id ||
        filterData.category_id;

    const hourChartData = useMemo(
        () => salesByHour.filter((item) => item.orders_count > 0 || item.revenue_total > 0),
        [salesByHour]
    );
    const dayChartData = useMemo(() => salesByDay, [salesByDay]);

    useEffect(() => {
        if (salesHourChart.current) {
            salesHourChart.current.destroy();
            salesHourChart.current = null;
        }
        if (!salesHourChartRef.current || !hourChartData.length) {
            return;
        }

        salesHourChart.current = new Chart(salesHourChartRef.current, {
            type: 'bar',
            data: {
                labels: hourChartData.map((item) => item.label),
                datasets: [
                    {
                        label: t('reports.insights.revenueChart'),
                        data: hourChartData.map((item) => item.revenue_total),
                        backgroundColor: '#3b82f6',
                        borderRadius: 8,
                    },
                ],
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        display: false,
                    },
                },
            },
        });

        return () => salesHourChart.current?.destroy();
    }, [hourChartData]);

    useEffect(() => {
        if (salesDayChart.current) {
            salesDayChart.current.destroy();
            salesDayChart.current = null;
        }
        if (!salesDayChartRef.current || !dayChartData.length) {
            return;
        }

        salesDayChart.current = new Chart(salesDayChartRef.current, {
            type: 'line',
            data: {
                labels: dayChartData.map((item) => item.label),
                datasets: [
                    {
                        label: t('reports.insights.revenueChart'),
                        data: dayChartData.map((item) => item.revenue_total),
                        borderColor: '#10b981',
                        backgroundColor: 'rgba(16, 185, 129, 0.15)',
                        fill: true,
                        tension: 0.35,
                    },
                ],
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        display: false,
                    },
                },
            },
        });

        return () => salesDayChart.current?.destroy();
    }, [dayChartData]);

    const handleChange = (field, value) => setFilterData((prev) => ({ ...prev, [field]: value }));

    const applyFilters = (event) => {
        event.preventDefault();
        router.get(route('reports.insights.index'), filterData, {
            preserveState: true,
            preserveScroll: true,
        });
        setShowFilters(false);
    };

    const resetFilters = () => {
        setFilterData(defaultFilters);
        setSelectedCashier(null);
        setSelectedCustomer(null);
        setSelectedCategory(null);
        router.get(route('reports.insights.index'), defaultFilters, {
            preserveState: true,
            preserveScroll: true,
            replace: true,
        });
    };

    const marginRows = marginView === 'product' ? marginByProduct : marginByCategory;
    const repeatSummary = repeatCustomerMetrics?.summary || {};
    const topRepeatCustomers = repeatCustomerMetrics?.top_customers || [];
    const stockCoverageSummary = stockCoverage?.summary || {};
    const stockCoverageProducts = stockCoverage?.products || [];
    const promoSummary = promoMonitor?.summary || {};
    const promoActiveRules = promoMonitor?.active_rules || [];
    const promoScheduledRules = promoMonitor?.scheduled_rules || [];
    const promoRecentAudits = promoMonitor?.recent_audits || [];
    const loyaltySummary = loyaltyPerformance?.summary || {};
    const loyaltyTopMembers = loyaltyPerformance?.top_members || [];
    const crmSummary = crmOperations?.summary || {};
    const crmRecentCampaigns = crmOperations?.recent_campaigns || [];

    return (
        <>
            <Head title={t('reports.insights.headTitle')} />

            <div className="space-y-6">
                <div
                    data-tour="reports-header"
                    className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between"
                >
                    <div>
                        <h1 className="flex items-center gap-2 text-2xl font-bold text-slate-900 dark:text-white">
                            <IconChartBar size={28} className="text-primary-500" />
                            {t('reports.insights.headTitle')}
                        </h1>
                        <p className="text-sm text-slate-500 dark:text-slate-400">
                            {t('reports.insights.subtitle')}
                        </p>
                    </div>
                    <button
                        onClick={() => setShowFilters((value) => !value)}
                        className={`inline-flex items-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-medium transition-colors ${
                            showFilters || hasActiveFilters
                                ? 'border-primary-200 bg-primary-50 text-primary-700 dark:border-primary-800 dark:bg-primary-950/50 dark:text-primary-400'
                                : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800'
                        }`}
                    >
                        <IconFilter size={18} />
                        {t('common.buttons.filter')}
                    </button>
                </div>

                <div
                    data-tour="reports-summary"
                    className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"
                >
                    <SummaryCard
                        title={t('reports.insights.revenue')}
                        value={formatCurrency(summary?.revenue_total ?? 0)}
                        description={t('reports.insights.transactionCount', {
                            count: summary?.orders_count ?? 0,
                        })}
                        icon={IconReceipt2}
                        gradient="from-primary-500 to-primary-700"
                    />
                    <SummaryCard
                        title={t('reports.insights.profit')}
                        value={formatCurrency(summary?.profit_total ?? 0)}
                        description={t('reports.insights.averageOrder', {
                            amount: formatCurrency(summary?.average_order ?? 0),
                        })}
                        icon={IconCoin}
                        gradient="from-emerald-500 to-emerald-700"
                    />
                    <SummaryCard
                        title={t('reports.insights.itemsSold')}
                        value={(summary?.items_sold ?? 0).toLocaleString('id-ID')}
                        description={t('reports.insights.manualDiscount', {
                            amount: formatCurrency(summary?.manual_discount_total ?? 0),
                        })}
                        icon={IconPackage}
                        gradient="from-amber-500 to-amber-700"
                    />
                    <SummaryCard
                        title={t('reports.insights.activeCashiers')}
                        value={cashierPerformance.length.toLocaleString('id-ID')}
                        description={t('reports.insights.cashierLeaderboard')}
                        icon={IconUsers}
                        gradient="from-fuchsia-500 to-fuchsia-700"
                    />
                </div>

                {showFilters && (
                    <div
                        data-tour="reports-filters"
                        className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900"
                    >
                        <form onSubmit={applyFilters}>
                            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-5">
                                <div>
                                    <label className="mb-2 block text-sm font-medium text-slate-700 dark:text-slate-300">
                                        {t('reports.insights.startDate')}
                                    </label>
                                    <input
                                        type="date"
                                        value={filterData.start_date}
                                        onChange={(event) =>
                                            handleChange('start_date', event.target.value)
                                        }
                                        className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50 px-4 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                                    />
                                </div>
                                <div>
                                    <label className="mb-2 block text-sm font-medium text-slate-700 dark:text-slate-300">
                                        {t('reports.insights.endDate')}
                                    </label>
                                    <input
                                        type="date"
                                        value={filterData.end_date}
                                        onChange={(event) =>
                                            handleChange('end_date', event.target.value)
                                        }
                                        className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50 px-4 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                                    />
                                </div>
                                <InputSelect
                                    label="Kasir"
                                    data={cashiers}
                                    selected={selectedCashier}
                                    setSelected={(value) => {
                                        setSelectedCashier(value);
                                        handleChange('cashier_id', value ? String(value.id) : '');
                                    }}
                                    placeholder={t('reports.insights.allCashiers')}
                                    searchable
                                />
                                <InputSelect
                                    label="Pelanggan"
                                    data={customers}
                                    selected={selectedCustomer}
                                    setSelected={(value) => {
                                        setSelectedCustomer(value);
                                        handleChange('customer_id', value ? String(value.id) : '');
                                    }}
                                    placeholder={t('reports.insights.allCustomers')}
                                    searchable
                                />
                                <InputSelect
                                    label="Kategori"
                                    data={categories}
                                    selected={selectedCategory}
                                    setSelected={(value) => {
                                        setSelectedCategory(value);
                                        handleChange('category_id', value ? String(value.id) : '');
                                    }}
                                    placeholder={t('reports.insights.allCategories')}
                                    searchable
                                />
                            </div>
                            <div className="mt-4 flex justify-end gap-2">
                                {hasActiveFilters && (
                                    <button
                                        type="button"
                                        onClick={resetFilters}
                                        className="rounded-xl border border-slate-200 px-4 py-2.5 text-slate-600 transition-colors hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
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

                <div data-tour="reports-table" className="grid gap-6 xl:grid-cols-2">
                    <ChartCard
                        title={t('reports.insights.salesByHour')}
                        subtitle={t('reports.insights.salesByHourHint')}
                        chartRef={salesHourChartRef}
                        hasData={hourChartData.length > 0}
                    />
                    <ChartCard
                        title={t('reports.insights.salesByDay')}
                        subtitle={t('reports.insights.salesByDayHint')}
                        chartRef={salesDayChartRef}
                        hasData={dayChartData.length > 0}
                    />
                </div>

                <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                    <SummaryCard
                        title={t('reports.insights.activeCustomers')}
                        value={(repeatSummary.active_customers ?? 0).toLocaleString('id-ID')}
                        description={t('reports.insights.newCustomers', {
                            count: repeatSummary.new_customers ?? 0,
                        })}
                        icon={IconUsers}
                        gradient="from-sky-500 to-sky-700"
                    />
                    <SummaryCard
                        title={t('reports.insights.repeatRate')}
                        value={`${formatPercentage(repeatSummary.repeat_rate ?? 0)}%`}
                        description={t('reports.insights.repeatCustomers', {
                            count: repeatSummary.repeat_customers ?? 0,
                        })}
                        icon={IconTrendingUp}
                        gradient="from-violet-500 to-violet-700"
                    />
                    <SummaryCard
                        title={t('reports.insights.memberRevenueShare')}
                        value={`${formatPercentage(repeatSummary.member_revenue_share ?? 0)}%`}
                        description={formatCurrency(repeatSummary.member_revenue_total ?? 0)}
                        icon={IconCoin}
                        gradient="from-teal-500 to-teal-700"
                    />
                    <SummaryCard
                        title={t('reports.insights.stockNeedsAttention')}
                        value={(
                            (stockCoverageSummary.critical ?? 0) + (stockCoverageSummary.low ?? 0)
                        ).toLocaleString('id-ID')}
                        description={t('reports.insights.analysisWindowDays', {
                            days: stockCoverageSummary.window_days ?? 0,
                        })}
                        icon={IconClock}
                        gradient="from-rose-500 to-rose-700"
                    />
                </div>

                <Table.Card title={t('reports.topSelling')}>
                    <Table>
                        <Table.Thead>
                            <tr>
                                <Table.Th>{t('products.title')}</Table.Th>
                                <Table.Th>{t('products.category')}</Table.Th>
                                <Table.Th className="text-right">
                                    {t('common.labels.quantity')}
                                </Table.Th>
                                <Table.Th className="text-right">{t('reports.revenue')}</Table.Th>
                                <Table.Th className="text-right">{t('reports.profit')}</Table.Th>
                            </tr>
                        </Table.Thead>
                        <Table.Tbody>
                            {topSellingProducts.length > 0 ? (
                                topSellingProducts.map((item) => (
                                    <tr key={item.product_id}>
                                        <Table.Td>
                                            <div>
                                                <p className="font-semibold text-slate-900 dark:text-slate-100">
                                                    {item.product_title}
                                                </p>
                                                <p className="text-xs text-slate-500 dark:text-slate-400">
                                                    {item.product_sku || '-'}
                                                </p>
                                            </div>
                                        </Table.Td>
                                        <Table.Td>{item.category_name || '-'}</Table.Td>
                                        <Table.Td className="text-right">{item.qty_sold}</Table.Td>
                                        <Table.Td className="text-right">
                                            {formatCurrency(item.revenue_total)}
                                        </Table.Td>
                                        <Table.Td className="text-right">
                                            {formatCurrency(item.profit_total)}
                                        </Table.Td>
                                    </tr>
                                ))
                            ) : (
                                <Table.Empty colSpan={5} message={t('reports.empty.topSelling')} />
                            )}
                        </Table.Tbody>
                    </Table>
                </Table.Card>

                <Table.Card title={t('reports.lowPerforming')}>
                    <Table>
                        <Table.Thead>
                            <tr>
                                <Table.Th>{t('products.title')}</Table.Th>
                                <Table.Th>{t('products.stock')}</Table.Th>
                                <Table.Th className="text-right">{t('reports.qtySold')}</Table.Th>
                                <Table.Th className="text-right">{t('reports.revenue')}</Table.Th>
                                <Table.Th>{t('reports.lastSold')}</Table.Th>
                            </tr>
                        </Table.Thead>
                        <Table.Tbody>
                            {lowPerformingProducts.length > 0 ? (
                                lowPerformingProducts.map((item) => (
                                    <tr key={item.product_id}>
                                        <Table.Td>
                                            <div>
                                                <p className="font-semibold text-slate-900 dark:text-slate-100">
                                                    {item.product_title}
                                                </p>
                                                <p className="text-xs text-slate-500 dark:text-slate-400">
                                                    {item.category_name || '-'}
                                                </p>
                                            </div>
                                        </Table.Td>
                                        <Table.Td>{item.current_stock}</Table.Td>
                                        <Table.Td className="text-right">{item.qty_sold}</Table.Td>
                                        <Table.Td className="text-right">
                                            {formatCurrency(item.revenue_total)}
                                        </Table.Td>
                                        <Table.Td>{formatDateTime(item.last_sold_at)}</Table.Td>
                                    </tr>
                                ))
                            ) : (
                                <Table.Empty
                                    colSpan={5}
                                    message={t('reports.empty.lowPerforming')}
                                />
                            )}
                        </Table.Tbody>
                    </Table>
                </Table.Card>

                <div className="rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
                    <div className="flex flex-col gap-3 border-b border-slate-100 p-5 dark:border-slate-800 sm:flex-row sm:items-center sm:justify-between">
                        <div>
                            <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
                                {t('reports.insights.marginByProduct')}
                            </h2>
                            <p className="text-sm text-slate-500 dark:text-slate-400">
                                {t('reports.insights.marginByProductHint')}
                            </p>
                        </div>
                        <div className="inline-flex rounded-xl bg-slate-100 p-1 dark:bg-slate-800">
                            <button
                                type="button"
                                onClick={() => setMarginView('product')}
                                className={`rounded-lg px-3 py-2 text-sm font-medium ${marginView === 'product' ? 'bg-white text-primary-600 shadow dark:bg-slate-900' : 'text-slate-600 dark:text-slate-300'}`}
                            >
                                {t('reports.insights.perProduct')}
                            </button>
                            <button
                                type="button"
                                onClick={() => setMarginView('category')}
                                className={`rounded-lg px-3 py-2 text-sm font-medium ${marginView === 'category' ? 'bg-white text-primary-600 shadow dark:bg-slate-900' : 'text-slate-600 dark:text-slate-300'}`}
                            >
                                {t('reports.insights.perCategory')}
                            </button>
                        </div>
                    </div>
                    <Table>
                        <Table.Thead>
                            <tr>
                                <Table.Th>
                                    {marginView === 'product' ? 'Produk' : 'Kategori'}
                                </Table.Th>
                                <Table.Th className="text-right">
                                    {t('common.labels.quantity')}
                                </Table.Th>
                                <Table.Th className="text-right">{t('reports.revenue')}</Table.Th>
                                <Table.Th className="text-right">{t('reports.profit')}</Table.Th>
                                <Table.Th className="text-right">
                                    {t('reports.marginPercent')}
                                </Table.Th>
                            </tr>
                        </Table.Thead>
                        <Table.Tbody>
                            {marginRows.length > 0 ? (
                                marginRows.map((item, index) => (
                                    <tr key={`${marginView}-${index}`}>
                                        <Table.Td>
                                            {marginView === 'product'
                                                ? item.product_title
                                                : item.category_name}
                                        </Table.Td>
                                        <Table.Td className="text-right">{item.qty_sold}</Table.Td>
                                        <Table.Td className="text-right">
                                            {formatCurrency(item.revenue_total)}
                                        </Table.Td>
                                        <Table.Td className="text-right">
                                            {formatCurrency(item.profit_total)}
                                        </Table.Td>
                                        <Table.Td className="text-right">
                                            {item.margin_percentage}%
                                        </Table.Td>
                                    </tr>
                                ))
                            ) : (
                                <Table.Empty colSpan={5} message={t('reports.empty.margin')} />
                            )}
                        </Table.Tbody>
                    </Table>
                </div>

                <Table.Card title={t('reports.cashierPerformance')}>
                    <Table>
                        <Table.Thead>
                            <tr>
                                <Table.Th>{t('reports.cashier')}</Table.Th>
                                <Table.Th className="text-right">
                                    {t('reports.transactions')}
                                </Table.Th>
                                <Table.Th className="text-right">{t('reports.itemsSold')}</Table.Th>
                                <Table.Th className="text-right">{t('reports.revenue')}</Table.Th>
                                <Table.Th className="text-right">{t('reports.profit')}</Table.Th>
                                <Table.Th className="text-right">{t('reports.avgBasket')}</Table.Th>
                            </tr>
                        </Table.Thead>
                        <Table.Tbody>
                            {cashierPerformance.length > 0 ? (
                                cashierPerformance.map((item) => (
                                    <tr key={item.cashier_id}>
                                        <Table.Td>{item.cashier_name}</Table.Td>
                                        <Table.Td className="text-right">
                                            {item.orders_count}
                                        </Table.Td>
                                        <Table.Td className="text-right">
                                            {item.items_sold}
                                        </Table.Td>
                                        <Table.Td className="text-right">
                                            {formatCurrency(item.revenue_total)}
                                        </Table.Td>
                                        <Table.Td className="text-right">
                                            {formatCurrency(item.profit_total)}
                                        </Table.Td>
                                        <Table.Td className="text-right">
                                            {formatCurrency(item.average_basket)}
                                        </Table.Td>
                                    </tr>
                                ))
                            ) : (
                                <Table.Empty colSpan={6} message={t('reports.empty.cashier')} />
                            )}
                        </Table.Tbody>
                    </Table>
                </Table.Card>

                <Table.Card title={t('reports.repeatCustomer')}>
                    <div className="mb-4 grid gap-3 md:grid-cols-3">
                        <div className="rounded-2xl bg-slate-50 p-4 dark:bg-slate-800/60">
                            <p className="text-sm text-slate-500 dark:text-slate-400">
                                {t('reports.insights.repeatRevenue')}
                            </p>
                            <p className="mt-2 text-xl font-semibold text-slate-900 dark:text-white">
                                {formatCurrency(repeatSummary.repeat_revenue_total ?? 0)}
                            </p>
                        </div>
                        <div className="rounded-2xl bg-slate-50 p-4 dark:bg-slate-800/60">
                            <p className="text-sm text-slate-500 dark:text-slate-400">
                                {t('reports.insights.memberRevenue')}
                            </p>
                            <p className="mt-2 text-xl font-semibold text-slate-900 dark:text-white">
                                {formatCurrency(repeatSummary.member_revenue_total ?? 0)}
                            </p>
                        </div>
                        <div className="rounded-2xl bg-slate-50 p-4 dark:bg-slate-800/60">
                            <p className="text-sm text-slate-500 dark:text-slate-400">
                                {t('reports.insights.nonMemberRevenue')}
                            </p>
                            <p className="mt-2 text-xl font-semibold text-slate-900 dark:text-white">
                                {formatCurrency(repeatSummary.non_member_revenue_total ?? 0)}
                            </p>
                        </div>
                    </div>
                    <Table>
                        <Table.Thead>
                            <tr>
                                <Table.Th>{t('customers.title')}</Table.Th>
                                <Table.Th>{t('common.labels.status')}</Table.Th>
                                <Table.Th className="text-right">
                                    {t('reports.transactions')}
                                </Table.Th>
                                <Table.Th className="text-right">{t('reports.revenue')}</Table.Th>
                                <Table.Th className="text-right">{t('reports.avgBasket')}</Table.Th>
                                <Table.Th>{t('reports.lastPurchase')}</Table.Th>
                            </tr>
                        </Table.Thead>
                        <Table.Tbody>
                            {topRepeatCustomers.length > 0 ? (
                                topRepeatCustomers.map((item) => (
                                    <tr key={item.customer_id}>
                                        <Table.Td>
                                            <div>
                                                <p className="font-semibold text-slate-900 dark:text-slate-100">
                                                    {item.customer_name}
                                                </p>
                                                <p className="text-xs text-slate-500 dark:text-slate-400">
                                                    {item.loyalty_tier
                                                        ? item.loyalty_tier
                                                              .replace('_', ' ')
                                                              .toUpperCase()
                                                        : 'Non-member'}
                                                </p>
                                            </div>
                                        </Table.Td>
                                        <Table.Td>
                                            <span
                                                className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${
                                                    item.is_loyalty_member
                                                        ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300'
                                                        : 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
                                                }`}
                                            >
                                                {item.is_loyalty_member ? 'Member' : 'Non-member'}
                                            </span>
                                        </Table.Td>
                                        <Table.Td className="text-right">
                                            {item.orders_count}
                                        </Table.Td>
                                        <Table.Td className="text-right">
                                            {formatCurrency(item.revenue_total)}
                                        </Table.Td>
                                        <Table.Td className="text-right">
                                            {formatCurrency(item.average_basket)}
                                        </Table.Td>
                                        <Table.Td>{formatDateTime(item.last_purchase_at)}</Table.Td>
                                    </tr>
                                ))
                            ) : (
                                <Table.Empty colSpan={6} message={t('reports.empty.repeat')} />
                            )}
                        </Table.Tbody>
                    </Table>
                </Table.Card>

                <Table.Card title={t('reports.stockCoverage')}>
                    <div className="mb-4 grid gap-3 md:grid-cols-4">
                        <div className="rounded-2xl bg-slate-50 p-4 dark:bg-slate-800/60">
                            <p className="text-sm text-slate-500 dark:text-slate-400">
                                {t('reports.insights.stock.critical')}
                            </p>
                            <p className="mt-2 text-xl font-semibold text-slate-900 dark:text-white">
                                {(stockCoverageSummary.critical ?? 0).toLocaleString('id-ID')}
                            </p>
                        </div>
                        <div className="rounded-2xl bg-slate-50 p-4 dark:bg-slate-800/60">
                            <p className="text-sm text-slate-500 dark:text-slate-400">
                                {t('reports.insights.stock.low')}
                            </p>
                            <p className="mt-2 text-xl font-semibold text-slate-900 dark:text-white">
                                {(stockCoverageSummary.low ?? 0).toLocaleString('id-ID')}
                            </p>
                        </div>
                        <div className="rounded-2xl bg-slate-50 p-4 dark:bg-slate-800/60">
                            <p className="text-sm text-slate-500 dark:text-slate-400">
                                {t('reports.insights.stock.healthy')}
                            </p>
                            <p className="mt-2 text-xl font-semibold text-slate-900 dark:text-white">
                                {(stockCoverageSummary.healthy ?? 0).toLocaleString('id-ID')}
                            </p>
                        </div>
                        <div className="rounded-2xl bg-slate-50 p-4 dark:bg-slate-800/60">
                            <p className="text-sm text-slate-500 dark:text-slate-400">
                                {t('reports.insights.stock.noMovement')}
                            </p>
                            <p className="mt-2 text-xl font-semibold text-slate-900 dark:text-white">
                                {(stockCoverageSummary.no_movement ?? 0).toLocaleString('id-ID')}
                            </p>
                        </div>
                    </div>
                    <Table>
                        <Table.Thead>
                            <tr>
                                <Table.Th>{t('products.title')}</Table.Th>
                                <Table.Th>{t('common.labels.status')}</Table.Th>
                                <Table.Th className="text-right">{t('products.stock')}</Table.Th>
                                <Table.Th className="text-right">{t('reports.qtySold')}</Table.Th>
                                <Table.Th className="text-right">{t('reports.avgPerDay')}</Table.Th>
                                <Table.Th className="text-right">{t('reports.coverage')}</Table.Th>
                                <Table.Th>{t('reports.lastSold')}</Table.Th>
                            </tr>
                        </Table.Thead>
                        <Table.Tbody>
                            {stockCoverageProducts.length > 0 ? (
                                stockCoverageProducts.map((item) => {
                                    const status =
                                        coverageStatusConfig(t)[item.coverage_status] ??
                                        coverageStatusConfig(t).no_movement;

                                    return (
                                        <tr key={item.product_id}>
                                            <Table.Td>
                                                <div>
                                                    <p className="font-semibold text-slate-900 dark:text-slate-100">
                                                        {item.product_title}
                                                    </p>
                                                    <p className="text-xs text-slate-500 dark:text-slate-400">
                                                        {item.category_name || '-'}
                                                    </p>
                                                </div>
                                            </Table.Td>
                                            <Table.Td>
                                                <span
                                                    className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${status.className}`}
                                                >
                                                    {status.label}
                                                </span>
                                            </Table.Td>
                                            <Table.Td className="text-right">
                                                {item.current_stock}
                                            </Table.Td>
                                            <Table.Td className="text-right">
                                                {item.qty_sold}
                                            </Table.Td>
                                            <Table.Td className="text-right">
                                                {formatPercentage(item.average_daily_qty)}
                                            </Table.Td>
                                            <Table.Td className="text-right">
                                                {item.coverage_days === null
                                                    ? '-'
                                                    : `${formatPercentage(
                                                          item.coverage_days
                                                      )} hari`}
                                            </Table.Td>
                                            <Table.Td>{formatDateTime(item.last_sold_at)}</Table.Td>
                                        </tr>
                                    );
                                })
                            ) : (
                                <Table.Empty
                                    colSpan={7}
                                    message={t('reports.empty.stockCoverage')}
                                />
                            )}
                        </Table.Tbody>
                    </Table>
                </Table.Card>

                <div className="grid gap-6 xl:grid-cols-2">
                    <Table.Card title={t('reports.promoMonitor')}>
                        <div className="mb-4 grid gap-3 md:grid-cols-2">
                            <div className="rounded-2xl bg-slate-50 p-4 dark:bg-slate-800/60">
                                <p className="text-sm text-slate-500 dark:text-slate-400">
                                    {t('reports.insights.promos.active')}
                                </p>
                                <p className="mt-2 text-xl font-semibold text-slate-900 dark:text-white">
                                    {(promoSummary.active ?? 0).toLocaleString('id-ID')}
                                </p>
                            </div>
                            <div className="rounded-2xl bg-slate-50 p-4 dark:bg-slate-800/60">
                                <p className="text-sm text-slate-500 dark:text-slate-400">
                                    {t('reports.insights.promos.scheduled')}
                                </p>
                                <p className="mt-2 text-xl font-semibold text-slate-900 dark:text-white">
                                    {(promoSummary.scheduled ?? 0).toLocaleString('id-ID')}
                                </p>
                            </div>
                        </div>
                        <div className="mb-4 flex flex-wrap gap-2">
                            {Object.entries(promoSummary.by_kind || {}).map(([key, count]) => (
                                <span
                                    key={key}
                                    className="inline-flex rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-300"
                                >
                                    {promoKindLabel(t)[key] ?? key}{' '}
                                    {Number(count).toLocaleString('id-ID')}
                                </span>
                            ))}
                        </div>
                        <Table>
                            <Table.Thead>
                                <tr>
                                    <Table.Th>{t('pricingRules.ruleName')}</Table.Th>
                                    <Table.Th>{t('common.labels.type')}</Table.Th>
                                    <Table.Th>{t('common.labels.status')}</Table.Th>
                                    <Table.Th>{t('reports.period')}</Table.Th>
                                </tr>
                            </Table.Thead>
                            <Table.Tbody>
                                {[...promoActiveRules, ...promoScheduledRules].slice(0, 8).length >
                                0 ? (
                                    [...promoActiveRules, ...promoScheduledRules]
                                        .slice(0, 8)
                                        .map((item) => {
                                            const status =
                                                promoStatusConfig(t)[item.status_label] ??
                                                promoStatusConfig(t).inactive;

                                            return (
                                                <tr key={`${item.status_label}-${item.id}`}>
                                                    <Table.Td>
                                                        <div>
                                                            <p className="font-semibold text-slate-900 dark:text-slate-100">
                                                                {item.name}
                                                            </p>
                                                            <p className="text-xs text-slate-500 dark:text-slate-400">
                                                                {item.product_title ||
                                                                    item.category_name ||
                                                                    item.target_type}
                                                            </p>
                                                        </div>
                                                    </Table.Td>
                                                    <Table.Td>
                                                        {promoKindLabel(t)[item.kind] ?? item.kind}
                                                    </Table.Td>
                                                    <Table.Td>
                                                        <span
                                                            className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${status.className}`}
                                                        >
                                                            {status.label}
                                                        </span>
                                                    </Table.Td>
                                                    <Table.Td>
                                                        <div className="text-sm text-slate-600 dark:text-slate-300">
                                                            <div>
                                                                {formatDateTime(item.starts_at)}
                                                            </div>
                                                            <div>
                                                                {formatDateTime(item.ends_at)}
                                                            </div>
                                                        </div>
                                                    </Table.Td>
                                                </tr>
                                            );
                                        })
                                ) : (
                                    <Table.Empty colSpan={4} message={t('reports.empty.promo')} />
                                )}
                            </Table.Tbody>
                        </Table>
                        <div className="mt-4 space-y-2">
                            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                                {t('reports.insights.recentPromoAudit')}
                            </h3>
                            {promoRecentAudits.length > 0 ? (
                                promoRecentAudits.map((audit) => (
                                    <div
                                        key={audit.id}
                                        className="rounded-2xl bg-slate-50 p-3 text-sm dark:bg-slate-800/60"
                                    >
                                        <p className="font-medium text-slate-800 dark:text-slate-100">
                                            {audit.description}
                                        </p>
                                        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                                            {audit.event} • {formatDateTime(audit.created_at)}
                                        </p>
                                    </div>
                                ))
                            ) : (
                                <p className="text-sm text-slate-500 dark:text-slate-400">
                                    {t('reports.insights.noRecentPromoAudit')}
                                </p>
                            )}
                        </div>
                    </Table.Card>

                    <Table.Card title={t('reports.loyaltySummary')}>
                        <div className="mb-4 grid gap-3 md:grid-cols-2">
                            <div className="rounded-2xl bg-slate-50 p-4 dark:bg-slate-800/60">
                                <p className="text-sm text-slate-500 dark:text-slate-400">
                                    {t('reports.insights.members.total')}
                                </p>
                                <p className="mt-2 text-xl font-semibold text-slate-900 dark:text-white">
                                    {(loyaltySummary.total_members ?? 0).toLocaleString('id-ID')}
                                </p>
                            </div>
                            <div className="rounded-2xl bg-slate-50 p-4 dark:bg-slate-800/60">
                                <p className="text-sm text-slate-500 dark:text-slate-400">
                                    {t('reports.insights.members.pointsBalance')}
                                </p>
                                <p className="mt-2 text-xl font-semibold text-slate-900 dark:text-white">
                                    {(loyaltySummary.points_balance_total ?? 0).toLocaleString(
                                        'id-ID'
                                    )}
                                </p>
                            </div>
                            <div className="rounded-2xl bg-slate-50 p-4 dark:bg-slate-800/60">
                                <p className="text-sm text-slate-500 dark:text-slate-400">
                                    {t('reports.insights.members.pointsEarned')}
                                </p>
                                <p className="mt-2 text-xl font-semibold text-slate-900 dark:text-white">
                                    {(loyaltySummary.points_earned ?? 0).toLocaleString('id-ID')}
                                </p>
                            </div>
                            <div className="rounded-2xl bg-slate-50 p-4 dark:bg-slate-800/60">
                                <p className="text-sm text-slate-500 dark:text-slate-400">
                                    {t('reports.insights.members.pointsRedeemed')}
                                </p>
                                <p className="mt-2 text-xl font-semibold text-slate-900 dark:text-white">
                                    {(loyaltySummary.points_redeemed ?? 0).toLocaleString('id-ID')}
                                </p>
                            </div>
                        </div>
                        <div className="mb-4 flex flex-wrap gap-2">
                            {Object.entries(loyaltySummary.tier_distribution || {}).map(
                                ([tier, count]) => (
                                    <span
                                        key={tier}
                                        className="inline-flex rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-300"
                                    >
                                        {tier.toUpperCase()}:{' '}
                                        {Number(count).toLocaleString('id-ID')}
                                    </span>
                                )
                            )}
                        </div>
                        <div className="mb-4 grid gap-3 md:grid-cols-3">
                            <div className="rounded-2xl bg-slate-50 p-4 dark:bg-slate-800/60">
                                <p className="text-sm text-slate-500 dark:text-slate-400">
                                    {t('vouchers.activeVouchers')}
                                </p>
                                <p className="mt-2 text-xl font-semibold text-slate-900 dark:text-white">
                                    {(loyaltySummary.voucher_summary?.active ?? 0).toLocaleString(
                                        'id-ID'
                                    )}
                                </p>
                            </div>
                            <div className="rounded-2xl bg-slate-50 p-4 dark:bg-slate-800/60">
                                <p className="text-sm text-slate-500 dark:text-slate-400">
                                    {t('reports.insights.vouchers.used')}
                                </p>
                                <p className="mt-2 text-xl font-semibold text-slate-900 dark:text-white">
                                    {(loyaltySummary.voucher_summary?.used ?? 0).toLocaleString(
                                        'id-ID'
                                    )}
                                </p>
                            </div>
                            <div className="rounded-2xl bg-slate-50 p-4 dark:bg-slate-800/60">
                                <p className="text-sm text-slate-500 dark:text-slate-400">
                                    {t('reports.insights.vouchers.value')}
                                </p>
                                <p className="mt-2 text-xl font-semibold text-slate-900 dark:text-white">
                                    {formatCurrency(loyaltySummary.voucher_discount_total ?? 0)}
                                </p>
                            </div>
                        </div>
                        <Table>
                            <Table.Thead>
                                <tr>
                                    <Table.Th>{t('members.title')}</Table.Th>
                                    <Table.Th>{t('members.loyaltyTier')}</Table.Th>
                                    <Table.Th className="text-right">
                                        {t('members.points')}
                                    </Table.Th>
                                    <Table.Th className="text-right">
                                        {t('members.totalSpent')}
                                    </Table.Th>
                                </tr>
                            </Table.Thead>
                            <Table.Tbody>
                                {loyaltyTopMembers.length > 0 ? (
                                    loyaltyTopMembers.map((member) => (
                                        <tr key={member.id}>
                                            <Table.Td>{member.name}</Table.Td>
                                            <Table.Td>
                                                {(member.loyalty_tier || '-')
                                                    .replace('_', ' ')
                                                    .toUpperCase()}
                                            </Table.Td>
                                            <Table.Td className="text-right">
                                                {member.loyalty_points.toLocaleString('id-ID')}
                                            </Table.Td>
                                            <Table.Td className="text-right">
                                                {formatCurrency(member.loyalty_total_spent)}
                                            </Table.Td>
                                        </tr>
                                    ))
                                ) : (
                                    <Table.Empty colSpan={4} message={t('reports.empty.loyalty')} />
                                )}
                            </Table.Tbody>
                        </Table>
                    </Table.Card>
                </div>

                <Table.Card title={t('reports.crmSnapshot')}>
                    <div className="mb-4 grid gap-3 md:grid-cols-4">
                        <div className="rounded-2xl bg-slate-50 p-4 dark:bg-slate-800/60">
                            <p className="text-sm text-slate-500 dark:text-slate-400">
                                {t('reports.insights.crm.activeSegments')}
                            </p>
                            <p className="mt-2 text-xl font-semibold text-slate-900 dark:text-white">
                                {(crmSummary.segments_active ?? 0).toLocaleString('id-ID')}
                            </p>
                        </div>
                        <div className="rounded-2xl bg-slate-50 p-4 dark:bg-slate-800/60">
                            <p className="text-sm text-slate-500 dark:text-slate-400">
                                {t('reports.insights.crm.campaigns')}
                            </p>
                            <p className="mt-2 text-xl font-semibold text-slate-900 dark:text-white">
                                {(
                                    (crmSummary.campaigns_draft ?? 0) +
                                    (crmSummary.campaigns_ready ?? 0)
                                ).toLocaleString('id-ID')}
                            </p>
                        </div>
                        <div className="rounded-2xl bg-slate-50 p-4 dark:bg-slate-800/60">
                            <p className="text-sm text-slate-500 dark:text-slate-400">
                                {t('reports.insights.crm.queueReady')}
                            </p>
                            <p className="mt-2 text-xl font-semibold text-slate-900 dark:text-white">
                                {(crmSummary.queue_ready_to_send ?? 0).toLocaleString('id-ID')}
                            </p>
                        </div>
                        <div className="rounded-2xl bg-slate-50 p-4 dark:bg-slate-800/60">
                            <p className="text-sm text-slate-500 dark:text-slate-400">
                                {t('reports.insights.crm.queueSent')}
                            </p>
                            <p className="mt-2 text-xl font-semibold text-slate-900 dark:text-white">
                                {(crmSummary.queue_sent ?? 0).toLocaleString('id-ID')}
                            </p>
                        </div>
                    </div>
                    <div className="mb-4 flex flex-wrap gap-2">
                        <span className="inline-flex rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                            Manual Segment:{' '}
                            {Number(crmSummary.segments_manual ?? 0).toLocaleString('id-ID')}
                        </span>
                        <span className="inline-flex rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                            Auto Segment:{' '}
                            {Number(crmSummary.segments_auto ?? 0).toLocaleString('id-ID')}
                        </span>
                        <span className="inline-flex rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                            Memberships:{' '}
                            {Number(crmSummary.memberships_total ?? 0).toLocaleString('id-ID')}
                        </span>
                        <span className="inline-flex rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                            Campaign Processed:{' '}
                            {Number(crmSummary.campaigns_processed ?? 0).toLocaleString('id-ID')}
                        </span>
                    </div>
                    <Table>
                        <Table.Thead>
                            <tr>
                                <Table.Th>{t('campaigns.title')}</Table.Th>
                                <Table.Th>{t('common.labels.type')}</Table.Th>
                                <Table.Th>{t('common.labels.status')}</Table.Th>
                                <Table.Th className="text-right">{t('campaigns.target')}</Table.Th>
                                <Table.Th>{t('reports.processed')}</Table.Th>
                            </tr>
                        </Table.Thead>
                        <Table.Tbody>
                            {crmRecentCampaigns.length > 0 ? (
                                crmRecentCampaigns.map((campaign) => (
                                    <tr key={campaign.id}>
                                        <Table.Td>{campaign.name}</Table.Td>
                                        <Table.Td>
                                            {crmCampaignTypeLabel(t)[campaign.type] ??
                                                campaign.type}
                                        </Table.Td>
                                        <Table.Td>{campaign.status}</Table.Td>
                                        <Table.Td className="text-right">
                                            {campaign.logs_count}
                                        </Table.Td>
                                        <Table.Td>
                                            {formatDateTime(
                                                campaign.processed_at || campaign.created_at
                                            )}
                                        </Table.Td>
                                    </tr>
                                ))
                            ) : (
                                <Table.Empty colSpan={5} message={t('reports.empty.crm')} />
                            )}
                        </Table.Tbody>
                    </Table>
                </Table.Card>
            </div>
        </>
    );
}

Insights.layout = (page) => <DashboardLayout children={page} />;
