import { useTranslation } from 'react-i18next';
import { Head, Link, router, usePage } from '@inertiajs/react';
import PublicLayout from '@/Layouts/PublicLayout';
import ProductCard from '@/Components/Store/ProductCard';
import { IconSearch, IconShoppingCart, IconFilter } from '@tabler/icons-react';
import { useState } from 'react';

export default function StoreIndex() {
    const { t } = useTranslation();
    const { products, categories, filters, cartCount, auth } = usePage().props;

    const [search, setSearch] = useState(filters.search || '');
    const [selectedCategory, setSelectedCategory] = useState(filters.category || '');
    const [sort, setSort] = useState(filters.sort || 'latest');

    const handleSearch = (e) => {
        e.preventDefault();
        router.get(
            route('store.index'),
            {
                search,
                category: selectedCategory,
                sort,
            },
            { preserveState: true }
        );
    };

    const handleFilter = () => {
        router.get(
            route('store.index'),
            {
                search,
                category: selectedCategory,
                sort,
            },
            { preserveState: true }
        );
    };

    return (
        <PublicLayout active="/toko">
            <Head title={t('store.title')} />

            {/* Hero Section */}
            <section className="bg-gradient-to-br from-primary-50 via-white to-accent-50 py-16 dark:from-slate-900 dark:via-slate-800 dark:to-slate-900">
                <div className="mx-auto max-w-7xl px-4 text-center sm:px-6 lg:px-8">
                    <h1 className="mb-4 text-4xl font-bold text-slate-900 dark:text-white md:text-5xl">
                        {t('store.hero.title')}
                    </h1>
                    <p className="mx-auto mb-8 max-w-2xl text-lg text-slate-600 dark:text-slate-300">
                        {t('store.hero.subtitle')}
                    </p>

                    {/* Search Bar */}
                    <form onSubmit={handleSearch} className="mx-auto max-w-2xl">
                        <div className="relative">
                            <IconSearch className="absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400" />
                            <input
                                type="text"
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                placeholder={t('store.search.placeholder')}
                                className="w-full rounded-xl border border-slate-200 bg-white py-4 pl-12 pr-4 text-slate-900 focus:border-transparent focus:ring-2 focus:ring-primary-500 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                            />
                        </div>
                    </form>
                </div>
            </section>

            {/* Filters & Products */}
            <section className="py-12">
                <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
                    {/* Filter Bar */}
                    <div className="mb-8 flex flex-wrap items-center gap-4">
                        <div className="flex items-center gap-2">
                            <IconFilter className="h-5 w-5 text-slate-500" />
                            <select
                                value={selectedCategory}
                                onChange={(e) => {
                                    setSelectedCategory(e.target.value);
                                    handleFilter();
                                }}
                                className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                            >
                                <option value="">{t('store.filter.allCategories')}</option>
                                {categories.map((cat) => (
                                    <option key={cat.id} value={cat.id}>
                                        {cat.name}
                                    </option>
                                ))}
                            </select>
                        </div>

                        <select
                            value={sort}
                            onChange={(e) => {
                                setSort(e.target.value);
                                handleFilter();
                            }}
                            className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                        >
                            <option value="latest">{t('store.sort.latest')}</option>
                            <option value="price_low">{t('store.sort.priceLow')}</option>
                            <option value="price_high">{t('store.sort.priceHigh')}</option>
                            <option value="best_selling">{t('store.sort.bestSelling')}</option>
                            <option value="top_rated">{t('store.sort.topRated')}</option>
                        </select>

                        <div className="ml-auto flex items-center gap-4">
                            <Link
                                href={route('store.cart.index')}
                                className="relative flex items-center gap-2 rounded-lg border border-slate-200 px-4 py-2 text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                            >
                                <IconShoppingCart className="h-5 w-5" />
                                {t('store.nav.cart')}
                                {cartCount > 0 && (
                                    <span className="absolute -right-2 -top-2 flex h-5 w-5 items-center justify-center rounded-full bg-primary-600 text-xs font-bold text-white">
                                        {cartCount}
                                    </span>
                                )}
                            </Link>
                            {auth?.user ? (
                                <Link
                                    href={route('store.orders')}
                                    className="flex items-center gap-2 rounded-lg border border-slate-200 px-4 py-2 text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                                >
                                    {t('store.nav.myOrders')}
                                </Link>
                            ) : (
                                <Link
                                    href={route('login')}
                                    className="flex items-center gap-2 rounded-lg border border-slate-200 px-4 py-2 text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                                >
                                    {t('store.nav.login')}
                                </Link>
                            )}
                        </div>
                    </div>

                    {/* Products Grid */}
                    {products.data.length > 0 ? (
                        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                            {products.data.map((product) => (
                                <ProductCard key={product.id} product={product} />
                            ))}
                        </div>
                    ) : (
                        <div className="py-16 text-center">
                            <p className="text-lg text-slate-500 dark:text-slate-400">
                                {t('store.empty.noProducts')}
                            </p>
                        </div>
                    )}

                    {/* Pagination */}
                    {products.links && (
                        <div className="mt-8 flex justify-center">
                            <nav className="flex items-center gap-2">
                                {products.links.map((link, idx) => (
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
            </section>
        </PublicLayout>
    );
}
