import { useEffect, useState } from "react";
import { useTranslation } from 'react-i18next';
import { Head } from "@inertiajs/react";
import { IconCheck, IconClock, IconX, IconRefresh } from "@tabler/icons-react";

const fmt = (v) => Number(v || 0).toLocaleString("id-ID", { style: "currency", currency: "IDR", minimumFractionDigits: 0 });

// A factory, not a constant: `t` is a hook and cannot be called at module scope.
// `color` and `icon` stay put — a class list and a component reference are not copy.
const STATUS_CONFIG = (t) => ({
    submitted: {
        label: t('dineIn.public.statuses.submitted'),
        color: "bg-amber-100 text-amber-700",
        icon: IconClock,
        desc: t('dineIn.public.statuses.submittedHint'),
    },
    accepted: {
        label: t('dineIn.public.statuses.accepted'),
        color: "bg-primary-100 text-primary-700",
        icon: IconCheck,
        desc: t('dineIn.public.statuses.acceptedHint'),
    },
    completed: {
        label: t('dineIn.public.statuses.completed'),
        color: "bg-emerald-100 text-emerald-700",
        icon: IconCheck,
        desc: t('dineIn.public.statuses.completedHint'),
    },
    rejected: {
        label: t('dineIn.public.statuses.rejected'),
        color: "bg-rose-100 text-rose-700",
        icon: IconX,
        desc: t('dineIn.public.statuses.rejectedHint'),
    },
    cancelled: {
        label: t('dineIn.public.statuses.cancelled'),
        color: "bg-slate-100 text-slate-500",
        icon: IconX,
        desc: t('dineIn.public.statuses.cancelledHint'),
    },
});

export default function DineOrderStatus({ order, table, storeName }) {
    const { t } = useTranslation();
    const [currentOrder, setCurrentOrder] = useState(order);
    const [refreshing, setRefreshing] = useState(false);
    const [pollError, setPollError] = useState(null);

    useEffect(() => {
        if (currentOrder.status === "submitted") {
            // Previously every failure was swallowed, so a broken status endpoint left
            // the customer staring at a permanent "Menunggu" spinner. Give up after a
            // few attempts instead of polling a dead endpoint forever.
            const MAX_ATTEMPTS = 3;
            let attempts = 0;

            const interval = setInterval(async () => {
                setRefreshing(true);
                try {
                    const res = await fetch(route("dine-order.status-check", currentOrder.access_token), {
                        headers: { Accept: "application/json" },
                    });
                    if (!res.ok) throw new Error(`HTTP ${res.status}`);

                    const data = await res.json();
                    if (data.order) {
                        // status-check returns minimal scalar fields — merge so items/product rows from the initial render are kept
                        setCurrentOrder((prev) => ({ ...prev, ...data.order }));
                        if (data.order.status !== "submitted") {
                            clearInterval(interval);
                        }
                    }
                    setPollError(null);
                } catch {
                    attempts += 1;
                    if (attempts >= MAX_ATTEMPTS) {
                        clearInterval(interval);
                        setPollError(
                            t('dineIn.public.pollFailed')
                        );
                    }
                }
                setRefreshing(false);
            }, 5000);
            return () => clearInterval(interval);
        }
    }, [currentOrder.status, currentOrder.access_token]);

    const status = STATUS_CONFIG(t)[currentOrder.status] ?? {
        label: currentOrder.status,
        color: "bg-slate-100 text-slate-600",
        icon: IconClock,
        desc: "",
    };
    const StatusIcon = status.icon;

    return (
        <>
            <Head title={`Status Pesanan — ${storeName}`} />
            <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center px-4 py-8">
                <div className="w-full max-w-md bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
                    <div className="bg-gradient-to-r from-primary-500 to-primary-700 px-6 py-5 text-white text-center">
                        <p className="text-sm opacity-80">{t('dineIn.public.breadcrumb')}</p>
                        <p className="text-lg font-bold mt-1">
                            {t('dineIn.public.tableLabel', { name: table.name })}
                        </p>
                        <p className="text-xs opacity-80 mt-1">{storeName}</p>
                    </div>

                    <div className="p-6">
                        <div className={`flex items-center gap-3 p-4 rounded-xl ${status.color} mb-6`}>
                            <StatusIcon size={24} />
                            <div>
                                <p className="font-semibold">{status.label}</p>
                                <p className="text-sm opacity-80">{status.desc}</p>
                            </div>
                        </div>

                        <div className="space-y-2 mb-4">
                            {(currentOrder.items ?? []).map((item) => (
                                <div key={item.id} className="flex justify-between items-center py-2 border-b border-slate-100 last:border-0">
                                    <div className="flex items-center gap-2">
                                        <span className="w-6 h-6 rounded-full bg-slate-100 flex items-center justify-center text-xs font-medium text-slate-600">
                                            {item.qty}
                                        </span>
                                        <span className="text-sm text-slate-700">{item.product?.title ?? "Produk"}</span>
                                    </div>
                                    <span className="text-sm text-slate-600">
                                        {fmt(item.price)}
                                    </span>
                                </div>
                            ))}
                        </div>

                        <div className="flex justify-between items-center pt-3 border-t border-slate-200">
                            <span className="font-semibold text-slate-700">
                                {t('common.labels.total')}
                            </span>
                            <span className="font-bold text-lg text-primary-600">{fmt(currentOrder.subtotal)}</span>
                        </div>

                        {currentOrder.notes && (
                            <div className="mt-4 p-3 bg-slate-50 rounded-lg">
                                <p className="text-xs text-slate-500 mb-1">
                                    {t('dineIn.public.noteLabel')}
                                </p>
                                <p className="text-sm text-slate-700">{currentOrder.notes}</p>
                            </div>
                        )}

                        <div className="mt-4 flex flex-col gap-2">
                            <div className="flex items-center justify-between text-xs text-slate-400">
                                <span>
                                    {t('dineIn.public.orderNumber', {
                                        id: currentOrder.id,
                                    })}
                                </span>
                                <button
                                    onClick={() => window.location.reload()}
                                    className="flex items-center gap-1 hover:text-slate-600 transition-colors"
                                >
                                    <IconRefresh size={12} className={refreshing ? "animate-spin" : ""} />
                                    {t('common.buttons.refresh')}
                                </button>
                            </div>
                            {pollError && (
                                <p className="mt-2 text-xs text-amber-600 dark:text-amber-400">
                                    {pollError}
                                </p>
                            )}
                        </div>
                    </div>
                </div>
            </div>
        </>
    );
}
