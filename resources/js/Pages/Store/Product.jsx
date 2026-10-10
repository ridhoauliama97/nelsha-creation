import { useTranslation } from 'react-i18next';
import { Head, Link, router, usePage } from '@inertiajs/react';
import PublicLayout from '@/Layouts/PublicLayout';
import ProductCard from '@/Components/Store/ProductCard';
import ReviewList from '@/Components/Store/ReviewList';
import ReviewForm from '@/Components/Store/ReviewForm';
import { IconStar, IconShoppingCart, IconTruck } from '@tabler/icons-react';
import { useState } from 'react';

export default function StoreProduct() {
    const { t } = useTranslation();
    const {
        product,
        reviews,
        relatedProducts,
        canReview,
        userReview,
        averageRating,
        reviewCount,
        auth,
        cartCount,
    } = usePage().props;

    const [qty, setQty] = useState(1);
    const [persistentAdded, setPersistentAdded] = useState(false);

    const formatPrice = (price) => {
        return new Intl.NumberFormat('id-ID', {
            style: 'currency',
            currency: 'IDR',
            minimumFractionDigits: 0,
        }).format(price);
    };

    const renderStars = (rating) => {
        const stars = [];
        for (let i = 1; i <= 5; i++) {
            stars.push(
                <IconStar
                    key={i}
                    className={`h-5 w-5 ${
                        i <= rating
                            ? 'fill-amber-400 text-amber-400'
                            : 'text-slate-300 dark:text-slate-600'
                    }`}
                />
            );
        }
        return stars;
    };

    const handleAddToCart = () => {
        router.post(
            route('store.cart.add'),
            {
                product_id: product.id,
                qty,
            },
            {
                preserveScroll: true,
                onSuccess: () => {
                    setPersistentAdded(true);
                    router.reload({ only: ['cartCount'] });
                },
            }
        );
    };

    const rating = Math.round(averageRating || 0);

    return (
        <PublicLayout active="/toko">
            <Head title={product.title} />

            <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
                {/* Breadcrumb */}
                <nav className="mb-6 flex items-center gap-2 text-sm text-slate-500 dark:text-slate-400">
                    <Link
                        href={route('store.index')}
                        className="hover:text-primary-600 dark:hover:text-primary-400"
                    >
                        {t('store.breadcrumb.home')}
                    </Link>
                    <span>/</span>
                    <span className="text-slate-900 dark:text-white">{product.title}</span>
                </nav>

                {/* Product Detail */}
                <div className="mb-12 grid grid-cols-1 gap-8 lg:grid-cols-2">
                    {/* Product Image */}
                    <div className="aspect-square overflow-hidden rounded-xl bg-slate-100 dark:bg-slate-900">
                        {product.image ? (
                            <img
                                src={product.image}
                                alt={product.title}
                                className="h-full w-full object-cover"
                            />
                        ) : (
                            <div className="flex h-full w-full items-center justify-center text-slate-400">
                                <IconShoppingCart className="h-32 w-32" />
                            </div>
                        )}
                    </div>

                    {/* Product Info */}
                    <div>
                        {product.category && (
                            <p className="mb-2 text-sm text-slate-500 dark:text-slate-400">
                                {product.category.name}
                            </p>
                        )}

                        <h1 className="mb-4 text-3xl font-bold text-slate-900 dark:text-white">
                            {product.title}
                        </h1>

                        {/* Rating */}
                        <div className="mb-4 flex items-center gap-3">
                            <div className="flex">{renderStars(rating)}</div>
                            <span className="text-slate-600 dark:text-slate-300">
                                {averageRating ? averageRating.toFixed(1) : '0'} ({reviewCount}{' '}
                                {t('store.product.reviews')})
                            </span>
                        </div>

                        {/* Sold count */}
                        <p className="mb-4 text-slate-600 dark:text-slate-300">
                            {t('store.product.sold', { count: product.sold_count || 0 })}
                            {product.stock > 0 && (
                                <span className="ml-2 text-slate-400">
                                    · {t('store.product.inStock', { stock: product.stock })}
                                </span>
                            )}
                        </p>

                        {/* Price */}
                        <p className="mb-6 text-3xl font-bold text-primary-600 dark:text-primary-400">
                            {formatPrice(product.sell_price)}
                        </p>

                        {/* Description */}
                        <div className="prose dark:prose-invert mb-6">
                            <p className="text-slate-600 dark:text-slate-300">
                                {product.description || t('store.product.noDescription')}
                            </p>
                        </div>

                        {/* Shipping Info */}
                        <div className="mb-6 flex items-center gap-2 text-sm text-slate-500 dark:text-slate-400">
                            <IconTruck className="h-5 w-5" />
                            <span>{t('store.product.shippingInfo')}</span>
                        </div>

                        {/* Add to Cart */}
                        {product.stock <= 0 ? (
                            <div className="rounded-lg bg-slate-50 p-4 text-center dark:bg-slate-800">
                                <p className="mb-2 font-medium text-slate-700 dark:text-slate-200">
                                    {t('store.product.soldOut')}
                                </p>
                                <p className="text-sm text-slate-500 dark:text-slate-400">
                                    {t('store.product.soldOutHint')}
                                </p>
                            </div>
                        ) : auth?.user ? (
                            <div className="flex items-center gap-4">
                                <div className="flex items-center rounded-lg border border-slate-200 dark:border-slate-700">
                                    <button
                                        onClick={() => setQty(Math.max(1, qty - 1))}
                                        className="px-4 py-2 text-slate-600 hover:bg-slate-50 dark:text-slate-300 dark:hover:bg-slate-800"
                                    >
                                        -
                                    </button>
                                    <span className="min-w-[3rem] px-4 py-2 text-center text-slate-900 dark:text-white">
                                        {qty}
                                    </span>
                                    <button
                                        onClick={() => setQty(Math.min(product.stock, qty + 1))}
                                        className="px-4 py-2 text-slate-600 hover:bg-slate-50 dark:text-slate-300 dark:hover:bg-slate-800"
                                    >
                                        +
                                    </button>
                                </div>
                                <button
                                    onClick={handleAddToCart}
                                    className="flex flex-1 items-center justify-center gap-2 rounded-lg bg-primary-600 px-6 py-3 text-white transition-colors hover:bg-primary-700"
                                >
                                    <IconShoppingCart className="h-5 w-5" />
                                    {t('store.product.addToCart')}
                                </button>
                                {persistentAdded && (
                                    <Link
                                        href={route('store.cart.index')}
                                        className="flex items-center gap-2 rounded-lg border border-primary-200 bg-primary-50 px-4 py-3 text-sm font-medium text-primary-700 hover:bg-primary-100 dark:border-primary-800 dark:bg-primary-900/30 dark:text-primary-300"
                                    >
                                        {t('store.nav.cart')}
                                        {cartCount > 0 && ` (${cartCount})`}
                                    </Link>
                                )}
                            </div>
                        ) : (
                            <div className="rounded-lg bg-slate-50 p-4 text-center dark:bg-slate-800">
                                <p className="mb-3 text-slate-600 dark:text-slate-300">
                                    {t('store.product.loginToBuy')}
                                </p>
                                <Link
                                    href={route('login')}
                                    className="inline-flex items-center gap-2 rounded-lg bg-primary-600 px-6 py-3 text-white hover:bg-primary-700"
                                >
                                    {t('store.nav.login')}
                                </Link>
                            </div>
                        )}
                    </div>
                </div>

                {/* Reviews Section */}
                <section className="mb-12">
                    <h2 className="mb-6 text-2xl font-bold text-slate-900 dark:text-white">
                        {t('store.reviews.title')}
                    </h2>

                    {/* Review Form */}
                    {canReview && (
                        <div className="mb-8">
                            <ReviewForm productId={product.id} />
                        </div>
                    )}

                    {/* User's existing review */}
                    {userReview && (
                        <div className="mb-8">
                            <h3 className="mb-4 text-lg font-semibold text-slate-900 dark:text-white">
                                {t('store.reviews.yourReview')}
                            </h3>
                            <ReviewList reviews={[userReview]} />
                        </div>
                    )}

                    {/* All Reviews */}
                    {reviews.data.length > 0 ? (
                        <ReviewList reviews={reviews.data} />
                    ) : (
                        <p className="py-8 text-center text-slate-500 dark:text-slate-400">
                            {t('store.reviews.noReviews')}
                        </p>
                    )}

                    {/* Reviews Pagination */}
                    {reviews.links && (
                        <div className="mt-8 flex justify-center">
                            <nav className="flex items-center gap-2">
                                {reviews.links.map((link, idx) => (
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
                </section>

                {/* Related Products */}
                {relatedProducts.length > 0 && (
                    <section>
                        <h2 className="mb-6 text-2xl font-bold text-slate-900 dark:text-white">
                            {t('store.related.title')}
                        </h2>
                        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
                            {relatedProducts.map((relProduct) => (
                                <ProductCard key={relProduct.id} product={relProduct} />
                            ))}
                        </div>
                    </section>
                )}
            </div>
        </PublicLayout>
    );
}
