import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import DashboardLayout from '@/Layouts/DashboardLayout';
import { Head, Link, useForm } from '@inertiajs/react';
import Button from '@/Components/Dashboard/Button';
import Select from '@/Components/Dashboard/Select';
import {
    IconArrowLeft,
    IconPackage,
    IconPlus,
    IconTrash,
    IconShoppingCart,
} from '@tabler/icons-react';
import toast from 'react-hot-toast';

const formatCurrency = (value = 0) =>
    new Intl.NumberFormat('id-ID', {
        style: 'currency',
        currency: 'IDR',
        minimumFractionDigits: 0,
    }).format(value);

export default function Create({ suppliers, products, warehouses = [] }) {
    const { t } = useTranslation();
    const { data, setData, post, processing, errors } = useForm({
        supplier_id: '',
        warehouse_id: '',
        document_number: '',
        notes: '',
        items: [],
    });

    const [searchProduct, setSearchProduct] = useState('');
    const filteredProducts = products.filter(
        (p) =>
            p.title.toLowerCase().includes(searchProduct.toLowerCase()) ||
            (p.sku && p.sku.toLowerCase().includes(searchProduct.toLowerCase()))
    );

    const addItem = (product) => {
        if (data.items.some((i) => i.product_id === product.id)) {
            toast.error(t('supplierReturns.create.duplicateProduct'));
            return;
        }
        setData('items', [
            ...data.items,
            {
                product_id: product.id,
                product_title: product.title,
                product_sku: product.sku || '-',
                qty_ordered: 1,
                unit_price: Number(product.buy_price) || 0,
            },
        ]);
    };

    const removeItem = (index) => {
        setData(
            'items',
            data.items.filter((_, i) => i !== index)
        );
    };

    const updateItem = (index, key, value) => {
        const items = [...data.items];
        items[index] = {
            ...items[index],
            [key]: key === 'qty_ordered' ? parseInt(value) || 0 : Number(value) || 0,
        };
        setData('items', items);
    };

    const submit = (e) => {
        e.preventDefault();
        if (data.items.length === 0) {
            toast.error(t('supplierReturns.create.needAnItem'));
            return;
        }
        post(route('purchase-orders.store'), {
            onError: () => toast.error(t('purchaseOrders.submitFailed')),
        });
    };

    const total = data.items.reduce((sum, item) => sum + item.qty_ordered * item.unit_price, 0);

    return (
        <>
            <Head title={t('purchaseOrders.create.headTitle')} />
            <div className="mb-6">
                <Link
                    href={route('purchase-orders.index')}
                    className="mb-3 inline-flex items-center gap-2 text-sm text-slate-500 hover:text-primary-600"
                >
                    <IconArrowLeft size={16} />
                    {t('purchaseOrders.backToList')}
                </Link>
                <h1 className="flex items-center gap-2 text-2xl font-bold text-slate-900 dark:text-white">
                    <IconShoppingCart size={28} className="text-primary-500" />
                    {t('purchaseOrders.create.headTitle')}
                </h1>
            </div>

            <form onSubmit={submit} className="max-w-5xl">
                <div className="space-y-6">
                    <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
                        <h2 className="mb-4 text-lg font-semibold text-slate-900 dark:text-white">
                            {t('purchaseOrders.create.infoSection')}
                        </h2>
                        <div className="grid grid-cols-1 gap-4 md:grid-cols-4">
                            <div>
                                <label className="mb-1 block text-sm font-semibold text-slate-700 dark:text-slate-200">
                                    {t('suppliers.title')}
                                </label>
                                <Select
                                    value={data.supplier_id}
                                    onChange={(value) => setData('supplier_id', value)}
                                    options={suppliers.map((s) => ({ value: s.id, label: s.name }))}
                                    placeholder={t('purchaseOrders.create.pickSupplier')}
                                />
                            </div>
                            <div>
                                <label className="mb-1 block text-sm font-semibold text-slate-700 dark:text-slate-200">
                                    {t('purchaseOrders.create.destinationWarehouse')}
                                </label>
                                <Select
                                    value={data.warehouse_id}
                                    onChange={(value) => setData('warehouse_id', value)}
                                    options={warehouses.map((w) => ({
                                        value: w.id,
                                        label: t('transactions.history.warehouseOption', {
                                            code: w.code,
                                            name: w.name,
                                        }),
                                    }))}
                                    placeholder={t('stock.transfer.pickWarehouse')}
                                />
                            </div>
                            <div>
                                <label className="mb-1 block text-sm font-semibold text-slate-700 dark:text-slate-200">
                                    {t('purchaseOrders.create.documentNumber')}
                                </label>
                                <input
                                    type="text"
                                    value={data.document_number}
                                    onChange={(e) => setData('document_number', e.target.value)}
                                    placeholder={t('purchaseOrders.create.documentPlaceholder')}
                                    className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm text-slate-800 outline-none transition focus:border-primary-500 focus:ring-2 focus:ring-primary-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                                />
                            </div>
                            <div>
                                <label className="mb-1 block text-sm font-semibold text-slate-700 dark:text-slate-200">
                                    {t('common.labels.note')}
                                </label>
                                <input
                                    type="text"
                                    value={data.notes}
                                    onChange={(e) => setData('notes', e.target.value)}
                                    placeholder={t('purchaseOrders.create.notes')}
                                    className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm text-slate-800 outline-none transition focus:border-primary-500 focus:ring-2 focus:ring-primary-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                                />
                                {errors.notes && (
                                    <p className="mt-1 text-xs text-danger-500">{errors.notes}</p>
                                )}
                            </div>
                        </div>
                    </div>

                    <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
                        <h2 className="mb-4 text-lg font-semibold text-slate-900 dark:text-white">
                            {t('purchaseOrders.create.itemsTitle')}
                        </h2>
                        <div className="mb-4 flex gap-3">
                            <input
                                type="text"
                                value={searchProduct}
                                onChange={(e) => setSearchProduct(e.target.value)}
                                placeholder={t('supplierReturns.create.searchPlaceholder')}
                                className="h-11 flex-1 rounded-xl border border-slate-200 bg-slate-50 px-4 text-sm text-slate-800 outline-none transition focus:border-primary-500 focus:ring-2 focus:ring-primary-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                            />
                        </div>
                        {searchProduct && filteredProducts.length > 0 && (
                            <div className="mb-4 max-h-48 space-y-2 overflow-y-auto rounded-xl border border-slate-200 p-3 dark:border-slate-700">
                                {filteredProducts.map((product) => (
                                    <button
                                        key={product.id}
                                        type="button"
                                        onClick={() => addItem(product)}
                                        className="flex w-full items-center justify-between rounded-lg border border-slate-100 bg-slate-50 px-4 py-3 text-left text-sm transition hover:border-primary-200 hover:bg-primary-50 dark:border-slate-700 dark:bg-slate-800 dark:hover:border-primary-700 dark:hover:bg-primary-950/20"
                                    >
                                        <div>
                                            <p className="font-medium text-slate-800 dark:text-slate-200">
                                                {product.title}
                                            </p>
                                            <p className="text-xs text-slate-500">
                                                {product.sku || '-'} &bull; Stok: {product.stock}
                                            </p>
                                        </div>
                                        <span className="text-xs text-slate-500 dark:text-slate-400">
                                            {formatCurrency(product.buy_price)}
                                        </span>
                                    </button>
                                ))}
                            </div>
                        )}
                        {data.items.length > 0 ? (
                            <div className="overflow-x-auto">
                                <table className="w-full text-sm">
                                    <thead>
                                        <tr className="border-b border-slate-200 dark:border-slate-700">
                                            <th className="px-3 py-2 text-left font-semibold text-slate-700 dark:text-slate-200">
                                                {t('products.title')}
                                            </th>
                                            <th className="px-3 py-2 text-right font-semibold text-slate-700 dark:text-slate-200">
                                                Qty
                                            </th>
                                            <th className="px-3 py-2 text-right font-semibold text-slate-700 dark:text-slate-200">
                                                {t('common.labels.price')}
                                            </th>
                                            <th className="px-3 py-2 text-right font-semibold text-slate-700 dark:text-slate-200">
                                                {t('transactions.subtotal')}
                                            </th>
                                            <th className="w-16 px-3 py-2"></th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {data.items.map((item, index) => (
                                            <tr
                                                key={index}
                                                className="border-b border-slate-100 dark:border-slate-800"
                                            >
                                                <td className="px-3 py-3">
                                                    <p className="font-medium text-slate-800 dark:text-slate-200">
                                                        {item.product_title}
                                                    </p>
                                                    <p className="text-xs text-slate-500">
                                                        {item.product_sku}
                                                    </p>
                                                </td>
                                                <td className="px-3 py-3 text-right">
                                                    <input
                                                        type="number"
                                                        min="1"
                                                        value={item.qty_ordered}
                                                        onChange={(e) =>
                                                            updateItem(
                                                                index,
                                                                'qty_ordered',
                                                                e.target.value
                                                            )
                                                        }
                                                        className="h-10 w-20 rounded-lg border border-slate-200 bg-slate-50 px-3 text-right text-sm text-slate-800 outline-none transition focus:border-primary-500 focus:ring-2 focus:ring-primary-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                                                    />
                                                </td>
                                                <td className="px-3 py-3 text-right">
                                                    <input
                                                        type="number"
                                                        min="0"
                                                        step="100"
                                                        value={item.unit_price}
                                                        onChange={(e) =>
                                                            updateItem(
                                                                index,
                                                                'unit_price',
                                                                e.target.value
                                                            )
                                                        }
                                                        className="h-10 w-28 rounded-lg border border-slate-200 bg-slate-50 px-3 text-right text-sm text-slate-800 outline-none transition focus:border-primary-500 focus:ring-2 focus:ring-primary-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                                                    />
                                                </td>
                                                <td className="px-3 py-3 text-right font-medium text-slate-800 dark:text-slate-200">
                                                    {formatCurrency(
                                                        item.qty_ordered * item.unit_price
                                                    )}
                                                </td>
                                                <td className="px-3 py-3 text-center">
                                                    <button
                                                        type="button"
                                                        onClick={() => removeItem(index)}
                                                        className="rounded-lg p-1.5 text-slate-400 transition hover:bg-danger-50 hover:text-danger-500"
                                                    >
                                                        <IconTrash size={16} />
                                                    </button>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                    <tfoot>
                                        <tr className="border-t-2 border-slate-200 dark:border-slate-700">
                                            <td
                                                colSpan={3}
                                                className="px-3 py-3 text-right font-bold text-slate-800 dark:text-slate-200"
                                            >
                                                {t('common.labels.total')}
                                            </td>
                                            <td className="px-3 py-3 text-right font-bold text-primary-600 dark:text-primary-400">
                                                {formatCurrency(total)}
                                            </td>
                                            <td></td>
                                        </tr>
                                    </tfoot>
                                </table>
                            </div>
                        ) : (
                            <div className="rounded-xl border border-dashed border-slate-200 p-8 text-center dark:border-slate-700">
                                <IconPackage
                                    size={40}
                                    className="mx-auto text-slate-300 dark:text-slate-600"
                                />
                                <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
                                    {t('purchaseOrders.create.emptyItems')}
                                </p>
                            </div>
                        )}
                    </div>

                    <div className="flex justify-end gap-3">
                        <Link
                            href={route('purchase-orders.index')}
                            className="flex h-11 items-center rounded-xl border border-slate-200 bg-white px-6 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
                        >
                            {t('common.buttons.cancel')}
                        </Link>
                        <Button
                            type="submit"
                            icon={<IconPlus size={18} />}
                            className="bg-primary-500 text-white shadow-lg shadow-primary-500/30 hover:bg-primary-600"
                            label={
                                processing
                                    ? t('common.labels.processing')
                                    : t('purchaseOrders.create.save')
                            }
                            disabled={processing}
                        />
                    </div>
                </div>
            </form>
        </>
    );
}

Create.layout = (page) => <DashboardLayout children={page} />;
