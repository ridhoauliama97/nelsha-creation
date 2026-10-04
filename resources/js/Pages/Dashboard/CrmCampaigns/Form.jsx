import { Head, useForm } from '@inertiajs/react';
import { useTranslation } from 'react-i18next';
import Button from '@/Components/Dashboard/Button';
import Select from '@/Components/Dashboard/Select';
import { IconArrowLeft, IconBroadcast, IconDeviceFloppy } from '@tabler/icons-react';

/**
 * The controller sends `labelKey`; the wording lives in the locale catalogues.
 * `label` is still honoured so a caller that does have copy keeps working.
 */
const resolveOptions = (options = [], t) =>
    options.map((option) => ({
        ...option,
        label: option.labelKey ? t(option.labelKey) : (option.label ?? option.value),
    }));

export default function Form({
    mode = 'create',
    campaign = null,
    audienceOptions = { segment_options: [] },
}) {
    const { t } = useTranslation();
    const isEdit = mode === 'edit';
    const { data, setData, post, put, processing } = useForm({
        name: campaign?.name ?? '',
        type: campaign?.type ?? 'promo_broadcast',
        channel: campaign?.channel ?? 'whatsapp_link',
        message_template: campaign?.message_template ?? t('campaigns.form.defaultTemplate'),
        save_as_draft: true,
        audience_filters: {
            segment_ids: campaign?.audience_filters?.segment_ids ?? [],
            customer_type: campaign?.audience_filters?.customer_type ?? 'all',
            receivable_status: campaign?.audience_filters?.receivable_status ?? 'all',
            voucher_filter: campaign?.audience_filters?.voucher_filter ?? 'all',
        },
    });

    const setAudienceFilter = (key, value) => {
        setData('audience_filters', { ...data.audience_filters, [key]: value });
    };

    const submit = (event) => {
        event.preventDefault();

        if (isEdit) {
            put(route('crm-campaigns.update', campaign.id));
            return;
        }

        post(route('crm-campaigns.store'));
    };

    return (
        <>
            <Head
                title={isEdit ? t('campaigns.form.editTitle') : t('campaigns.form.createTitle')}
            />
            <div className="w-full">
                <div className="mb-6">
                    <Button
                        type="link"
                        href={route('crm-campaigns.index')}
                        icon={<IconArrowLeft size={18} />}
                        className="mb-3 border-none bg-transparent px-0 text-slate-500 shadow-none hover:bg-transparent hover:text-primary-600 dark:text-slate-400"
                        label={t('campaigns.form.backToList')}
                    />
                    <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
                        {isEdit ? t('campaigns.form.editTitle') : t('campaigns.form.createTitle')}
                    </h1>
                    <p className="text-sm text-slate-500 dark:text-slate-400">
                        {t('campaigns.form.subtitle')}
                    </p>
                </div>

                <form onSubmit={submit} className="space-y-6">
                    <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
                        <div className="mb-4 flex items-center gap-3">
                            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-primary-100 text-primary-600 dark:bg-primary-950/40 dark:text-primary-300">
                                <IconBroadcast size={22} />
                            </div>
                            <div>
                                <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
                                    {t('campaigns.form.infoSection')}
                                </h2>
                                <p className="text-sm text-slate-500 dark:text-slate-400">
                                    {t('campaigns.form.infoSectionHint')}
                                </p>
                            </div>
                        </div>
                        <div className="grid gap-4 md:grid-cols-2">
                            <div>
                                <label className="mb-2 block text-sm font-medium text-slate-700 dark:text-slate-300">
                                    {t('campaigns.form.nameLabel')}
                                </label>
                                <input
                                    type="text"
                                    value={data.name}
                                    onChange={(event) => setData('name', event.target.value)}
                                    className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50 px-4 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                                />
                            </div>
                            <div>
                                <label className="mb-2 block text-sm font-medium text-slate-700 dark:text-slate-300">
                                    {t('campaigns.form.typeLabel')}
                                </label>
                                <Select
                                    className="w-full"
                                    value={data.type}
                                    onChange={(value) => setData('type', value)}
                                    options={[
                                        {
                                            value: 'promo_broadcast',
                                            label: t('campaigns.form.campaignTypes.promoBroadcast'),
                                        },
                                        {
                                            value: 'due_date_reminder',
                                            label: t(
                                                'campaigns.form.campaignTypes.dueDateReminder'
                                            ),
                                        },
                                        {
                                            value: 'repeat_order_reminder',
                                            label: t(
                                                'campaigns.form.campaignTypes.repeatOrderReminder'
                                            ),
                                        },
                                    ]}
                                />
                            </div>
                            <div>
                                <label className="mb-2 block text-sm font-medium text-slate-700 dark:text-slate-300">
                                    {t('campaigns.form.channel')}
                                </label>
                                <Select
                                    className="w-full"
                                    value={data.channel}
                                    onChange={(value) => setData('channel', value)}
                                    options={[
                                        {
                                            value: 'internal',
                                            label: t('campaigns.form.channels.internal'),
                                        },
                                        {
                                            value: 'whatsapp_link',
                                            label: t('campaigns.form.channels.whatsappLink'),
                                        },
                                    ]}
                                />
                            </div>
                            <label className="inline-flex items-center gap-3 rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 dark:border-slate-700 dark:bg-slate-800">
                                <input
                                    type="checkbox"
                                    checked={data.save_as_draft}
                                    onChange={(event) =>
                                        setData('save_as_draft', event.target.checked)
                                    }
                                />
                                <span className="text-sm font-medium text-slate-700 dark:text-slate-300">
                                    {t('campaigns.form.saveAsDraft')}
                                </span>
                            </label>
                        </div>
                    </div>

                    <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
                        <h2 className="mb-4 text-lg font-semibold text-slate-900 dark:text-white">
                            {t('campaigns.form.audienceBuilder')}
                        </h2>
                        <div className="grid gap-4 md:grid-cols-2">
                            <div className="md:col-span-2">
                                <label className="mb-2 block text-sm font-medium text-slate-700 dark:text-slate-300">
                                    {t('campaigns.form.segment')}
                                </label>
                                <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                                    {audienceOptions.segment_options.map((segment) => {
                                        const checked = data.audience_filters.segment_ids.includes(
                                            segment.value
                                        );
                                        return (
                                            <label
                                                key={segment.value}
                                                className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                                            >
                                                <input
                                                    type="checkbox"
                                                    checked={checked}
                                                    onChange={(event) => {
                                                        const nextValues = event.target.checked
                                                            ? [
                                                                  ...data.audience_filters
                                                                      .segment_ids,
                                                                  segment.value,
                                                              ]
                                                            : data.audience_filters.segment_ids.filter(
                                                                  (value) => value !== segment.value
                                                              );
                                                        setAudienceFilter(
                                                            'segment_ids',
                                                            nextValues
                                                        );
                                                    }}
                                                />
                                                <span>{segment.label}</span>
                                            </label>
                                        );
                                    })}
                                </div>
                            </div>

                            <div>
                                <label className="mb-2 block text-sm font-medium text-slate-700 dark:text-slate-300">
                                    {t('campaigns.form.customerType')}
                                </label>
                                <Select
                                    className="w-full"
                                    value={data.audience_filters.customer_type}
                                    onChange={(value) => setAudienceFilter('customer_type', value)}
                                    options={resolveOptions(audienceOptions.customer_types, t)}
                                />
                            </div>
                            <div>
                                <label className="mb-2 block text-sm font-medium text-slate-700 dark:text-slate-300">
                                    {t('campaigns.form.receivableStatus')}
                                </label>
                                <Select
                                    className="w-full"
                                    value={data.audience_filters.receivable_status}
                                    onChange={(value) =>
                                        setAudienceFilter('receivable_status', value)
                                    }
                                    options={resolveOptions(audienceOptions.receivable_statuses, t)}
                                />
                            </div>
                            <div>
                                <label className="mb-2 block text-sm font-medium text-slate-700 dark:text-slate-300">
                                    {t('campaigns.form.voucherFilter')}
                                </label>
                                <Select
                                    className="w-full"
                                    value={data.audience_filters.voucher_filter}
                                    onChange={(value) => setAudienceFilter('voucher_filter', value)}
                                    options={resolveOptions(audienceOptions.voucher_filters, t)}
                                />
                            </div>
                        </div>
                    </div>

                    <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
                        <h2 className="mb-4 text-lg font-semibold text-slate-900 dark:text-white">
                            {t('campaigns.form.messageTemplate')}
                        </h2>
                        <textarea
                            rows="5"
                            value={data.message_template}
                            onChange={(event) => setData('message_template', event.target.value)}
                            className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                        />
                    </div>

                    <div className="flex flex-col gap-3 border-t border-slate-200 pt-4 dark:border-slate-800 sm:flex-row sm:items-center sm:justify-between">
                        <Button
                            type="link"
                            href={route('crm-campaigns.index')}
                            className="border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                            label="Batal"
                        />
                        <button
                            type="submit"
                            disabled={processing}
                            className="inline-flex items-center justify-center gap-2 rounded-xl bg-primary-500 px-5 py-2.5 font-medium text-white hover:bg-primary-600 disabled:opacity-50"
                        >
                            <IconDeviceFloppy size={18} />
                            {processing ? t('common.labels.processing') : t('campaigns.form.save')}
                        </button>
                    </div>
                </form>
            </div>
        </>
    );
}
