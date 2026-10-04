import DashboardLayout from '@/Layouts/DashboardLayout';
import { useTranslation } from 'react-i18next';
import { Head, router } from '@inertiajs/react';
import Button from '@/Components/Dashboard/Button';
import { IconClock, IconCheck, IconX, IconDatabaseOff } from '@tabler/icons-react';
import { useAuthorization } from '@/Utils/authorization';
import toast from 'react-hot-toast';

const STATUS_CONFIG = (t) => ({
    submitted: {
        label: t('dineIn.orders.statuses.submitted'),
        color: 'bg-warning-100 text-warning-700 dark:bg-warning-900/50 dark:text-warning-400',
        icon: IconClock,
    },
    accepted: {
        label: t('dineIn.orders.statuses.accepted'),
        color: 'bg-primary-100 text-primary-700 dark:bg-primary-900/50 dark:text-primary-400',
        icon: IconCheck,
    },
    completed: {
        label: t('dineIn.orders.statuses.completed'),
        color: 'bg-success-100 text-success-700 dark:bg-success-900/50 dark:text-success-400',
        icon: IconCheck,
    },
    rejected: {
        label: t('dineIn.orders.statuses.rejected'),
        color: 'bg-danger-100 text-danger-700 dark:bg-danger-900/50 dark:text-danger-400',
        icon: IconX,
    },
    cancelled: {
        label: t('dineIn.orders.statuses.cancelled'),
        color: 'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400',
        icon: IconX,
    },
});

const PAY_CONFIG = (t) => ({
    pay_at_counter: {
        label: t('dineIn.orders.payModes.atCounter'),
        color: 'text-slate-600 dark:text-slate-400',
    },
    pay_online: {
        label: t('dineIn.orders.payModes.online'),
        color: 'text-primary-600 dark:text-primary-400',
    },
});

export default function Index({ orders }) {
    const { t } = useTranslation();
    const { can } = useAuthorization();
    const canProcess = can('dine-orders-process');

    const handleAccept = (order) => {
        if (!confirm(t('dineIn.orders.acceptConfirm'))) return;
        router.post(
            route('dine-orders.accept', order.id),
            {},
            {
                onSuccess: () => toast.success(t('dineIn.orders.acceptedToast')),
                onError: () => toast.error(t('dineIn.orders.acceptFailed')),
            }
        );
    };

    const handleReject = (order) => {
        const reason = prompt(t('dineIn.orders.rejectReasonPrompt'));
        if (reason === null) return;
        router.post(
            route('dine-orders.reject', order.id),
            { reason },
            {
                onSuccess: () => toast.success(t('dineIn.orders.rejectedToast')),
                onError: () => toast.error(t('dineIn.orders.rejectFailed')),
            }
        );
    };

    return (
        <>
            <Head title={t('dineIn.orders.headTitle')} />

            <div className="mb-6">
                <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
                    <div>
                        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
                            {t('dineIn.orders.headTitle')}
                        </h1>
                        <p className="text-sm text-slate-500 dark:text-slate-400">
                            {orders.length} pesanan
                        </p>
                    </div>
                </div>
            </div>

            {orders.length > 0 ? (
                <div className="space-y-4">
                    {orders.map((order) => {
                        const status = STATUS_CONFIG(t)[order.status] ?? {
                            label: order.status,
                            color: 'bg-slate-100 text-slate-500',
                            icon: IconClock,
                        };
                        const StatusIcon = status.icon;
                        const pay = PAY_CONFIG(t)[order.payment_option] ?? {
                            label: order.payment_option,
                            color: 'text-slate-500',
                        };

                        return (
                            <div
                                key={order.id}
                                className="overflow-hidden rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900"
                            >
                                <div className="border-b border-slate-100 p-4 dark:border-slate-800">
                                    <div className="flex flex-col items-start justify-between gap-3 sm:flex-row sm:items-center">
                                        <div>
                                            <div className="mb-1 flex items-center gap-2">
                                                <span className="font-semibold text-slate-800 dark:text-slate-200">
                                                    {order.table?.name ?? 'Meja'}
                                                </span>
                                                <span
                                                    className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium ${status.color}`}
                                                >
                                                    <StatusIcon size={12} />
                                                    {status.label}
                                                </span>
                                            </div>
                                            <div className="flex items-center gap-4 text-sm text-slate-500 dark:text-slate-400">
                                                <span>{order.item_count} item</span>
                                                <span>
                                                    Subtotal: Rp{' '}
                                                    {Number(order.subtotal ?? 0).toLocaleString(
                                                        'id-ID'
                                                    )}
                                                </span>
                                                <span className={pay.color}>{pay.label}</span>
                                            </div>
                                        </div>
                                        <div className="flex gap-2">
                                            {canProcess && order.status === 'submitted' && (
                                                <>
                                                    <Button
                                                        type={'button'}
                                                        label={t('common.buttons.approve')}
                                                        icon={
                                                            <IconCheck
                                                                size={16}
                                                                strokeWidth={1.5}
                                                            />
                                                        }
                                                        className={
                                                            'bg-success-500 text-white hover:bg-success-600'
                                                        }
                                                        onClick={() => handleAccept(order)}
                                                    />
                                                    <Button
                                                        type={'button'}
                                                        label={t('common.buttons.deny')}
                                                        icon={<IconX size={16} strokeWidth={1.5} />}
                                                        className={
                                                            'border border-danger-200 text-danger-600 hover:bg-danger-50 dark:border-danger-800 dark:text-danger-400'
                                                        }
                                                        onClick={() => handleReject(order)}
                                                    />
                                                </>
                                            )}
                                        </div>
                                    </div>
                                </div>

                                <div className="p-4">
                                    <div className="space-y-2">
                                        {(order.items ?? []).map((item) => (
                                            <div
                                                key={item.id}
                                                className="flex items-center justify-between border-b border-slate-50 py-2 last:border-0 dark:border-slate-800"
                                            >
                                                <div>
                                                    <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
                                                        {item.product?.title ?? 'Produk'}
                                                    </p>
                                                    {item.note && (
                                                        <p className="mt-0.5 text-xs text-slate-400">
                                                            Catatan: {item.note}
                                                        </p>
                                                    )}
                                                </div>
                                                <div className="text-right">
                                                    <p className="text-sm text-slate-700 dark:text-slate-300">
                                                        {item.qty}x Rp{' '}
                                                        {Number(item.price).toLocaleString('id-ID')}
                                                    </p>
                                                </div>
                                            </div>
                                        ))}
                                    </div>

                                    {order.notes && (
                                        <div className="mt-3 border-t border-slate-100 pt-3 dark:border-slate-800">
                                            <p className="text-sm text-slate-500 dark:text-slate-400">
                                                <span className="font-medium">Catatan:</span>{' '}
                                                {order.notes}
                                            </p>
                                        </div>
                                    )}

                                    <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-3 dark:border-slate-800">
                                        <span className="text-xs text-slate-400">
                                            {order.created_at}
                                        </span>
                                        <span className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                                            Total: Rp{' '}
                                            {Number(order.subtotal ?? 0).toLocaleString('id-ID')}
                                        </span>
                                    </div>
                                </div>
                            </div>
                        );
                    })}
                </div>
            ) : (
                <div className="flex flex-col items-center justify-center rounded-2xl border border-slate-200 bg-white py-16 dark:border-slate-800 dark:bg-slate-900">
                    <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-slate-100 dark:bg-slate-800">
                        <IconDatabaseOff size={32} className="text-slate-400" strokeWidth={1.5} />
                    </div>
                    <h3 className="mb-1 text-lg font-medium text-slate-800 dark:text-slate-200">
                        {t('dineIn.orders.emptyTitle')}
                    </h3>
                    <p className="text-sm text-slate-500 dark:text-slate-400">
                        {t('dineIn.orders.emptyHint')}
                    </p>
                </div>
            )}
        </>
    );
}

Index.layout = (page) => <DashboardLayout children={page} />;
