import { useTranslation } from 'react-i18next';
import { Head, Link, usePage } from '@inertiajs/react';
import PublicLayout from '@/Layouts/PublicLayout';
import { IconShoppingCart, IconArrowLeft, IconBuildingBank } from '@tabler/icons-react';
import { useForm } from '@inertiajs/react';

export default function StoreCheckout() {
    const { t } = useTranslation();
    const { cartItems, subtotal, banks, waNumber } = usePage().props;

    const { data, setData, post, processing, errors } = useForm({
        name: '',
        email: '',
        phone: '',
        address: '',
        bank_account_id: '',
        note: '',
    });

    const formatPrice = (price) => {
        return new Intl.NumberFormat('id-ID', {
            style: 'currency',
            currency: 'IDR',
            minimumFractionDigits: 0,
        }).format(price);
    };

    const handleSubmit = (e) => {
        e.preventDefault();
        post(route('store.checkout.store'), {
            preserveScroll: true,
        });
    };

    return (
        <PublicLayout active="/toko">
            <Head title={t('store.checkout.title')} />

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
                    <span className="text-slate-900 dark:text-white">
                        {t('store.checkout.title')}
                    </span>
                </nav>

                <h1 className="mb-8 text-3xl font-bold text-slate-900 dark:text-white">
                    {t('store.checkout.title')}
                </h1>

                <form onSubmit={handleSubmit}>
                    <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
                        {/* Checkout Form */}
                        <div className="space-y-6 lg:col-span-2">
                            {/* Personal Data */}
                            <div className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-700 dark:bg-slate-800">
                                <h2 className="mb-4 text-xl font-semibold text-slate-900 dark:text-white">
                                    {t('store.checkout.personalData')}
                                </h2>

                                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                                    <div>
                                        <label className="mb-1 block text-sm font-medium text-slate-700 dark:text-slate-300">
                                            {t('store.checkout.name')} *
                                        </label>
                                        <input
                                            type="text"
                                            value={data.name}
                                            onChange={(e) => setData('name', e.target.value)}
                                            className="w-full rounded-lg border border-slate-200 bg-white px-4 py-2 text-slate-900 focus:border-transparent focus:ring-2 focus:ring-primary-500 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                                            required
                                        />
                                        {errors.name && (
                                            <p className="mt-1 text-sm text-red-500">
                                                {errors.name}
                                            </p>
                                        )}
                                    </div>

                                    <div>
                                        <label className="mb-1 block text-sm font-medium text-slate-700 dark:text-slate-300">
                                            {t('store.checkout.email')} *
                                        </label>
                                        <input
                                            type="email"
                                            value={data.email}
                                            onChange={(e) => setData('email', e.target.value)}
                                            className="w-full rounded-lg border border-slate-200 bg-white px-4 py-2 text-slate-900 focus:border-transparent focus:ring-2 focus:ring-primary-500 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                                            required
                                        />
                                        {errors.email && (
                                            <p className="mt-1 text-sm text-red-500">
                                                {errors.email}
                                            </p>
                                        )}
                                    </div>

                                    <div>
                                        <label className="mb-1 block text-sm font-medium text-slate-700 dark:text-slate-300">
                                            {t('store.checkout.phone')} *
                                        </label>
                                        <input
                                            type="tel"
                                            value={data.phone}
                                            onChange={(e) => setData('phone', e.target.value)}
                                            className="w-full rounded-lg border border-slate-200 bg-white px-4 py-2 text-slate-900 focus:border-transparent focus:ring-2 focus:ring-primary-500 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                                            required
                                        />
                                        {errors.phone && (
                                            <p className="mt-1 text-sm text-red-500">
                                                {errors.phone}
                                            </p>
                                        )}
                                    </div>

                                    <div className="md:col-span-2">
                                        <label className="mb-1 block text-sm font-medium text-slate-700 dark:text-slate-300">
                                            {t('store.checkout.address')} *
                                        </label>
                                        <textarea
                                            value={data.address}
                                            onChange={(e) => setData('address', e.target.value)}
                                            rows={3}
                                            className="w-full rounded-lg border border-slate-200 bg-white px-4 py-2 text-slate-900 focus:border-transparent focus:ring-2 focus:ring-primary-500 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                                            required
                                        />
                                        {errors.address && (
                                            <p className="mt-1 text-sm text-red-500">
                                                {errors.address}
                                            </p>
                                        )}
                                    </div>
                                </div>
                            </div>

                            {/* Payment Method */}
                            <div className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-700 dark:bg-slate-800">
                                <h2 className="mb-4 text-xl font-semibold text-slate-900 dark:text-white">
                                    {t('store.checkout.paymentMethod')}
                                </h2>

                                <div className="space-y-3">
                                    {banks.map((bank) => (
                                        <label
                                            key={bank.id}
                                            className={`flex cursor-pointer items-center gap-4 rounded-lg border p-4 transition-colors ${
                                                data.bank_account_id == bank.id
                                                    ? 'border-primary-500 bg-primary-50 dark:bg-primary-900/20'
                                                    : 'border-slate-200 hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800'
                                            }`}
                                        >
                                            <input
                                                type="radio"
                                                name="bank_account_id"
                                                value={bank.id}
                                                checked={data.bank_account_id == bank.id}
                                                onChange={(e) =>
                                                    setData('bank_account_id', e.target.value)
                                                }
                                                className="h-4 w-4 text-primary-600"
                                                required
                                            />
                                            {bank.logo_url ? (
                                                <img
                                                    src={bank.logo_url}
                                                    alt={bank.bank_name}
                                                    className="h-10 w-10 object-contain"
                                                />
                                            ) : (
                                                <IconBuildingBank className="h-10 w-10 text-slate-400" />
                                            )}
                                            <div>
                                                <p className="font-semibold text-slate-900 dark:text-white">
                                                    {bank.bank_name}
                                                </p>
                                                <p className="text-sm text-slate-500 dark:text-slate-400">
                                                    {bank.account_number} - {bank.account_name}
                                                </p>
                                            </div>
                                        </label>
                                    ))}
                                </div>

                                {errors.bank_account_id && (
                                    <p className="mt-2 text-sm text-red-500">
                                        {errors.bank_account_id}
                                    </p>
                                )}
                            </div>

                            {/* Note */}
                            <div className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-700 dark:bg-slate-800">
                                <label className="mb-2 block text-sm font-medium text-slate-700 dark:text-slate-300">
                                    {t('store.checkout.note')}
                                </label>
                                <textarea
                                    value={data.note}
                                    onChange={(e) => setData('note', e.target.value)}
                                    rows={2}
                                    maxLength={500}
                                    className="w-full rounded-lg border border-slate-200 bg-white px-4 py-2 text-slate-900 focus:border-transparent focus:ring-2 focus:ring-primary-500 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                                    placeholder={t('store.checkout.notePlaceholder')}
                                />
                                {waNumber && (
                                    <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
                                        {t('store.checkout.paymentProofHint')}
                                    </p>
                                )}
                            </div>
                        </div>

                        {/* Order Summary */}
                        <div className="lg:col-span-1">
                            <div className="sticky top-24 rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-700 dark:bg-slate-800">
                                <h2 className="mb-4 text-xl font-semibold text-slate-900 dark:text-white">
                                    {t('store.checkout.orderSummary')}
                                </h2>

                                {/* Cart Items */}
                                <div className="mb-4 space-y-3">
                                    {cartItems.map((item) => (
                                        <div
                                            key={item.product_id}
                                            className="flex items-center gap-3"
                                        >
                                            <div className="h-12 w-12 flex-shrink-0 overflow-hidden rounded-lg bg-slate-100 dark:bg-slate-900">
                                                {item.image ? (
                                                    <img
                                                        src={item.image}
                                                        alt={item.title}
                                                        className="h-full w-full object-cover"
                                                    />
                                                ) : (
                                                    <div className="flex h-full w-full items-center justify-center text-slate-400">
                                                        <IconShoppingCart className="h-6 w-6" />
                                                    </div>
                                                )}
                                            </div>
                                            <div className="min-w-0 flex-1">
                                                <p className="truncate text-sm font-medium text-slate-900 dark:text-white">
                                                    {item.title}
                                                </p>
                                                <p className="text-sm text-slate-500 dark:text-slate-400">
                                                    {item.qty} x {formatPrice(item.price)}
                                                </p>
                                            </div>
                                            <p className="text-sm font-semibold text-slate-900 dark:text-white">
                                                {formatPrice(item.line_total)}
                                            </p>
                                        </div>
                                    ))}
                                </div>

                                <div className="mb-4 border-t border-slate-200 pt-4 dark:border-slate-700">
                                    <div className="flex justify-between text-lg font-bold text-slate-900 dark:text-white">
                                        <span>{t('store.checkout.total')}</span>
                                        <span>{formatPrice(subtotal)}</span>
                                    </div>
                                </div>

                                {/* Submit Button */}
                                <button
                                    type="submit"
                                    disabled={processing}
                                    className="flex w-full items-center justify-center gap-2 rounded-lg bg-primary-600 px-6 py-3 text-white hover:bg-primary-700 disabled:cursor-not-allowed disabled:opacity-50"
                                >
                                    {processing
                                        ? t('store.checkout.processing')
                                        : t('store.checkout.placeOrder')}
                                </button>

                                <Link
                                    href={route('store.index')}
                                    className="mt-3 flex items-center justify-center gap-2 text-sm text-slate-500 hover:text-primary-600 dark:text-slate-400 dark:hover:text-primary-400"
                                >
                                    <IconArrowLeft className="h-4 w-4" />
                                    {t('store.checkout.continueShopping')}
                                </Link>
                            </div>
                        </div>
                    </div>
                </form>
            </div>
        </PublicLayout>
    );
}
