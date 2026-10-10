import { useTranslation } from 'react-i18next';
import { Link } from '@inertiajs/react';
import { IconStar, IconShoppingCart } from '@tabler/icons-react';

export default function ProductCard({ product, cartCount = 0 }) {
    const { t } = useTranslation();

    const formatPrice = (price) =>
        new Intl.NumberFormat('id-ID', {
            style: 'currency',
            currency: 'IDR',
            minimumFractionDigits: 0,
        }).format(price);

    const renderStars = (rating) => {
        const stars = [];
        for (let i = 1; i <= 5; i++) {
            stars.push(
                <IconStar
                    key={i}
                    className={`h-4 w-4 ${
                        i <= rating
                            ? 'fill-amber-400 text-amber-400'
                            : 'text-slate-300 dark:text-slate-600'
                    }`}
                />
            );
        }
        return stars;
    };

    const rating = product.reviews_avg_rating ? Math.round(product.reviews_avg_rating) : 0;
    const outOfStock = (product.stock ?? 0) <= 0;

    return (
        <div
            className={`group relative flex h-full flex-col overflow-hidden rounded-xl border bg-white shadow-sm transition-shadow hover:shadow-lg dark:bg-slate-800 ${
                outOfStock
                    ? 'border-slate-200 opacity-80 dark:border-slate-700'
                    : 'border-slate-200 dark:border-slate-700'
            }`}
        >
            {/* Product Image */}
            <Link href={route('store.product', product.id)} className="pointer-events-auto">
                <div className="relative aspect-square overflow-hidden bg-slate-100 dark:bg-slate-900">
                    {product.image ? (
                        <img
                            src={product.image}
                            alt={product.title}
                            className={`h-full w-full object-cover transition-transform duration-300 ${
                                outOfStock ? '' : 'group-hover:scale-105'
                            }`}
                        />
                    ) : (
                        <div className="flex h-full w-full items-center justify-center text-slate-400">
                            <IconShoppingCart className="h-16 w-16" />
                        </div>
                    )}

                    {outOfStock && (
                        <span className="absolute inset-0 flex items-center justify-center bg-slate-900/50 text-sm font-semibold uppercase tracking-wide text-white">
                            {t('store.product.soldOut')}
                        </span>
                    )}
                </div>
            </Link>

            {/* Product Info */}
            <div className="flex flex-1 flex-col p-4">
                <Link href={route('store.product', product.id)}>
                    <h3 className="mb-1 line-clamp-2 font-semibold text-slate-900 group-hover:text-primary-600 dark:text-white dark:group-hover:text-primary-400">
                        {product.title}
                    </h3>
                </Link>

                {product.category && (
                    <p className="mb-2 text-sm text-slate-500 dark:text-slate-400">
                        {product.category.name}
                    </p>
                )}

                {/* Rating */}
                <div className="mb-2 flex items-center gap-2">
                    <div className="flex">{renderStars(rating)}</div>
                    <span className="text-sm text-slate-500 dark:text-slate-400">
                        ({product.reviews_count || 0})
                    </span>
                </div>

                {/* Sold count */}
                <p className="mb-3 text-sm text-slate-500 dark:text-slate-400">
                    {t('store.product.sold', { count: product.sold_count || 0 })}
                </p>

                <div className="mt-auto flex items-center justify-between">
                    <p className="text-lg font-bold text-primary-600 dark:text-primary-400">
                        {formatPrice(product.sell_price)}
                    </p>

                    {outOfStock ? (
                        <span className="rounded-lg bg-slate-100 px-3 py-2 text-xs font-medium text-slate-400 dark:bg-slate-700 dark:text-slate-500">
                            {t('store.product.soldOutBadge')}
                        </span>
                    ) : (
                        <Link
                            href={route('store.cart.add')}
                            as="button"
                            method="post"
                            data={{ product_id: product.id, qty: 1 }}
                            preserveScroll
                            className="flex items-center gap-1.5 rounded-lg bg-primary-600 px-3 py-2 text-xs font-semibold text-white transition-colors hover:bg-primary-700"
                        >
                            <IconShoppingCart className="h-4 w-4" />
                            {t('store.product.addToCart')}
                        </Link>
                    )}
                </div>
            </div>
        </div>
    );
}
