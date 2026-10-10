import { useForm } from '@inertiajs/react';
import { useTranslation } from 'react-i18next';
import toast from 'react-hot-toast';
import {
    IconAlertTriangle,
    IconArrowsExchange,
    IconBell,
    IconCurrencyDollar,
    IconDeviceFloppy,
    IconPackage,
    IconReceipt,
    IconShieldLock,
    IconShoppingCart,
} from '@tabler/icons-react';

const NOTIFICATION_TYPES = [
    {
        key: 'transaction',
        titleKey: 'transaction',
        hintKey: 'transactionHint',
        icon: IconShoppingCart,
        tint: 'bg-primary-50 text-primary-600 dark:bg-primary-500/10 dark:text-primary-400',
    },
    {
        key: 'low_stock',
        titleKey: 'lowStock',
        hintKey: 'lowStockHint',
        icon: IconAlertTriangle,
        tint: 'bg-warning-50 text-warning-600 dark:bg-warning-500/10 dark:text-warning-400',
    },
    {
        key: 'stock_mutation',
        titleKey: 'stockMutation',
        hintKey: 'stockMutationHint',
        icon: IconPackage,
        tint: 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300',
    },
    {
        key: 'stock_transfer',
        titleKey: 'stockTransfer',
        hintKey: 'stockTransferHint',
        icon: IconArrowsExchange,
        tint: 'bg-accent-50 text-accent-600 dark:bg-accent-500/10 dark:text-accent-400',
    },
    {
        key: 'receivable',
        titleKey: 'receivable',
        hintKey: 'receivableHint',
        icon: IconReceipt,
        tint: 'bg-amber-50 text-amber-600 dark:bg-amber-500/10 dark:text-amber-400',
    },
    {
        key: 'payable',
        titleKey: 'payable',
        hintKey: 'payableHint',
        icon: IconCurrencyDollar,
        tint: 'bg-success-50 text-success-600 dark:bg-success-500/10 dark:text-success-400',
    },
    {
        key: 'security',
        titleKey: 'security',
        hintKey: 'securityHint',
        icon: IconShieldLock,
        tint: 'bg-danger-50 text-danger-600 dark:bg-danger-500/10 dark:text-danger-400',
    },
];

function Switch({ checked, onChange, label }) {
    return (
        <button
            type="button"
            role="switch"
            aria-checked={checked}
            aria-label={label}
            onClick={onChange}
            className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-500/40 motion-reduce:transition-none ${
                checked ? 'bg-primary-500' : 'bg-slate-300 dark:bg-slate-600'
            }`}
        >
            <span
                className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform motion-reduce:transition-none ${
                    checked ? 'translate-x-[22px]' : 'translate-x-0.5'
                }`}
            />
        </button>
    );
}

export default function UpdateNotificationPreferences({ preferences }) {
    const { t } = useTranslation();
    const { data, setData, patch, processing, errors } = useForm({ preferences });

    // Built here rather than at module scope, because the labels need `t`.
    // The form keys stay snake_case (`low_stock`); the translation keys are
    // camelCase (`lowStock`), so each entry carries its own key pair.
    const types = NOTIFICATION_TYPES.map((type) => ({
        ...type,
        label: t(`notifications.types.${type.titleKey}`),
        description: t(`notifications.types.${type.hintKey}`),
    }));

    const toggle = (key) =>
        setData('preferences', {
            ...data.preferences,
            [key]: !data.preferences[key],
        });

    const enableAll = () =>
        setData(
            'preferences',
            Object.fromEntries(NOTIFICATION_TYPES.map((type) => [type.key, true]))
        );

    const enabledCount = NOTIFICATION_TYPES.filter((type) => data.preferences[type.key]).length;

    const submit = (event) => {
        event.preventDefault();

        patch(route('profile.notifications.update'), {
            preserveScroll: true,
            preserveState: true,
            onSuccess: () => toast.success(t('notifications.saved')),
        });
    };

    return (
        <section>
            <form onSubmit={submit}>
                <header className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                    <div>
                        <h2 className="flex items-center gap-2 text-sm font-semibold text-slate-700 dark:text-slate-300">
                            <IconBell size={16} />
                            Preferensi Notifikasi
                        </h2>
                        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                            {t('notifications.enabledCount', {
                                enabled: enabledCount,
                                total: types.length,
                            })}
                            untuk akun Anda.
                        </p>
                    </div>

                    <button
                        type="button"
                        onClick={enableAll}
                        disabled={enabledCount === types.length}
                        className="inline-flex shrink-0 items-center gap-2 rounded-xl border border-slate-200 px-3 py-2 text-xs font-medium text-slate-600 transition-colors hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                    >
                        {t('notifications.enableAll')}
                    </button>
                </header>

                {errors.preferences && (
                    <p className="mb-3 text-xs text-danger-500 dark:text-danger-400">
                        {errors.preferences}
                    </p>
                )}

                <ul className="divide-y divide-slate-100 rounded-xl border border-slate-200 dark:divide-slate-800 dark:border-slate-800">
                    {types.map((type) => {
                        const Icon = type.icon;
                        const checked = Boolean(data.preferences[type.key]);

                        return (
                            <li key={type.key} className="flex items-center gap-3 p-4">
                                <span
                                    className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${type.tint}`}
                                >
                                    <Icon size={18} />
                                </span>
                                <div className="min-w-0 flex-1">
                                    <p className="text-sm font-medium text-slate-800 dark:text-slate-200">
                                        {type.label}
                                    </p>
                                    <p className="text-xs text-slate-500 dark:text-slate-400">
                                        {type.description}
                                    </p>
                                </div>
                                <Switch
                                    checked={checked}
                                    onChange={() => toggle(type.key)}
                                    label={type.label}
                                />
                            </li>
                        );
                    })}
                </ul>

                <div className="mt-6 flex justify-end gap-2 border-t border-slate-100 pt-6 dark:border-slate-800">
                    <button
                        type="submit"
                        disabled={processing}
                        className="inline-flex items-center gap-2 rounded-xl bg-primary-500 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-primary-600 disabled:opacity-50"
                    >
                        <IconDeviceFloppy size={16} />
                        {processing ? 'Menyimpan...' : 'Simpan'}
                    </button>
                </div>
            </form>
        </section>
    );
}
