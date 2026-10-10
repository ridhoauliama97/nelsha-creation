import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import DashboardLayout from '@/Layouts/DashboardLayout';
import { Head, useForm, usePage, Link } from '@inertiajs/react';
import ImageDropzone from '@/Components/Dashboard/ImageDropzone';
import Input from '@/Components/Dashboard/Input';
import Textarea from '@/Components/Dashboard/TextArea';
import InputSelect from '@/Components/Dashboard/InputSelect';
import Checkbox from '@/Components/Dashboard/Checkbox';
import toast from 'react-hot-toast';
import {
    IconPackage,
    IconDeviceFloppy,
    IconArrowLeft,
    IconPhoto,
    IconBarcode,
    IconCurrencyDollar,
    IconTrash,
    IconPackages,
    IconRulerMeasure,
} from '@tabler/icons-react';
import { getProductImageUrl } from '@/Utils/imageUrl';
import { formatCurrency, formatNumber } from '@/Utils/format';

export default function Edit({ categories, product, products = [], units = [] }) {
    const { t } = useTranslation();
    const { errors } = usePage().props;

    const { data, setData, post, processing } = useForm({
        image: '',
        barcode: product.barcode,
        sku: product.sku ?? '',
        title: product.title,
        category_id: product.category_id,
        description: product.description,
        buy_price: product.buy_price,
        sell_price: product.sell_price,
        min_stock: product.min_stock ?? '',
        max_stock: product.max_stock ?? '',
        tax_type: product.tax_type ?? 'exclusive',
        tax_rate: product.tax_rate ?? '11',
        is_composite: product.is_composite ?? false,
        is_published: product.is_published ?? false,
        components: (product.components ?? []).map((c) => ({
            component_product_id: c.id,
            qty: c.pivot?.qty ?? 1,
        })),
        units: (product.units ?? []).map((u) => ({
            unit_id: u.id,
            is_base: !!u.pivot?.is_base,
            conversion_factor: u.pivot?.conversion_factor ?? 1,
            sell_price: u.pivot?.sell_price ?? '',
            barcode: u.pivot?.barcode ?? '',
        })),
        _method: 'PUT',
    });

    const [selectedCategory, setSelectedCategory] = useState(null);
    const originalImage = product.image ? getProductImageUrl(product.image) : null;
    const [imagePreview, setImagePreview] = useState(originalImage);
    const objectUrlRef = useRef(null);

    useEffect(
        () => () => {
            if (objectUrlRef.current) {
                URL.revokeObjectURL(objectUrlRef.current);
            }
        },
        []
    );

    useEffect(() => {
        if (product.category_id) {
            setSelectedCategory(categories.find((cat) => cat.id === product.category_id));
        }
    }, [product.category_id]);

    const setSelectedCategoryHandler = (value) => {
        setSelectedCategory(value);
        setData('category_id', value?.id || '');
    };

    const toggleComposite = (checked) => {
        setData('is_composite', checked);
        if (checked) setData('units', []);
    };

    const addUnitRow = () => {
        const firstUnused = units.find((u) => !data.units.some((row) => row.unit_id === u.id));
        if (!firstUnused) return;
        setData('units', [
            ...data.units,
            {
                unit_id: firstUnused.id,
                is_base: data.units.length === 0,
                conversion_factor: data.units.length === 0 ? 1 : '',
                sell_price: '',
                barcode: '',
            },
        ]);
    };

    const updateUnitRow = (index, field, value) => {
        const rows = data.units.map((r, i) => (i === index ? { ...r, [field]: value } : r));
        if (field === 'is_base' && value) {
            rows.forEach((r, i) => {
                if (i !== index) r.is_base = false;
            });
        }
        setData('units', rows);
    };

    const removeUnitRow = (index) => {
        setData(
            'units',
            data.units.filter((_, i) => i !== index)
        );
    };

    const availableUnits = (selectedIndex) =>
        units.filter((u) => !data.units.some((r, i) => i !== selectedIndex && r.unit_id === u.id));

    const addComponent = () => {
        setData('components', [...data.components, { component_product_id: '', qty: 1 }]);
    };

    const updateComponent = (index, field, value) => {
        const components = data.components.map((c, i) =>
            i === index ? { ...c, [field]: value } : c
        );
        setData('components', components);
    };

    const removeComponent = (index) => {
        setData(
            'components',
            data.components.filter((_, i) => i !== index)
        );
    };

    const availableProducts = (selectedIndex) =>
        products.filter(
            (p) =>
                !p.is_composite &&
                p.id !== product.id &&
                !data.components.some(
                    (c, i) => i !== selectedIndex && c.component_product_id === p.id
                )
        );

    const estimatedSellPrice = data.is_composite
        ? data.components.reduce((total, c) => {
              const product = products.find((p) => p.id === Number(c.component_product_id));
              return product ? total + product.sell_price * (Number(c.qty) || 0) : total;
          }, 0)
        : data.sell_price;

    const handleSelect = (file) => {
        if (objectUrlRef.current) {
            URL.revokeObjectURL(objectUrlRef.current);
        }

        objectUrlRef.current = URL.createObjectURL(file);
        setData('image', file);
        setImagePreview(objectUrlRef.current);
    };

    const handleReset = () => {
        if (objectUrlRef.current) {
            URL.revokeObjectURL(objectUrlRef.current);
            objectUrlRef.current = null;
        }

        setData('image', '');
        setImagePreview(originalImage);
    };

    // ponytail: zero-out stock/sell_price for composite; collapse if Inertia ever accepts pre-send transforms
    const submitCompositeAware = (e) => {
        e.preventDefault();
        if (data.is_composite) {
            setData('sell_price', 0);
        }
        post(route('products.update', product.id), {
            onSuccess: () => toast.success(t('products.updateSuccess')),
            onError: () => toast.error(t('products.updateFailed')),
        });
    };

    return (
        <>
            <Head title={t('products.editHeading')} />

            <div className="mb-6">
                <Link
                    href={route('products.index')}
                    className="mb-3 inline-flex items-center gap-2 text-sm text-slate-500 hover:text-primary-600"
                >
                    <IconArrowLeft size={16} />
                    {t('products.backToList')}
                </Link>
                <h1 className="flex items-center gap-2 text-2xl font-bold text-slate-900 dark:text-white">
                    <IconPackage size={28} className="text-primary-500" />
                    {t('products.editHeading')}
                </h1>
                <p className="mt-1 text-sm text-slate-500">{product.title}</p>
            </div>

            <form onSubmit={submitCompositeAware}>
                <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
                    {/* Left - Image */}
                    <div className="lg:col-span-1">
                        <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
                            <h3 className="mb-4 flex items-center gap-2 text-sm font-semibold text-slate-700 dark:text-slate-300">
                                <IconPhoto size={18} />
                                {t('products.image')}
                            </h3>
                            <ImageDropzone
                                preview={imagePreview}
                                original={originalImage}
                                onSelect={handleSelect}
                                onReset={handleReset}
                                error={errors.image}
                                aspect="aspect-square"
                            />
                        </div>
                    </div>

                    {/* Right - Form */}
                    <div className="space-y-6 lg:col-span-2">
                        <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
                            <h3 className="mb-4 flex items-center gap-2 text-sm font-semibold text-slate-700 dark:text-slate-300">
                                <IconBarcode size={18} />
                                {t('products.basicInfo')}
                            </h3>
                            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                                <div className="md:col-span-2">
                                    <InputSelect
                                        label={t('products.category')}
                                        data={categories}
                                        selected={selectedCategory}
                                        setSelected={setSelectedCategoryHandler}
                                        placeholder={t('products.selectCategory')}
                                        errors={errors.category_id}
                                        searchable={true}
                                        displayKey="name"
                                    />
                                </div>

                                <Input
                                    type="text"
                                    label={t('products.productName')}
                                    value={data.title}
                                    onChange={(e) => setData('title', e.target.value)}
                                    errors={errors.title}
                                    placeholder={t('products.titlePlaceholder')}
                                />
                                <Input
                                    type="text"
                                    label="SKU"
                                    value={data.sku}
                                    onChange={(e) => setData('sku', e.target.value)}
                                    errors={errors.sku}
                                    placeholder={t('products.skuUnique')}
                                />
                                <div className="md:col-span-2">
                                    <Input
                                        type="text"
                                        label="Barcode"
                                        value={data.barcode}
                                        errors={errors.barcode}
                                        disabled
                                        className="cursor-not-allowed opacity-70"
                                    />
                                    <p className="mt-1.5 text-xs text-slate-400 dark:text-slate-500">
                                        {t('products.barcodeEditHint')}
                                    </p>
                                </div>
                                <div className="md:col-span-2">
                                    <Textarea
                                        label={t('products.description')}
                                        placeholder={t('products.descriptionPlain')}
                                        errors={errors.description}
                                        onChange={(e) => setData('description', e.target.value)}
                                        value={data.description}
                                        rows={3}
                                    />
                                </div>
                                <div className="md:col-span-2">
                                    <Checkbox
                                        checked={data.is_published}
                                        onChange={(e) => setData('is_published', e.target.checked)}
                                        label={t('products.isPublishedLabel')}
                                        errors={errors.is_published}
                                    />
                                    <p className="mt-1.5 text-xs text-slate-400 dark:text-slate-500">
                                        {t('products.isPublishedHint')}
                                    </p>
                                </div>
                            </div>
                        </div>

                        {/* Units */}
                        {!data.is_composite && (
                            <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
                                <div className="mb-4 flex items-center justify-between">
                                    <h3 className="flex items-center gap-2 text-sm font-semibold text-slate-700 dark:text-slate-300">
                                        <IconRulerMeasure size={18} />
                                        {t('products.units')}
                                    </h3>
                                    <button
                                        type="button"
                                        onClick={addUnitRow}
                                        disabled={data.units.length >= units.length}
                                        className="text-sm font-medium text-primary-600 hover:text-primary-700 disabled:opacity-40"
                                    >
                                        {t('products.addUnit')}
                                    </button>
                                </div>
                                {errors.units && (
                                    <p className="mb-2 text-sm text-danger-600">{errors.units}</p>
                                )}
                                {data.units.length === 0 && (
                                    <p className="text-sm text-slate-500">
                                        {t('products.unitsHint')}
                                    </p>
                                )}
                                <div className="space-y-3">
                                    {data.units.map((row, index) => (
                                        <div key={index} className="flex items-end gap-3">
                                            <div className="flex-1">
                                                <InputSelect
                                                    data={availableUnits(index)}
                                                    selected={
                                                        units.find((u) => u.id === row.unit_id) ||
                                                        null
                                                    }
                                                    setSelected={(value) =>
                                                        updateUnitRow(
                                                            index,
                                                            'unit_id',
                                                            value?.id ?? ''
                                                        )
                                                    }
                                                    placeholder={t('products.selectUnit')}
                                                    errors={errors[`units.${index}.unit_id`]}
                                                    searchable={true}
                                                    displayKey="code"
                                                />
                                            </div>
                                            <div className="w-36">
                                                <Input
                                                    type="number"
                                                    min="0.0001"
                                                    step="0.0001"
                                                    value={row.conversion_factor}
                                                    onChange={(e) =>
                                                        updateUnitRow(
                                                            index,
                                                            'conversion_factor',
                                                            e.target.value
                                                        )
                                                    }
                                                    errors={
                                                        errors[`units.${index}.conversion_factor`]
                                                    }
                                                    placeholder={t('products.conversion')}
                                                    disabled={row.is_base}
                                                />
                                            </div>
                                            <div className="w-40">
                                                <Input
                                                    type="number"
                                                    min="0"
                                                    value={row.sell_price}
                                                    onChange={(e) =>
                                                        updateUnitRow(
                                                            index,
                                                            'sell_price',
                                                            e.target.value
                                                        )
                                                    }
                                                    errors={errors[`units.${index}.sell_price`]}
                                                    placeholder={t('products.sellPrice')}
                                                />
                                            </div>
                                            <div className="w-44">
                                                <Input
                                                    type="text"
                                                    value={row.barcode}
                                                    onChange={(e) =>
                                                        updateUnitRow(
                                                            index,
                                                            'barcode',
                                                            e.target.value
                                                        )
                                                    }
                                                    errors={errors[`units.${index}.barcode`]}
                                                    placeholder={t('products.barcodeOptional')}
                                                />
                                            </div>
                                            <label className="flex items-center gap-1 whitespace-nowrap pb-3 text-xs text-slate-600 dark:text-slate-300">
                                                <input
                                                    type="checkbox"
                                                    checked={row.is_base}
                                                    onChange={(e) =>
                                                        updateUnitRow(
                                                            index,
                                                            'is_base',
                                                            e.target.checked
                                                        )
                                                    }
                                                    className="rounded border-slate-300 text-primary-600 focus:ring-primary-500"
                                                />
                                                {t('products.baseUnit')}
                                            </label>
                                            <button
                                                type="button"
                                                onClick={() => removeUnitRow(index)}
                                                className="rounded-xl p-2.5 text-danger-600 transition-colors hover:bg-danger-50 dark:hover:bg-danger-950/30"
                                            >
                                                <IconTrash size={18} />
                                            </button>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}

                        <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
                            <h3 className="mb-4 flex items-center gap-2 text-sm font-semibold text-slate-700 dark:text-slate-300">
                                <IconCurrencyDollar size={18} />
                                {t('products.productPricing')}
                            </h3>
                            <label className="mb-4 flex cursor-pointer items-center gap-2">
                                <input
                                    type="checkbox"
                                    checked={data.is_composite}
                                    onChange={(e) => toggleComposite(e.target.checked)}
                                    className="rounded border-slate-300 text-primary-600 focus:ring-primary-500"
                                />
                                <span className="flex items-center gap-1 text-sm font-medium text-slate-700 dark:text-slate-300">
                                    <IconPackages size={16} />
                                    {t('products.compositeLabel')}
                                </span>
                            </label>
                            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                                <Input
                                    type="number"
                                    label={t('products.buyPrice')}
                                    value={data.buy_price}
                                    onChange={(e) => setData('buy_price', e.target.value)}
                                    errors={errors.buy_price}
                                    placeholder="0"
                                />
                                <Input
                                    type="number"
                                    label={t('products.sellPrice')}
                                    value={data.is_composite ? '' : data.sell_price}
                                    disabled={data.is_composite}
                                    onChange={(e) => setData('sell_price', e.target.value)}
                                    errors={errors.sell_price}
                                    placeholder={
                                        data.is_composite ? t('products.autoFromComponents') : '0'
                                    }
                                />
                            </div>

                            <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 dark:border-slate-700 dark:bg-slate-800">
                                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                                    {data.is_composite
                                        ? t('products.compositeStock')
                                        : t('products.currentStock')}
                                </p>
                                <p className="mt-1 text-lg font-bold text-slate-900 dark:text-slate-100">
                                    {data.is_composite
                                        ? t('products.computedFromComponents')
                                        : product.stock}
                                </p>
                                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                                    {t('products.stockChangeHint')}
                                </p>
                            </div>

                            <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
                                <Input
                                    type="number"
                                    label={t('products.minStock')}
                                    value={data.min_stock}
                                    onChange={(e) => setData('min_stock', e.target.value)}
                                    errors={errors.min_stock}
                                    placeholder="0"
                                />
                                <Input
                                    type="number"
                                    label={t('products.maxStock')}
                                    value={data.max_stock}
                                    onChange={(e) => setData('max_stock', e.target.value)}
                                    errors={errors.max_stock}
                                    placeholder="0"
                                />
                                <p className="text-xs text-slate-500 dark:text-slate-400 sm:col-span-2">
                                    {t('products.reorderPointHint')}
                                </p>
                            </div>

                            <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
                                <div>
                                    <label className="mb-2 block text-sm font-medium text-slate-700 dark:text-slate-300">
                                        {t('products.taxType')}
                                    </label>
                                    <div className="flex gap-4">
                                        <label className="flex items-center gap-2 text-sm">
                                            <input
                                                type="radio"
                                                name="tax_type"
                                                value="exclusive"
                                                checked={data.tax_type === 'exclusive'}
                                                onChange={(e) =>
                                                    setData('tax_type', e.target.value)
                                                }
                                            />
                                            {t('products.taxExclusive')}
                                        </label>
                                        <label className="flex items-center gap-2 text-sm">
                                            <input
                                                type="radio"
                                                name="tax_type"
                                                value="inclusive"
                                                checked={data.tax_type === 'inclusive'}
                                                onChange={(e) =>
                                                    setData('tax_type', e.target.value)
                                                }
                                            />
                                            {t('products.taxInclusive')}
                                        </label>
                                    </div>
                                    {errors.tax_type && (
                                        <p className="mt-1 text-xs text-danger-500">
                                            {errors.tax_type}
                                        </p>
                                    )}
                                </div>
                                <Input
                                    type="number"
                                    label={t('products.taxRate')}
                                    value={data.tax_rate}
                                    onChange={(e) => setData('tax_rate', e.target.value)}
                                    errors={errors.tax_rate}
                                    placeholder="11"
                                />
                            </div>

                            {/* Profit Estimation */}
                            {!data.is_composite && data.buy_price > 0 && data.sell_price > 0 && (
                                <div className="mt-4 rounded-xl border border-success-200 bg-success-50 p-4 dark:border-success-900 dark:bg-success-950/30">
                                    <div className="flex items-center justify-between">
                                        <div>
                                            <p className="text-sm font-medium text-success-700 dark:text-success-400">
                                                {t('products.estimatedProfit')}
                                            </p>
                                            <p className="mt-1 text-2xl font-bold text-success-600 dark:text-success-500">
                                                + {formatCurrency(data.sell_price - data.buy_price)}
                                            </p>
                                        </div>
                                        <div className="text-right">
                                            <p className="text-sm font-medium text-success-700 dark:text-success-400">
                                                {t('products.margin')}
                                            </p>
                                            <p className="mt-1 text-xl font-bold text-success-600 dark:text-success-500">
                                                {(
                                                    ((data.sell_price - data.buy_price) /
                                                        data.buy_price) *
                                                    100
                                                ).toFixed(1)}
                                                %
                                            </p>
                                        </div>
                                    </div>
                                </div>
                            )}

                            {/* Composite Components */}
                            {data.is_composite && (
                                <div className="mt-4">
                                    <div className="mb-4 flex items-center justify-between">
                                        <h3 className="flex items-center gap-2 text-sm font-semibold text-slate-700 dark:text-slate-300">
                                            <IconPackages size={18} />
                                            {t('products.components')}
                                        </h3>
                                        <button
                                            type="button"
                                            onClick={addComponent}
                                            className="text-sm font-medium text-primary-600 hover:text-primary-700"
                                        >
                                            {t('products.addComponent')}
                                        </button>
                                    </div>
                                    {errors.components && (
                                        <p className="mb-2 text-sm text-danger-600">
                                            {errors.components}
                                        </p>
                                    )}
                                    {data.components.length === 0 && (
                                        <p className="text-sm text-slate-500">
                                            {t('products.componentsHint')}
                                        </p>
                                    )}
                                    <div className="space-y-3">
                                        {data.components.map((component, index) => (
                                            <div key={index} className="flex items-end gap-3">
                                                <div className="flex-1">
                                                    <InputSelect
                                                        data={availableProducts(index)}
                                                        selected={
                                                            products.find(
                                                                (p) =>
                                                                    p.id ===
                                                                    Number(
                                                                        component.component_product_id
                                                                    )
                                                            ) || null
                                                        }
                                                        setSelected={(value) =>
                                                            updateComponent(
                                                                index,
                                                                'component_product_id',
                                                                value?.id ?? ''
                                                            )
                                                        }
                                                        placeholder={t(
                                                            'products.selectComponentProduct'
                                                        )}
                                                        errors={
                                                            errors[
                                                                `components.${index}.component_product_id`
                                                            ]
                                                        }
                                                        searchable={true}
                                                        displayKey="title"
                                                    />
                                                </div>
                                                <div className="w-28">
                                                    <Input
                                                        type="number"
                                                        min="1"
                                                        value={component.qty}
                                                        onChange={(e) =>
                                                            updateComponent(
                                                                index,
                                                                'qty',
                                                                e.target.value
                                                            )
                                                        }
                                                        errors={errors[`components.${index}.qty`]}
                                                        placeholder="Qty"
                                                    />
                                                </div>
                                                <button
                                                    type="button"
                                                    onClick={() => removeComponent(index)}
                                                    className="rounded-xl p-2.5 text-danger-600 transition-colors hover:bg-danger-50 dark:hover:bg-danger-950/30"
                                                >
                                                    <IconTrash size={18} />
                                                </button>
                                            </div>
                                        ))}
                                    </div>
                                    {data.is_composite && estimatedSellPrice > 0 && (
                                        <p className="mt-4 text-sm text-slate-500 dark:text-slate-400">
                                            {t('products.estimatedFromComponents', {
                                                price: formatNumber(estimatedSellPrice),
                                            })}{' '}
                                            <span className="font-semibold text-slate-700 dark:text-slate-200">
                                                {formatCurrency(estimatedSellPrice)}
                                            </span>
                                        </p>
                                    )}
                                </div>
                            )}
                        </div>

                        <div className="flex justify-end gap-3">
                            <Link
                                href={route('products.index')}
                                className="rounded-xl border border-slate-200 px-6 py-2.5 font-medium text-slate-600 transition-colors hover:bg-slate-100 dark:border-slate-700 dark:text-slate-400 dark:hover:bg-slate-800"
                            >
                                {t('common.buttons.cancel')}
                            </Link>
                            <button
                                type="submit"
                                disabled={processing}
                                className="inline-flex items-center gap-2 rounded-xl bg-primary-500 px-6 py-2.5 font-medium text-white transition-colors hover:bg-primary-600 disabled:opacity-50"
                            >
                                <IconDeviceFloppy size={18} />
                                {processing
                                    ? t('common.labels.processing')
                                    : t('products.saveChanges')}
                            </button>
                        </div>
                    </div>
                </div>
            </form>
        </>
    );
}

Edit.layout = (page) => <DashboardLayout children={page} />;
