import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import DashboardLayout from '@/Layouts/DashboardLayout';
import { Head, Link, usePage } from '@inertiajs/react';
import Button from '@/Components/Dashboard/Button';
import toast from 'react-hot-toast';
import {
    IconCirclePlus,
    IconDatabaseOff,
    IconPencilCog,
    IconTrash,
    IconLayoutGrid,
    IconList,
    IconPhoto,
    IconPackage,
    IconBarcode,
    IconPrinter,
    IconUpload,
    IconDownload,
    IconEye,
    IconEyeOff,
} from '@tabler/icons-react';
import Search from '@/Components/Dashboard/Search';
import Table from '@/Components/Dashboard/Table';
import Pagination from '@/Components/Dashboard/Pagination';
import { getProductImageUrl } from '@/Utils/imageUrl';
import { formatCurrency } from '@/Utils/format';
import BarcodePrintModal from '@/Components/Barcode/BarcodePrintModal';
import { useAuthorization } from '@/Utils/authorization';
import { router } from '@inertiajs/react';

// Product Card for Grid View
function ProductCard({ product, isSelected, onToggle, canUpdate, canDelete, onTogglePublish }) {
    const { t } = useTranslation();
    const lowStock = product.stock > 0 && product.stock <= 5;
    const outOfStock = product.stock === 0;
    const isComposite = product.is_composite;
    const isPublished = product.is_published;

    return (
        <div
            className={`group overflow-hidden rounded-2xl border bg-white transition-all duration-200 hover:shadow-lg dark:bg-slate-900 ${
                isSelected
                    ? 'border-primary-500 ring-2 ring-primary-500/20'
                    : 'border-slate-200 hover:border-slate-300 dark:border-slate-800 dark:hover:border-slate-700'
            }`}
        >
            {/* Product Image */}
            <div className="relative aspect-square overflow-hidden bg-slate-100 dark:bg-slate-800">
                {/* Checkbox */}
                <div className="absolute left-2 top-2 z-10">
                    <input
                        type="checkbox"
                        checked={isSelected}
                        onChange={() => onToggle(product)}
                        className="h-5 w-5 cursor-pointer rounded border-2 border-white bg-white/80 text-primary-500 shadow-sm focus:ring-primary-500"
                    />
                </div>
                {product.image ? (
                    <img
                        src={getProductImageUrl(product.image)}
                        alt={product.title}
                        className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                        loading="lazy"
                    />
                ) : (
                    <div className="flex h-full w-full items-center justify-center">
                        <IconPhoto
                            size={48}
                            className="text-slate-300 dark:text-slate-600"
                            strokeWidth={1}
                        />
                    </div>
                )}

                {/* Stock Badge */}
                <div className="absolute right-2 top-2 flex flex-col items-end gap-1">
                    {isComposite && (
                        <span className="rounded-full bg-primary-500 px-2 py-1 text-xs font-semibold text-white">
                            {t('products.status.composite')}
                        </span>
                    )}
                    {outOfStock ? (
                        <span className="rounded-full bg-danger-500 px-2 py-1 text-xs font-semibold text-white">
                            {t('products.status.outOfStock')}
                        </span>
                    ) : lowStock ? (
                        <span className="rounded-full bg-warning-500 px-2 py-1 text-xs font-semibold text-white">
                            {t('products.stock')}: {product.stock}
                        </span>
                    ) : (
                        <span className="rounded-full bg-slate-900/60 px-2 py-1 text-xs font-medium text-white">
                            {t('products.stock')}: {product.stock}
                        </span>
                    )}
                </div>

                {/* Action Buttons Overlay */}
                {(canUpdate || canDelete) && (
                    <div className="absolute inset-0 flex items-center justify-center gap-2 bg-slate-900/0 opacity-0 transition-all group-hover:bg-slate-900/40 group-hover:opacity-100">
                        {canUpdate && (
                            <Link
                                href={route('products.edit', product.id)}
                                className="rounded-xl bg-white p-2.5 text-warning-600 shadow-lg transition-colors hover:bg-warning-50"
                            >
                                <IconPencilCog size={18} />
                            </Link>
                        )}
                        {canDelete && (
                            <Button
                                type={'delete'}
                                icon={<IconTrash size={18} />}
                                className={
                                    'rounded-xl bg-white p-2.5 text-danger-600 shadow-lg hover:bg-danger-50'
                                }
                                url={route('products.destroy', product.id)}
                            />
                        )}
                    </div>
                )}
            </div>

            {/* Product Info */}
            <div className="p-3 sm:p-4">
                <div className="mb-2 flex flex-wrap items-start justify-between gap-2">
                    <span className="truncate rounded-md bg-primary-100 px-2 py-0.5 text-xs font-medium text-primary-700 dark:bg-primary-900/50 dark:text-primary-400">
                        {product.category?.name || t('products.category')}
                    </span>
                    {canUpdate && (
                        <button
                            onClick={() => onTogglePublish(product)}
                            className={`inline-flex shrink-0 items-center gap-1 rounded-md px-2 py-0.5 text-xs font-medium transition-colors ${
                                isPublished
                                    ? 'bg-success-100 text-success-700 hover:bg-success-200 dark:bg-success-900/50 dark:text-success-400 dark:hover:bg-success-800/60'
                                    : 'bg-slate-100 text-slate-500 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-400 dark:hover:bg-slate-700'
                            }`}
                            title={isPublished ? t('products.unpublish') : t('products.publish')}
                        >
                            {isPublished ? <IconEye size={14} /> : <IconEyeOff size={14} />}
                            {isPublished ? t('products.publishedBadge') : t('products.publishCTA')}
                        </button>
                    )}
                </div>
                <h3 className="mb-1 line-clamp-2 text-sm font-semibold text-slate-800 dark:text-slate-200">
                    {product.title}
                </h3>
                {(product.barcode || product.sku) && (
                    <div className="mb-2 space-y-0.5">
                        {product.barcode && (
                            <p className="line-clamp-1 text-xs text-slate-500 dark:text-slate-400">
                                {t('products.barcode')}: {product.barcode}
                            </p>
                        )}
                        {product.sku && (
                            <p className="line-clamp-1 text-xs text-slate-500 dark:text-slate-400">
                                {t('products.sku')}: {product.sku}
                            </p>
                        )}
                    </div>
                )}

                {/* Price Section - Mobile Friendly */}
                <div className="mt-2 border-t border-slate-100 pt-2 dark:border-slate-800">
                    {/* Sell Price - Prominent */}
                    <p className="text-base font-bold text-primary-600 dark:text-primary-400 sm:text-lg">
                        {formatCurrency(product.sell_price)}
                    </p>
                    {/* Buy Price - Subtle */}
                    <div className="mt-1 flex items-center justify-between">
                        <p className="text-xs text-slate-400 dark:text-slate-500">
                            {t('products.capitalLabel')}: {formatCurrency(product.buy_price)}
                        </p>
                        {/* Profit Indicator */}
                        {product.sell_price > product.buy_price && (
                            <span className="text-xs font-medium text-success-600 dark:text-success-400">
                                +{formatCurrency(product.sell_price - product.buy_price)}
                            </span>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
}

export default function Index({ products }) {
    const { t } = useTranslation();
    const { can } = useAuthorization();
    const { flash } = usePage().props;
    const [viewMode, setViewMode] = useState('grid'); // 'grid' | 'list'
    const [showBarcodeModal, setShowBarcodeModal] = useState(false);
    const [singleProductBarcode, setSingleProductBarcode] = useState(null);
    const [selectedProducts, setSelectedProducts] = useState([]);
    const canCreateProducts = can('products-create');
    const canEditProducts = can('products-edit');
    const canDeleteProducts = can('products-delete');

    // Server flash → toast. Covers save/redirect flows (create/edit via GET)
    // and the bulk publish action; the single toggle toasts locally below.
    useEffect(() => {
        if (flash?.success) toast.success(flash.success);
        if (flash?.error) toast.error(flash.error);
    }, [flash?.success, flash?.error]);

    const bulkPublish = (published) => {
        router.patch(
            route('products.bulk-publish'),
            {
                ids: selectedProducts.map((p) => p.id),
                published,
            },
            {
                preserveScroll: true,
                onSuccess: () => {
                    setSelectedProducts([]);
                    toast.success(
                        published
                            ? t('products.bulkPublishedToast')
                            : t('products.bulkUnpublishedToast')
                    );
                },
            }
        );
    };

    const togglePublish = (product) => {
        router.patch(
            route('products.toggle-publish', product.id),
            {},
            {
                preserveScroll: true,
                onSuccess: () =>
                    toast.success(
                        product.is_published
                            ? t('products.unpublishedToast')
                            : t('products.publishedToast')
                    ),
            }
        );
    };

    const handlePrintSingleBarcode = (product) => {
        setSingleProductBarcode(product);
        setSelectedProducts([]);
        setShowBarcodeModal(true);
    };

    const handlePrintAllBarcodes = () => {
        setSingleProductBarcode(null);
        setSelectedProducts(products.data);
        setShowBarcodeModal(true);
    };

    const handlePrintSelected = () => {
        if (selectedProducts.length === 0) return;
        setSingleProductBarcode(null);
        setShowBarcodeModal(true);
    };

    const toggleProductSelection = (product) => {
        setSelectedProducts((prev) => {
            const isSelected = prev.some((p) => p.id === product.id);
            if (isSelected) {
                return prev.filter((p) => p.id !== product.id);
            } else {
                return [...prev, product];
            }
        });
    };

    const toggleSelectAll = () => {
        if (selectedProducts.length === products.data.length) {
            setSelectedProducts([]);
        } else {
            setSelectedProducts([...products.data]);
        }
    };

    const isProductSelected = (productId) => selectedProducts.some((p) => p.id === productId);

    return (
        <>
            <Head title={t('products.title')} />

            {/* Header */}
            <div data-tour="products-header" className="mb-6">
                <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
                    <div>
                        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
                            {t('products.title')}
                        </h1>
                        <p className="text-sm text-slate-500 dark:text-slate-400">
                            {t('products.registeredCount', { count: products.total })}
                        </p>
                    </div>
                    <div
                        data-tour="products-actions"
                        className="flex w-full flex-col items-stretch gap-2 sm:w-auto sm:flex-row sm:items-center"
                    >
                        <button
                            onClick={handlePrintAllBarcodes}
                            className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 px-3 py-2 text-sm font-medium text-slate-600 transition-colors hover:bg-slate-100 dark:border-slate-700 dark:text-slate-400 dark:hover:bg-slate-800 sm:w-auto"
                        >
                            <IconBarcode size={18} />
                            {t('products.actions.printAllBarcode')}
                        </button>
                        {canCreateProducts && (
                            <>
                                <a
                                    href={route('export.products')}
                                    className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 px-3 py-2 text-sm font-medium text-slate-600 transition-colors hover:bg-slate-100 dark:border-slate-700 dark:text-slate-400 dark:hover:bg-slate-800 sm:w-auto"
                                >
                                    <IconDownload size={18} />
                                    {t('products.actions.exportProducts')}
                                </a>
                                <button
                                    type="button"
                                    onClick={() =>
                                        document.getElementById('import-products-input')?.click()
                                    }
                                    className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 px-3 py-2 text-sm font-medium text-slate-600 transition-colors hover:bg-slate-100 dark:border-slate-700 dark:text-slate-400 dark:hover:bg-slate-800 sm:w-auto"
                                >
                                    <IconUpload size={18} />
                                    {t('products.actions.importProducts')}
                                </button>
                                <input
                                    id="import-products-input"
                                    type="file"
                                    accept=".xlsx,.xls,.csv"
                                    className="hidden"
                                    onChange={function (e) {
                                        const file = e.target.files && e.target.files[0];
                                        if (file) router.post(route('import.products'), { file });
                                    }}
                                />
                            </>
                        )}
                        {canCreateProducts && (
                            <Button
                                type={'link'}
                                icon={<IconCirclePlus size={18} strokeWidth={1.5} />}
                                className={
                                    'w-full justify-center bg-primary-500 text-white shadow-lg shadow-primary-500/30 hover:bg-primary-600 sm:w-auto'
                                }
                                label={t('products.addProduct')}
                                href={route('products.create')}
                            />
                        )}
                    </div>
                </div>
            </div>

            {/* Toolbar */}
            <div
                data-tour="products-search"
                className="mb-4 flex flex-col items-stretch justify-between gap-3 sm:flex-row sm:items-center"
            >
                <div className="flex items-center gap-3">
                    <div className="w-full sm:w-80">
                        <Search
                            url={route('products.index')}
                            placeholder={t('products.searchPlaceholder')}
                        />
                    </div>
                    {/* Select All Checkbox */}
                    <label className="flex cursor-pointer items-center gap-2">
                        <input
                            type="checkbox"
                            checked={
                                selectedProducts.length === products.data.length &&
                                products.data.length > 0
                            }
                            onChange={toggleSelectAll}
                            className="h-4 w-4 rounded border-slate-300 text-primary-500 focus:ring-primary-500"
                        />
                        <span className="hidden text-sm text-slate-600 dark:text-slate-400 sm:inline">
                            {t('common.buttons.selectAll')}
                        </span>
                    </label>
                </div>
                <div data-tour="products-view" className="flex items-center gap-2">
                    {/* Show selection count and print selected button */}
                    {selectedProducts.length > 0 && (
                        <>
                            {canEditProducts && (
                                <>
                                    <button
                                        onClick={() => bulkPublish(true)}
                                        className="inline-flex items-center gap-2 rounded-xl bg-success-500 px-3 py-2 text-sm font-medium text-white transition-colors hover:bg-success-600"
                                    >
                                        <IconEye size={18} />
                                        {t('products.bulkPublish')}
                                    </button>
                                    <button
                                        onClick={() => bulkPublish(false)}
                                        className="inline-flex items-center gap-2 rounded-xl bg-slate-500 px-3 py-2 text-sm font-medium text-white transition-colors hover:bg-slate-600"
                                    >
                                        <IconEyeOff size={18} />
                                        {t('products.bulkUnpublish')}
                                    </button>
                                </>
                            )}
                            <button
                                onClick={handlePrintSelected}
                                className="inline-flex items-center gap-2 rounded-xl bg-primary-500 px-3 py-2 text-sm font-medium text-white transition-colors hover:bg-primary-600"
                            >
                                <IconPrinter size={18} />
                                {t('products.actions.printSelected', {
                                    count: selectedProducts.length,
                                })}
                            </button>
                        </>
                    )}
                    <button
                        onClick={() => setViewMode('grid')}
                        className={`rounded-lg p-2.5 transition-colors ${
                            viewMode === 'grid'
                                ? 'bg-primary-100 text-primary-600 dark:bg-primary-900/50 dark:text-primary-400'
                                : 'text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
                        }`}
                        title={t('common.ui.gridView')}
                        aria-label={t('common.ui.gridView')}
                    >
                        <IconLayoutGrid size={20} />
                    </button>
                    <button
                        onClick={() => setViewMode('list')}
                        className={`rounded-lg p-2.5 transition-colors ${
                            viewMode === 'list'
                                ? 'bg-primary-100 text-primary-600 dark:bg-primary-900/50 dark:text-primary-400'
                                : 'text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
                        }`}
                        title={t('common.ui.listView')}
                        aria-label={t('common.ui.listView')}
                    >
                        <IconList size={20} />
                    </button>
                </div>
            </div>

            {/* Content */}
            <div data-tour="products-list" className="contents">
                {products.data.length > 0 ? (
                    viewMode === 'grid' ? (
                        /* Grid View */
                        <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
                            {products.data.map((product) => (
                                <ProductCard
                                    key={product.id}
                                    product={product}
                                    isSelected={isProductSelected(product.id)}
                                    onToggle={toggleProductSelection}
                                    canUpdate={canEditProducts}
                                    canDelete={canDeleteProducts}
                                    onTogglePublish={togglePublish}
                                />
                            ))}
                        </div>
                    ) : (
                        /* List View */
                        <Table.Card title={t('products.productList')}>
                            <Table>
                                <Table.Thead>
                                    <tr>
                                        <Table.Th className="w-10">
                                            {t('common.labels.rowNumber')}
                                        </Table.Th>
                                        <Table.Th>{t('products.title')}</Table.Th>
                                        <Table.Th>{t('products.category')}</Table.Th>
                                        <Table.Th>{t('products.buyPrice')}</Table.Th>
                                        <Table.Th>{t('products.sellPrice')}</Table.Th>
                                        <Table.Th>{t('products.stock')}</Table.Th>
                                        <Table.Th></Table.Th>
                                    </tr>
                                </Table.Thead>
                                <Table.Tbody>
                                    {products.data.map((product, i) => (
                                        <tr
                                            className="transition-colors hover:bg-slate-50 dark:hover:bg-slate-800/50"
                                            key={product.id}
                                        >
                                            <Table.Td className="text-center">
                                                {++i +
                                                    (products.current_page - 1) * products.per_page}
                                            </Table.Td>
                                            <Table.Td>
                                                <div className="flex items-center gap-3">
                                                    <div className="h-10 w-10 flex-shrink-0 overflow-hidden rounded-lg bg-slate-100 dark:bg-slate-800">
                                                        {product.image ? (
                                                            <img
                                                                src={getProductImageUrl(
                                                                    product.image
                                                                )}
                                                                alt={product.title}
                                                                className="h-full w-full object-cover"
                                                            />
                                                        ) : (
                                                            <div className="flex h-full w-full items-center justify-center">
                                                                <IconPackage
                                                                    size={16}
                                                                    className="text-slate-400"
                                                                />
                                                            </div>
                                                        )}
                                                    </div>
                                                    <div>
                                                        <p className="text-sm font-medium text-slate-800 dark:text-slate-200">
                                                            {product.title}
                                                        </p>
                                                        <div className="space-y-0.5 text-xs text-slate-500 dark:text-slate-400">
                                                            {product.barcode && (
                                                                <p>
                                                                    {t('products.barcode')}:{' '}
                                                                    {product.barcode}
                                                                </p>
                                                            )}
                                                            {product.sku && (
                                                                <p>
                                                                    {t('products.sku')}:{' '}
                                                                    {product.sku}
                                                                </p>
                                                            )}
                                                        </div>
                                                    </div>
                                                </div>
                                            </Table.Td>
                                            <Table.Td>
                                                <span className="rounded bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-400">
                                                    {product.category?.name}
                                                </span>
                                                {product.is_published && (
                                                    <span className="ml-1.5 rounded bg-success-100 px-2 py-0.5 text-xs font-medium text-success-700 dark:bg-success-900/50 dark:text-success-400">
                                                        {t('products.publishedBadge')}
                                                    </span>
                                                )}
                                            </Table.Td>
                                            <Table.Td>{formatCurrency(product.buy_price)}</Table.Td>
                                            <Table.Td className="font-semibold text-primary-600 dark:text-primary-400">
                                                {formatCurrency(product.sell_price)}
                                            </Table.Td>
                                            <Table.Td>
                                                <span
                                                    className={`rounded px-2 py-0.5 text-xs font-medium ${
                                                        product.stock === 0
                                                            ? 'bg-danger-100 text-danger-700 dark:bg-danger-900/50 dark:text-danger-400'
                                                            : product.stock <= 5
                                                              ? 'bg-warning-100 text-warning-700 dark:bg-warning-900/50 dark:text-warning-400'
                                                              : 'bg-success-100 text-success-700 dark:bg-success-900/50 dark:text-success-400'
                                                    }`}
                                                >
                                                    {product.stock}
                                                </span>
                                            </Table.Td>
                                            <Table.Td>
                                                <div className="flex items-center gap-2">
                                                    {canEditProducts && (
                                                        <button
                                                            onClick={() => togglePublish(product)}
                                                            className={`inline-flex items-center gap-1 rounded-lg py-1.5 pl-2 pr-2.5 text-xs font-medium transition-colors ${
                                                                product.is_published
                                                                    ? 'bg-success-100 text-success-700 hover:bg-success-200 dark:bg-success-900/50 dark:text-success-400 dark:hover:bg-success-800/60'
                                                                    : 'bg-slate-100 text-slate-500 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-400 dark:hover:bg-slate-700'
                                                            }`}
                                                            title={
                                                                product.is_published
                                                                    ? t('products.unpublish')
                                                                    : t('products.publish')
                                                            }
                                                        >
                                                            {product.is_published ? (
                                                                <IconEye size={14} />
                                                            ) : (
                                                                <IconEyeOff size={14} />
                                                            )}
                                                            {product.is_published
                                                                ? t('products.publishedBadge')
                                                                : t('products.publishCTA')}
                                                        </button>
                                                    )}
                                                    {canEditProducts && (
                                                        <Button
                                                            type={'edit'}
                                                            icon={
                                                                <IconPencilCog
                                                                    size={16}
                                                                    strokeWidth={1.5}
                                                                />
                                                            }
                                                            className={
                                                                'border border-warning-200 bg-warning-100 text-warning-600 hover:bg-warning-200 dark:border-warning-800 dark:bg-warning-900/50 dark:text-warning-400'
                                                            }
                                                            href={route(
                                                                'products.edit',
                                                                product.id
                                                            )}
                                                        />
                                                    )}
                                                    {canDeleteProducts && (
                                                        <Button
                                                            type={'delete'}
                                                            icon={
                                                                <IconTrash
                                                                    size={16}
                                                                    strokeWidth={1.5}
                                                                />
                                                            }
                                                            className={
                                                                'border border-danger-200 bg-danger-100 text-danger-600 hover:bg-danger-200 dark:border-danger-800 dark:bg-danger-900/50 dark:text-danger-400'
                                                            }
                                                            url={route(
                                                                'products.destroy',
                                                                product.id
                                                            )}
                                                        />
                                                    )}
                                                </div>
                                            </Table.Td>
                                        </tr>
                                    ))}
                                </Table.Tbody>
                            </Table>
                        </Table.Card>
                    )
                ) : (
                    /* Empty State */
                    <div className="flex flex-col items-center justify-center rounded-2xl border border-slate-200 bg-white py-16 dark:border-slate-800 dark:bg-slate-900">
                        <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-slate-100 dark:bg-slate-800">
                            <IconDatabaseOff
                                size={32}
                                className="text-slate-400"
                                strokeWidth={1.5}
                            />
                        </div>
                        <h3 className="mb-1 text-lg font-medium text-slate-800 dark:text-slate-200">
                            {t('products.empty.title')}
                        </h3>
                        <p className="mb-4 text-sm text-slate-500 dark:text-slate-400">
                            {t('products.empty.description')}
                        </p>
                        {canCreateProducts && (
                            <Button
                                type={'link'}
                                icon={<IconCirclePlus size={18} />}
                                className={'bg-primary-500 text-white hover:bg-primary-600'}
                                label={t('products.addProduct')}
                                href={route('products.create')}
                            />
                        )}
                    </div>
                )}
            </div>

            {products.last_page !== 1 && <Pagination links={products.links} />}

            {/* Barcode Print Modal */}
            <BarcodePrintModal
                isOpen={showBarcodeModal}
                onClose={() => {
                    setShowBarcodeModal(false);
                    setSingleProductBarcode(null);
                }}
                products={selectedProducts}
                singleProduct={singleProductBarcode}
            />
        </>
    );
}

Index.layout = (page) => <DashboardLayout children={page} />;
