import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Head, Link, router, usePage } from '@inertiajs/react';
import DashboardLayout from '@/Layouts/DashboardLayout';
import { IconArrowLeft, IconTrash } from '@tabler/icons-react';
import toast from 'react-hot-toast';
import { formatNumber } from '@/Utils/format';

export default function PriceListItems({ priceList, products }) {
    const { t } = useTranslation();
    const { flash } = usePage().props;
    const [search, setSearch] = useState('');

    // Was called during render, which is a side effect in the render body: it fires
    // on every re-render and twice under StrictMode. An effect keyed on the flash
    // message fires once per new message instead.
    useEffect(() => {
        if (flash?.success) toast.success(flash.success);
    }, [flash?.success]);

    const filtered = products.filter(
        (p) =>
            p.title.toLowerCase().includes(search.toLowerCase()) || (p.sku || '').includes(search)
    );
    const existingProductIds = priceList.items.map((i) => i.product_id);

    const addPrice = (product) => {
        const price = prompt(
            t('priceLists.items.pricePrompt', { title: product.title }),
            String(product.sell_price)
        );
        if (price === null) return;
        router.post(route('price-lists.items.update', priceList.id), {
            product_id: product.id,
            price: parseInt(price),
        });
    };

    const removeItem = (item) => {
        if (!confirm(t('priceLists.items.removeConfirm', { title: item.product?.title }))) return;
        router.delete(route('price-lists.items.destroy', [priceList.id, item.product_id]));
    };

    return (
        <>
            <Head title={t('priceLists.items.headTitle', { name: priceList.name })} />
            <div className="space-y-6">
                <div className="flex items-center gap-4">
                    <Link
                        href={route('price-lists.index')}
                        title={t('common.buttons.back')}
                        aria-label={t('common.buttons.back')}
                        className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"
                    >
                        <IconArrowLeft size={20} />
                    </Link>
                    <div>
                        <h1 className="text-2xl font-bold">{priceList.name}</h1>
                        <p className="text-sm text-slate-500">
                            {t('priceLists.items.productCount', {
                                count: priceList.items.length,
                            })}
                        </p>
                    </div>
                </div>

                <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
                    <h3 className="mb-3 font-semibold">{t('priceLists.items.addPrice')}</h3>
                    <input
                        type="search"
                        aria-label={t('priceLists.items.searchPlaceholder')}
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        placeholder={t('priceLists.items.searchPlaceholder')}
                        className="mb-3 h-11 w-full rounded-xl border border-slate-200 bg-white px-4 text-sm text-slate-800 placeholder-slate-400 transition-colors focus:border-primary-500 focus:ring-2 focus:ring-primary-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                    />
                    {search &&
                        filtered
                            .filter((p) => !existingProductIds.includes(p.id))
                            .slice(0, 10)
                            .map((p) => (
                                <button
                                    key={p.id}
                                    type="button"
                                    onClick={() => addPrice(p)}
                                    className="flex w-full items-center justify-between rounded-lg px-4 py-3 text-sm transition hover:bg-slate-50"
                                >
                                    <span>
                                        {p.title}{' '}
                                        <span className="text-slate-400">({p.sku || '-'})</span>
                                    </span>
                                    <span className="font-medium text-primary-500">
                                        {formatNumber(p.sell_price)}
                                    </span>
                                </button>
                            ))}
                </div>

                <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
                    {priceList.items.length > 0 ? (
                        <div className="divide-y">
                            {priceList.items.map((item) => (
                                <div key={item.id} className="flex items-center gap-4 p-4">
                                    <div className="flex-1">
                                        <p className="font-semibold">
                                            {item.product?.title || '-'}
                                        </p>
                                        <p className="text-sm text-slate-500">
                                            {item.product?.sku || '-'} •{' '}
                                            {t('priceLists.items.normalPrice', {
                                                amount: formatNumber(item.product?.sell_price),
                                            })}
                                        </p>
                                    </div>
                                    <span className="font-bold text-primary-600">
                                        {formatNumber(item.price)}
                                    </span>
                                    <button
                                        type="button"
                                        onClick={() => removeItem(item)}
                                        title={t('common.buttons.delete')}
                                        aria-label={t('common.buttons.delete')}
                                        className="rounded-lg p-2 text-danger-500 hover:bg-danger-50"
                                    >
                                        <IconTrash size={18} />
                                    </button>
                                </div>
                            ))}
                        </div>
                    ) : (
                        <div className="p-8 text-center text-slate-400">
                            {t('priceLists.items.empty')}
                        </div>
                    )}
                </div>
            </div>
        </>
    );
}

PriceListItems.layout = (page) => <DashboardLayout children={page} />;
