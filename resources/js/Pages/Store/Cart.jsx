import { useTranslation } from 'react-i18next';
import { Head, Link, router, usePage } from '@inertiajs/react';
import PublicLayout from '@/Layouts/PublicLayout';
import {
    IconTrash,
    IconShoppingCart,
    IconChevronRight,
    IconAlertTriangle,
} from '@tabler/icons-react';

export default function StoreCart() {
    const { t } = useTranslation();
    const { cartItems, subtotal } = usePage().props;

    const formatPrice = (price) =>
        new Intl.NumberFormat('id-ID', {
            style: 'currency',
            currency: 'IDR',
            minimumFractionDigits: 0,
        }).format(price);

    const changeQty = (productId, qty) => {
        if (qty < 0) return;
        router.patch(
            route('store.cart.update'),
            {
                product_id: productId,
                qty,
            },
            { preserveScroll: true }
        );
    };

    const removeItem = (productId) => {
        router.delete(route('store.cart.remove', productId), { preserveScroll: true });
    };

    const clearCart = () => {
        router.delete(route('store.cart.clear'));
    };

    const overStock = cartItems.filter((item) => item.exceeds_stock);

    return (
        <PublicLayout active="/toko">
            <Head title={t('store.cart.pageTitle')} />

            <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
                <nav className="mb-6 flex items-center gap-2 text-sm text-slate-500 dark:text-slate-400">
                    <Link
                        href={route('store.index')}
                        className="hover:text-primary-600 dark:hover:text-primary-400"
                    >
                        {t('store.breadcrumb.home')}
                    </Link>
                    <span>/</span>
                    <span className="text-slate-900 dark:text-white">
                        {t('store.cart.pageTitle')}
                    </span>
                </nav>

                <h1 className="mb-8 text-3xl font-bold text-slate-900 dark:text-white">
                    {t('store.cart.pageTitle')}
                </h1>

                {cartItems.length > 0 ? (
                    <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
                        <div className="space-y-4 lg:col-span-2">
                            {overStock.length > 0 && (
                                <div className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 dark:border-amber-800 dark:bg-amber-900/20">
                                    <IconAlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-warning-600" />
                                    <p className="text-sm text-amber-700 dark:text-amber-300">
                                        {t('store.cart.overStockHint')}
                                    </p>
                                </div>
                            )}

                            {cartItems.map((item) => (
                                <div
                                    key={item.product_id}
                                    className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-700 dark:bg-slate-800 sm:flex-row sm:items-center"
                                >
                                    <Link
                                        href={route('store.product', item.product_id)}
                                        className="h-20 w-20 shrink-0 overflow-hidden rounded-lg bg-slate-100 dark:bg-slate-900"
                                    >
                                        {item.image ? (
                                            <img
                                                src={item.image}
                                                alt={item.title}
                                                className="h-full w-full object-cover"
                                                loading="lazy"
                                            />
                                        ) : (
                                            <div className="flex h-full w-full items-center justify-center text-slate-400">
                                                <IconShoppingCart className="h-8 w-8" />
                                            </div>
                                        )}
                                    </Link>

                                    <div className="min-w-0 flex-1">
                                        <Link
                                            href={route('store.product', item.product_id)}
                                            className="font-medium text-slate-900 hover:text-primary-600 dark:text-white dark:hover:text-primary-400"
                                        >
                                            {item.title}
                                        </Link>
                                        <p className="text-sm text-slate-500 dark:text-slate-400">
                                            {formatPrice(item.price)}
                                        </p>
                                        {item.exceeds_stock && (
                                            <p className="mt-1 text-xs text-warning-600 dark:text-warning-400">
                                                {t('store.cart.exceedsStock', {
                                                    stock: item.stock,
                                                })}
                                            </p>
                                        )}
                                    </div>

                                    <div className="flex items-center rounded-lg border border-slate-200 dark:border-slate-700">
                                        <button
                                            type="button"
                                            onClick={() => changeQty(item.product_id, item.qty - 1)}
                                            className="px-3 py-2 text-slate-600 hover:bg-slate-50 dark:text-slate-300 dark:hover:bg-slate-700"
                                            aria-label={t('store.cart.decrease')}
                                        >
                                            −
                                        </button>
                                        <span className="min-w-[3rem] px-2 text-center text-slate-900 dark:text-white">
                                            {item.qty}
                                        </span>
                                        <button
                                            type="button"
                                            onClick={() => changeQty(item.product_id, item.qty + 1)}
                                            className="px-3 py-2 text-slate-600 hover:bg-slate-50 dark:text-slate-300 dark:hover:bg-slate-700"
                                            aria-label={t('store.cart.increase')}
                                        >
                                            +
                                        </button>
                                    </div>

                                    <div className="w-24 text-right font-semibold text-slate-900 dark:text-white">
                                        {formatPrice(item.line_total)}
                                    </div>

                                    <button
                                        type="button"
                                        onClick={() => removeItem(item.product_id)}
                                        className="rounded-lg p-2 text-slate-400 transition-colors hover:bg-danger-50 hover:text-danger-600 dark:hover:bg-danger-900/40"
                                        aria-label={t('store.cart.remove')}
                                    >
                                        <IconTrash className="h-5 w-5" />
                                    </button>
                                </div>
                            ))}

                            <button
                                type="button"
                                onClick={clearCart}
                                className="mt-2 text-sm text-slate-500 underline-offset-4 hover:text-danger-600 hover:underline dark:text-slate-400"
                            >
                                {t('store.cart.clearAll')}
                            </button>
                        </div>

                        <div className="lg:col-span-1">
                            <div className="sticky top-24 rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-700 dark:bg-slate-800">
                                <div className="mb-4 flex justify-between text-lg font-bold text-slate-900 dark:text-white">
                                    <span>{t('store.checkout.total')}</span>
                                    <span>{formatPrice(subtotal)}</span>
                                </div>

                                <Link
                                    href={route('store.checkout')}
                                    className="flex w-full items-center justify-center gap-2 rounded-lg bg-primary-600 px-6 py-3 text-white transition-colors hover:bg-primary-700"
                                >
                                    {t('store.cart.toCheckout')}
                                    <IconChevronRight className="h-5 w-5" />
                                </Link>

                                <Link
                                    href={route('store.index')}
                                    className="mt-3 block text-center text-sm text-slate-500 hover:underline dark:text-slate-400"
                                >
                                    {t('store.checkout.continueShopping')}
                                </Link>
                            </div>
                        </div>
                    </div>
                ) : (
                    <div className="py-16 text-center">
                        <IconShoppingCart className="mx-auto mb-4 h-16 w-16 text-slate-300 dark:text-slate-600" />
                        <p className="mb-4 text-lg text-slate-500 dark:text-slate-400">
                            {t('store.cart.empty')}
                        </p>
                        <Link
                            href={route('store.index')}
                            className="inline-flex items-center gap-2 rounded-lg bg-primary-600 px-6 py-3 text-white hover:bg-primary-700"
                        >
                            {t('store.orders.startShopping')}
                        </Link>
                    </div>
                )}
            </div>
        </PublicLayout>
    );
}
