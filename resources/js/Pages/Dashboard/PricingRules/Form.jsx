import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Head, useForm } from '@inertiajs/react';
import axios from 'axios';
import Button from '@/Components/Dashboard/Button';
import Select from '@/Components/Dashboard/Select';
import {
    IconArrowLeft,
    IconChartInfographic,
    IconDeviceFloppy,
    IconPlus,
    IconTrash,
} from '@tabler/icons-react';

// Factories, not constants: `t` is a hook, so a label cannot be resolved at module
// scope. These are called during render instead — the same reason Utils/Menu.jsx is
// a plain function rather than a component.
const targetOptions = (t) => [
    { value: 'all', label: t('pricingRules.targetAll') },
    { value: 'product', label: t('pricingRules.targetProduct') },
    { value: 'category', label: t('pricingRules.targetCategory') },
];

const customerScopeOptions = (t) => [
    { value: 'all', label: t('pricingRules.scopeAll') },
    { value: 'walk_in', label: t('pricingRules.scopeWalkIn') },
    { value: 'registered', label: t('pricingRules.scopeRegistered') },
    { value: 'member', label: t('pricingRules.scopeMember') },
];

const discountTypeOptions = (t) => [
    { value: 'percentage', label: t('pricingRules.discountTypes.percentage') },
    { value: 'fixed_amount', label: t('pricingRules.discountTypes.fixedAmount') },
    { value: 'fixed_price', label: t('pricingRules.discountTypes.fixedPrice') },
];

const buyGetRoleOptions = (t) => [
    { value: 'buy', label: t('pricingRules.buyGetRoles.buy') },
    { value: 'get', label: t('pricingRules.buyGetRoles.get') },
];

/** The controller sends `labelKey`; the wording lives in the locale catalogues. */
const resolveKindOptions = (options, t) =>
    options.map((option) => ({
        value: option.value,
        label: option.labelKey ? t(option.labelKey) : (option.label ?? option.value),
    }));

function InputError({ message }) {
    if (!message) return null;
    return <p className="mt-1 text-xs text-rose-500">{message}</p>;
}

function CardSection({ title, description, children }) {
    return (
        <section className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
            <div className="mb-4">
                <h2 className="text-lg font-semibold text-slate-900 dark:text-white">{title}</h2>
                {description && (
                    <p className="text-sm text-slate-500 dark:text-slate-400">{description}</p>
                )}
            </div>
            {children}
        </section>
    );
}

export default function Form({
    mode = 'create',
    rule = null,
    products = [],
    categories = [],
    tierOptions = [],
    kindOptions = [],
}) {
    const { t } = useTranslation();
    const isEdit = mode === 'edit';
    const { data, setData, post, put, processing, errors } = useForm({
        name: rule?.name ?? '',
        kind: rule?.kind ?? 'standard_discount',
        is_active: Boolean(rule?.is_active ?? true),
        priority: String(rule?.priority ?? 100),
        target_type: rule?.target_type ?? 'all',
        product_id: rule?.product_id ? String(rule.product_id) : '',
        category_id: rule?.category_id ? String(rule.category_id) : '',
        customer_scope: rule?.customer_scope ?? 'all',
        eligible_loyalty_tiers: rule?.eligible_loyalty_tiers ?? [],
        discount_type: rule?.discount_type ?? 'percentage',
        discount_value:
            rule?.discount_value !== undefined && rule?.discount_value !== null
                ? String(rule.discount_value)
                : '',
        preview_quantity_multiplier: String(rule?.preview_quantity_multiplier ?? 1),
        starts_at: rule?.starts_at ? new Date(rule.starts_at).toISOString().slice(0, 16) : '',
        ends_at: rule?.ends_at ? new Date(rule.ends_at).toISOString().slice(0, 16) : '',
        notes: rule?.notes ?? '',
        qty_breaks: rule?.qty_breaks?.length
            ? rule.qty_breaks.map((item) => ({
                  min_qty: String(item.min_qty),
                  discount_type: item.discount_type,
                  discount_value: String(item.discount_value),
                  sort_order: String(item.sort_order ?? 0),
              }))
            : [{ min_qty: '3', discount_type: 'fixed_price', discount_value: '', sort_order: '0' }],
        bundle_items: rule?.bundle_items?.length
            ? rule.bundle_items.map((item) => ({
                  product_id: String(item.product_id),
                  quantity: String(item.quantity),
                  sort_order: String(item.sort_order ?? 0),
              }))
            : [
                  { product_id: '', quantity: '1', sort_order: '0' },
                  { product_id: '', quantity: '1', sort_order: '1' },
              ],
        buy_get_items: rule?.buy_get_items?.length
            ? rule.buy_get_items.map((item) => ({
                  product_id: String(item.product_id),
                  role: item.role,
                  quantity: String(item.quantity),
                  sort_order: String(item.sort_order ?? 0),
              }))
            : [
                  { product_id: '', role: 'buy', quantity: '1', sort_order: '0' },
                  { product_id: '', role: 'get', quantity: '1', sort_order: '1' },
              ],
    });
    const [previewState, setPreviewState] = useState({
        loading: false,
        data: null,
    });

    const submit = (event) => {
        event.preventDefault();

        if (isEdit) {
            put(route('pricing-rules.update', rule.id));
            return;
        }

        post(route('pricing-rules.store'));
    };

    const updateArrayRow = (key, index, field, value) => {
        const next = [...data[key]];
        next[index] = { ...next[index], [field]: value };
        setData(key, next);
    };

    const addRow = (key, template) => {
        setData(key, [...data[key], template]);
    };

    const removeRow = (key, index) => {
        setData(
            key,
            data[key].filter((_, currentIndex) => currentIndex !== index)
        );
    };

    const runPreview = async () => {
        setPreviewState({ loading: true, data: null });

        try {
            const response = await axios.post(route('pricing-rules.preview'), data);
            setPreviewState({ loading: false, data: response.data?.data ?? null });
        } catch {
            setPreviewState({ loading: false, data: null });
        }
    };

    const previewGroups = previewState.data?.applied_groups || [];

    const productOptions = products.map((product) => ({
        value: product.id,
        label: product.title,
    }));

    return (
        <>
            <Head title={isEdit ? t('pricingRules.editTitle') : t('pricingRules.createTitle')} />

            <div className="w-full">
                <div className="mb-6">
                    <Button
                        type="link"
                        href={route('pricing-rules.index')}
                        icon={<IconArrowLeft size={18} />}
                        className="mb-3 border-none bg-transparent px-0 text-slate-500 shadow-none hover:bg-transparent hover:text-primary-600 dark:text-slate-400"
                        label={t('pricingRules.backToList')}
                    />
                    <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
                        {isEdit ? t('pricingRules.editTitle') : t('pricingRules.createTitle')}
                    </h1>
                    <p className="text-sm text-slate-500 dark:text-slate-400">
                        {t('pricingRules.formSubtitle')}
                    </p>
                </div>

                <form onSubmit={submit} className="space-y-6">
                    <CardSection
                        title={t('pricingRules.sections.basics.title')}
                        description={t('pricingRules.sections.basics.description')}
                    >
                        <div className="grid gap-4 md:grid-cols-2">
                            <div>
                                <label className="mb-2 block text-sm font-medium text-slate-700 dark:text-slate-300">
                                    {t('pricingRules.ruleName')}
                                </label>
                                <input
                                    type="text"
                                    value={data.name}
                                    onChange={(event) => setData('name', event.target.value)}
                                    className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50 px-4 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                                />
                                <InputError message={errors.name} />
                            </div>
                            <div>
                                <label className="mb-2 block text-sm font-medium text-slate-700 dark:text-slate-300">
                                    {t('pricingRules.kindLabel')}
                                </label>
                                <Select
                                    value={data.kind}
                                    onChange={(value) => setData('kind', value)}
                                    options={resolveKindOptions(kindOptions, t)}
                                    className="w-full"
                                />
                                <InputError message={errors.kind} />
                            </div>
                            <div>
                                <label className="mb-2 block text-sm font-medium text-slate-700 dark:text-slate-300">
                                    {t('pricingRules.priority')}
                                </label>
                                <input
                                    type="number"
                                    min="0"
                                    value={data.priority}
                                    onChange={(event) => setData('priority', event.target.value)}
                                    className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50 px-4 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                                />
                            </div>
                            <div>
                                <label className="mb-2 block text-sm font-medium text-slate-700 dark:text-slate-300">
                                    {t('pricingRules.previewQty')}
                                </label>
                                <input
                                    type="number"
                                    min="1"
                                    value={data.preview_quantity_multiplier}
                                    onChange={(event) =>
                                        setData('preview_quantity_multiplier', event.target.value)
                                    }
                                    className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50 px-4 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                                />
                            </div>
                        </div>
                    </CardSection>

                    <CardSection
                        title={t('pricingRules.sections.target.title')}
                        description={t('pricingRules.sections.target.description')}
                    >
                        <div className="grid gap-4 md:grid-cols-2">
                            <div>
                                <label className="mb-2 block text-sm font-medium text-slate-700 dark:text-slate-300">
                                    {t('pricingRules.targetLabel')}
                                </label>
                                <Select
                                    value={data.target_type}
                                    onChange={(value) => setData('target_type', value)}
                                    options={targetOptions(t)}
                                    className="w-full"
                                />
                            </div>
                            <div>
                                <label className="mb-2 block text-sm font-medium text-slate-700 dark:text-slate-300">
                                    {t('pricingRules.scopeLabel')}
                                </label>
                                <Select
                                    value={data.customer_scope}
                                    onChange={(value) => setData('customer_scope', value)}
                                    options={customerScopeOptions(t)}
                                    className="w-full"
                                />
                            </div>
                            {data.target_type === 'product' && (
                                <div className="md:col-span-2">
                                    <label className="mb-2 block text-sm font-medium text-slate-700 dark:text-slate-300">
                                        {t('products.title')}
                                    </label>
                                    <Select
                                        value={data.product_id}
                                        onChange={(value) => setData('product_id', value)}
                                        options={productOptions}
                                        placeholder={t('pricingRules.pickProduct')}
                                        className="w-full"
                                    />
                                    <InputError message={errors.product_id} />
                                </div>
                            )}
                            {data.target_type === 'category' && (
                                <div className="md:col-span-2">
                                    <label className="mb-2 block text-sm font-medium text-slate-700 dark:text-slate-300">
                                        {t('categories.title')}
                                    </label>
                                    <Select
                                        value={data.category_id}
                                        onChange={(value) => setData('category_id', value)}
                                        options={categories.map((category) => ({
                                            value: category.id,
                                            label: category.name,
                                        }))}
                                        placeholder={t('pricingRules.pickCategory')}
                                        className="w-full"
                                    />
                                    <InputError message={errors.category_id} />
                                </div>
                            )}
                            {data.customer_scope === 'member' && (
                                <div className="md:col-span-2">
                                    <label className="mb-2 block text-sm font-medium text-slate-700 dark:text-slate-300">
                                        {t('pricingRules.eligibleTiers')}
                                    </label>
                                    <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
                                        {tierOptions.map((tier) => {
                                            const checked = data.eligible_loyalty_tiers.includes(
                                                tier.value
                                            );

                                            return (
                                                <label
                                                    key={tier.value}
                                                    className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                                                >
                                                    <input
                                                        type="checkbox"
                                                        checked={checked}
                                                        onChange={(event) => {
                                                            const next = event.target.checked
                                                                ? [
                                                                      ...data.eligible_loyalty_tiers,
                                                                      tier.value,
                                                                  ]
                                                                : data.eligible_loyalty_tiers.filter(
                                                                      (value) =>
                                                                          value !== tier.value
                                                                  );

                                                            setData('eligible_loyalty_tiers', next);
                                                        }}
                                                    />
                                                    {tier.label}
                                                </label>
                                            );
                                        })}
                                    </div>
                                </div>
                            )}
                        </div>
                    </CardSection>

                    {(data.kind === 'standard_discount' || data.kind === 'qty_break') && (
                        <CardSection
                            title={t('pricingRules.sections.discount.title')}
                            description={t('pricingRules.sections.discount.description')}
                        >
                            <div className="grid gap-4 md:grid-cols-2">
                                <div>
                                    <label className="mb-2 block text-sm font-medium text-slate-700 dark:text-slate-300">
                                        {t('pricingRules.form.discountTypeLabel')}
                                    </label>
                                    <Select
                                        value={data.discount_type}
                                        onChange={(value) => setData('discount_type', value)}
                                        options={discountTypeOptions(t)}
                                        className="w-full"
                                    />
                                </div>
                                <div>
                                    <label className="mb-2 block text-sm font-medium text-slate-700 dark:text-slate-300">
                                        {t('pricingRules.form.discountValue')}
                                    </label>
                                    <input
                                        type="number"
                                        min="0.01"
                                        step="0.01"
                                        value={data.discount_value}
                                        onChange={(event) =>
                                            setData('discount_value', event.target.value)
                                        }
                                        className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50 px-4 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                                    />
                                    <InputError message={errors.discount_value} />
                                </div>
                            </div>
                        </CardSection>
                    )}

                    {data.kind === 'qty_break' && (
                        <CardSection
                            title={t('pricingRules.sections.qtyBreak.title')}
                            description={t('pricingRules.sections.qtyBreak.description')}
                        >
                            <div className="space-y-3">
                                {data.qty_breaks.map((row, index) => (
                                    <div
                                        key={`qty-break-${index}`}
                                        className="grid gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-700 dark:bg-slate-800 md:grid-cols-4"
                                    >
                                        <input
                                            type="number"
                                            min="1"
                                            value={row.min_qty}
                                            onChange={(event) =>
                                                updateArrayRow(
                                                    'qty_breaks',
                                                    index,
                                                    'min_qty',
                                                    event.target.value
                                                )
                                            }
                                            className="h-11 rounded-xl border border-slate-200 bg-white px-4 text-sm dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                                            placeholder={t('pricingRules.minQty')}
                                        />
                                        <Select
                                            value={row.discount_type}
                                            onChange={(value) =>
                                                updateArrayRow(
                                                    'qty_breaks',
                                                    index,
                                                    'discount_type',
                                                    value
                                                )
                                            }
                                            options={discountTypeOptions(t)}
                                        />
                                        <input
                                            type="number"
                                            min="0.01"
                                            step="0.01"
                                            value={row.discount_value}
                                            onChange={(event) =>
                                                updateArrayRow(
                                                    'qty_breaks',
                                                    index,
                                                    'discount_value',
                                                    event.target.value
                                                )
                                            }
                                            className="h-11 rounded-xl border border-slate-200 bg-white px-4 text-sm dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                                            placeholder="Nilai"
                                        />
                                        <button
                                            type="button"
                                            onClick={() => removeRow('qty_breaks', index)}
                                            className="inline-flex h-11 items-center justify-center rounded-xl border border-rose-200 bg-rose-50 text-rose-600 dark:border-rose-900/50 dark:bg-rose-950/40"
                                        >
                                            <IconTrash size={16} />
                                        </button>
                                    </div>
                                ))}
                                <button
                                    type="button"
                                    onClick={() =>
                                        addRow('qty_breaks', {
                                            min_qty: '1',
                                            discount_type: 'fixed_price',
                                            discount_value: '',
                                            sort_order: String(data.qty_breaks.length),
                                        })
                                    }
                                    className="inline-flex items-center gap-2 rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 dark:border-slate-700 dark:text-slate-200"
                                >
                                    <IconPlus size={16} />
                                    {t('pricingRules.addBreak')}
                                </button>
                                <InputError message={errors.qty_breaks} />
                            </div>
                        </CardSection>
                    )}

                    {data.kind === 'bundle_price' && (
                        <CardSection
                            title={t('pricingRules.types.bundlePrice')}
                            description={t('pricingRules.sections.bundle.description')}
                        >
                            <div className="mb-4">
                                <label className="mb-2 block text-sm font-medium text-slate-700 dark:text-slate-300">
                                    {t('pricingRules.bundlePriceLabel')}
                                </label>
                                <input
                                    type="number"
                                    min="1"
                                    value={data.discount_value}
                                    onChange={(event) =>
                                        setData('discount_value', event.target.value)
                                    }
                                    className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50 px-4 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                                />
                            </div>
                            <div className="space-y-3">
                                {data.bundle_items.map((row, index) => (
                                    <div
                                        key={`bundle-item-${index}`}
                                        className="grid gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-700 dark:bg-slate-800 md:grid-cols-[1fr_160px_48px]"
                                    >
                                        <Select
                                            value={row.product_id}
                                            onChange={(value) =>
                                                updateArrayRow(
                                                    'bundle_items',
                                                    index,
                                                    'product_id',
                                                    value
                                                )
                                            }
                                            options={productOptions}
                                            placeholder={t('pricingRules.pickProduct')}
                                        />
                                        <input
                                            type="number"
                                            min="1"
                                            value={row.quantity}
                                            onChange={(event) =>
                                                updateArrayRow(
                                                    'bundle_items',
                                                    index,
                                                    'quantity',
                                                    event.target.value
                                                )
                                            }
                                            className="h-11 rounded-xl border border-slate-200 bg-white px-4 text-sm dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                                            placeholder="Qty"
                                        />
                                        <button
                                            type="button"
                                            onClick={() => removeRow('bundle_items', index)}
                                            className="inline-flex h-11 items-center justify-center rounded-xl border border-rose-200 bg-rose-50 text-rose-600 dark:border-rose-900/50 dark:bg-rose-950/40"
                                        >
                                            <IconTrash size={16} />
                                        </button>
                                    </div>
                                ))}
                                <button
                                    type="button"
                                    onClick={() =>
                                        addRow('bundle_items', {
                                            product_id: '',
                                            quantity: '1',
                                            sort_order: String(data.bundle_items.length),
                                        })
                                    }
                                    className="inline-flex items-center gap-2 rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 dark:border-slate-700 dark:text-slate-200"
                                >
                                    <IconPlus size={16} />
                                    {t('pricingRules.addBundleItem')}
                                </button>
                            </div>
                        </CardSection>
                    )}

                    {data.kind === 'buy_x_get_y' && (
                        <CardSection
                            title={t('pricingRules.types.buyXGetY')}
                            description={t('pricingRules.sections.buyGet.description')}
                        >
                            <div className="space-y-3">
                                {data.buy_get_items.map((row, index) => (
                                    <div
                                        key={`buy-get-item-${index}`}
                                        className="grid gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-700 dark:bg-slate-800 md:grid-cols-[160px_1fr_140px_48px]"
                                    >
                                        <Select
                                            value={row.role}
                                            onChange={(value) =>
                                                updateArrayRow(
                                                    'buy_get_items',
                                                    index,
                                                    'role',
                                                    value
                                                )
                                            }
                                            options={buyGetRoleOptions(t)}
                                        />
                                        <Select
                                            value={row.product_id}
                                            onChange={(value) =>
                                                updateArrayRow(
                                                    'buy_get_items',
                                                    index,
                                                    'product_id',
                                                    value
                                                )
                                            }
                                            options={productOptions}
                                            placeholder={t('pricingRules.pickProduct')}
                                        />
                                        <input
                                            type="number"
                                            min="1"
                                            value={row.quantity}
                                            onChange={(event) =>
                                                updateArrayRow(
                                                    'buy_get_items',
                                                    index,
                                                    'quantity',
                                                    event.target.value
                                                )
                                            }
                                            className="h-11 rounded-xl border border-slate-200 bg-white px-4 text-sm dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                                        />
                                        <button
                                            type="button"
                                            onClick={() => removeRow('buy_get_items', index)}
                                            className="inline-flex h-11 items-center justify-center rounded-xl border border-rose-200 bg-rose-50 text-rose-600 dark:border-rose-900/50 dark:bg-rose-950/40"
                                        >
                                            <IconTrash size={16} />
                                        </button>
                                    </div>
                                ))}
                                <button
                                    type="button"
                                    onClick={() =>
                                        addRow('buy_get_items', {
                                            product_id: '',
                                            role: 'buy',
                                            quantity: '1',
                                            sort_order: String(data.buy_get_items.length),
                                        })
                                    }
                                    className="inline-flex items-center gap-2 rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 dark:border-slate-700 dark:text-slate-200"
                                >
                                    <IconPlus size={16} />
                                    {t('pricingRules.addBuyGetItem')}
                                </button>
                            </div>
                        </CardSection>
                    )}

                    <CardSection
                        title={t('pricingRules.sections.schedule.title')}
                        description={t('pricingRules.sections.schedule.description')}
                    >
                        <div className="grid gap-4 md:grid-cols-2">
                            <div>
                                <label className="mb-2 block text-sm font-medium text-slate-700 dark:text-slate-300">
                                    {t('pricingRules.startDate')}
                                </label>
                                <input
                                    type="datetime-local"
                                    value={data.starts_at}
                                    onChange={(event) => setData('starts_at', event.target.value)}
                                    className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50 px-4 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                                />
                            </div>
                            <div>
                                <label className="mb-2 block text-sm font-medium text-slate-700 dark:text-slate-300">
                                    {t('pricingRules.index.summary.expired')}
                                </label>
                                <input
                                    type="datetime-local"
                                    value={data.ends_at}
                                    onChange={(event) => setData('ends_at', event.target.value)}
                                    className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50 px-4 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                                />
                            </div>
                            <div className="md:col-span-2">
                                <label className="mb-2 block text-sm font-medium text-slate-700 dark:text-slate-300">
                                    {t('common.labels.note')}
                                </label>
                                <textarea
                                    rows="3"
                                    value={data.notes}
                                    onChange={(event) => setData('notes', event.target.value)}
                                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                                />
                            </div>
                            <label className="flex items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm font-medium dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200">
                                <input
                                    type="checkbox"
                                    checked={data.is_active}
                                    onChange={(event) => setData('is_active', event.target.checked)}
                                />
                                {t('pricingRules.enableThisRule')}
                            </label>
                        </div>
                    </CardSection>

                    <CardSection
                        title={t('pricingRules.sections.preview.title')}
                        description={t('pricingRules.sections.preview.description')}
                    >
                        <div className="mb-4 flex flex-wrap gap-3">
                            <button
                                type="button"
                                onClick={runPreview}
                                className="inline-flex h-11 items-center gap-2 rounded-xl border border-primary-200 bg-primary-50 px-4 text-sm font-medium text-primary-700 transition-colors hover:bg-primary-100 dark:border-primary-900/50 dark:bg-primary-950/40 dark:text-primary-300"
                            >
                                <IconChartInfographic size={16} />
                                {previewState.loading
                                    ? t('common.labels.loading')
                                    : t('pricingRules.runPreview')}
                            </button>
                        </div>

                        {previewState.data && (
                            <div className="space-y-4">
                                <div className="grid gap-3 md:grid-cols-3">
                                    <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-700 dark:bg-slate-800">
                                        <p className="text-xs uppercase tracking-wide text-slate-500">
                                            {t('pricingRules.preview.baseSubtotal')}
                                        </p>
                                        <p className="mt-1 text-lg font-semibold text-slate-900 dark:text-white">
                                            Rp{' '}
                                            {Number(
                                                previewState.data.summary.base_subtotal || 0
                                            ).toLocaleString('id-ID')}
                                        </p>
                                    </div>
                                    <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-700 dark:bg-slate-800">
                                        <p className="text-xs uppercase tracking-wide text-slate-500">
                                            {t('pricingRules.preview.promoDiscount')}
                                        </p>
                                        <p className="mt-1 text-lg font-semibold text-rose-600 dark:text-rose-300">
                                            Rp{' '}
                                            {Number(
                                                previewState.data.summary.promo_discount_total || 0
                                            ).toLocaleString('id-ID')}
                                        </p>
                                    </div>
                                    <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-700 dark:bg-slate-800">
                                        <p className="text-xs uppercase tracking-wide text-slate-500">
                                            {t('pricingRules.preview.afterPromo')}
                                        </p>
                                        <p className="mt-1 text-lg font-semibold text-slate-900 dark:text-white">
                                            Rp{' '}
                                            {Number(
                                                previewState.data.summary.subtotal_after_promo || 0
                                            ).toLocaleString('id-ID')}
                                        </p>
                                    </div>
                                </div>

                                {previewGroups.length > 0 && (
                                    <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-700 dark:bg-slate-800">
                                        <h3 className="mb-3 text-sm font-semibold text-slate-900 dark:text-white">
                                            {t('pricingRules.preview.appliedGroups')}
                                        </h3>
                                        <div className="space-y-2">
                                            {previewGroups.map((group) => (
                                                <div
                                                    key={group.key}
                                                    className="flex items-center justify-between rounded-xl bg-white px-4 py-3 text-sm dark:bg-slate-900"
                                                >
                                                    <span className="font-medium text-slate-700 dark:text-slate-200">
                                                        {group.label}
                                                    </span>
                                                    <span className="text-rose-600 dark:text-rose-300">
                                                        -Rp{' '}
                                                        {Number(
                                                            group.discount_total || 0
                                                        ).toLocaleString('id-ID')}
                                                    </span>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                )}
                            </div>
                        )}
                    </CardSection>

                    <div className="flex flex-col gap-3 border-t border-slate-200 pt-4 dark:border-slate-800 sm:flex-row sm:items-center sm:justify-between">
                        <Button
                            type="link"
                            href={route('pricing-rules.index')}
                            className="border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                            label={t('common.buttons.cancel')}
                        />
                        <Button
                            type="submit"
                            processing={processing}
                            icon={<IconDeviceFloppy size={18} />}
                            label={t('pricingRules.saveRule')}
                            className="bg-primary-500 text-white hover:bg-primary-600"
                        />
                    </div>
                </form>
            </div>
        </>
    );
}
