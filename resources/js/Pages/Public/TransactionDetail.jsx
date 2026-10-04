import React from "react";
import { useTranslation } from 'react-i18next';
import { Head } from "@inertiajs/react";
import GuestLayout from "@/Layouts/GuestLayout";

const formatPrice = (v = 0) => Number(v || 0).toLocaleString("id-ID", { style: "currency", currency: "IDR", minimumFractionDigits: 0 });
const formatDate = (v) => v ? new Date(v).toLocaleString("id-ID", { dateStyle: "full", timeStyle: "short" }) : "-";

const statusBadge = (status, t) => {
    const styles = { paid: "bg-emerald-100 text-emerald-700", pending: "bg-amber-100 text-amber-700", unpaid: "bg-rose-100 text-rose-700", pending_approval: "bg-slate-100 text-slate-700" };
    // `t` is passed in: statusBadge is a plain module-scope function, so it
    // cannot call the hook itself.
    const labels = {
        paid: t("receipt.public.statuses.paid"),
        pending: t("receipt.public.statuses.pending"),
        unpaid: t("receipt.public.statuses.unpaid"),
        pending_approval: t("receipt.public.statuses.awaitingApproval"),
    };
    return <span className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${styles[status] || "bg-slate-100 text-slate-600"}`}>{labels[status] || status}</span>;
};

export default function TransactionDetail({ transaction, token }) {
    const { t } = useTranslation();
    const [submitting, setSubmitting] = React.useState(false);

    /**
     * Posts to the payment route with a native form.
     *
     * `router.post` is deliberately avoided: the controller redirects to the
     * gateway's external `payment_url`, and a native form guarantees a full-page
     * hand-off instead of an Inertia round-trip.
     *
     * The form MUST carry Laravel's CSRF token or the POST fails with 419. The
     * token has to come from the `csrf-token` meta tag rendered by app.blade.php.
     * The XSRF-TOKEN cookie is NOT usable here: Laravel encrypts it, so the value
     * is a base64 blob rather than the plain session token.
     */
    const submitPayment = () => {
        const csrfToken = document.querySelector(
            'meta[name="csrf-token"]'
        )?.content;

        if (!csrfToken) {
            alert(t("receipt.public.sessionExpired"));
            return;
        }

        setSubmitting(true);

        const form = document.createElement("form");
        form.method = "POST";
        form.action = route("portal.receivable.pay", [
            transaction.receivable.id,
            { token },
        ]);

        const tokenInput = document.createElement("input");
        tokenInput.type = "hidden";
        tokenInput.name = "_token";
        tokenInput.value = csrfToken;
        form.appendChild(tokenInput);

        document.body.appendChild(form);
        form.submit();
    };

    return (
        <>
            <Head
                title={t('receipt.public.headTitle', {
                    invoice: transaction.invoice,
                })}
            />
            <div className="min-h-screen bg-slate-50 py-8 px-4">
                <div className="max-w-lg mx-auto bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
                    <div className="bg-gradient-to-r from-primary-500 to-primary-700 px-6 py-5 text-white text-center">
                        <p className="text-sm opacity-80">
                            {t("transactions.invoice").toUpperCase()}
                        </p>
                        <p className="text-xl font-bold mt-1">{transaction.invoice}</p>
                        <p className="text-sm opacity-80 mt-1">{formatDate(transaction.created_at)}</p>
                    </div>

                    <div className="p-6 space-y-4">
                        <div className="flex justify-between items-center">
                            <span className="text-slate-500">{t("common.labels.status")}</span>
                            {statusBadge(transaction.payment_status, t)}
                        </div>

                        <div className="border-t border-slate-100 pt-4">
                            <p className="text-xs font-semibold uppercase tracking-wide text-slate-400 mb-2">{t("common.columns.item")}</p>
                            {transaction.details.map((item, i) => (
                                <div key={i} className="flex justify-between py-1.5 text-sm">
                                    <span className="text-slate-700">{item.product_title} x{item.qty}</span>
                                    <span className="font-medium">{formatPrice(item.price)}</span>
                                </div>
                            ))}
                        </div>

                        <div className="border-t border-slate-100 pt-4 space-y-1.5 text-sm">
                            <div className="flex justify-between text-slate-500"><span>{t("transactions.subtotal")}</span><span>{formatPrice(transaction.grand_total + transaction.discount - (transaction.shipping_cost || 0) - (transaction.tax_total || 0))}</span></div>
                            {transaction.discount > 0 && <div className="flex justify-between text-slate-500"><span>{t("common.labels.discount")}</span><span>-{formatPrice(transaction.discount)}</span></div>}
                            {transaction.tax_total > 0 && <div className="flex justify-between text-slate-500"><span>{t("common.columns.vat")}</span><span>{formatPrice(transaction.tax_total)}</span></div>}
                            {transaction.shipping_cost > 0 && <div className="flex justify-between text-slate-500"><span>{t("transactions.shippingCost")}</span><span>{formatPrice(transaction.shipping_cost)}</span></div>}
                            <div className="flex justify-between font-bold text-lg pt-2 border-t border-slate-200">
                                <span>{t("common.labels.total")}</span>
                                <span className="text-primary-600">{formatPrice(transaction.grand_total)}</span>
                            </div>
                        </div>

                        {transaction.payment_method === "cash" && transaction.cash > 0 && (
                            <div className="border-t border-slate-100 pt-4 space-y-1.5 text-sm">
                                <div className="flex justify-between text-slate-500"><span>{t("transactions.print.paymentMethods.cash")}</span><span>{formatPrice(transaction.cash)}</span></div>
                                {transaction.change > 0 && <div className="flex justify-between text-slate-500"><span>{t("transactions.change")}</span><span>{formatPrice(transaction.change)}</span></div>}
                            </div>
                        )}

                        {transaction.receivable && transaction.receivable.status !== "paid" && (
                            <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 space-y-3">
                                <p className="text-sm font-semibold text-amber-800">
                                    {t("receipt.public.remainingDue")}
                                </p>
                                <div className="flex justify-between text-sm">
                                    <span className="text-amber-700">Jatuh tempo: {formatDate(transaction.receivable.due_date)}</span>
                                    <span className="font-bold text-amber-900">{formatPrice(transaction.receivable.remaining)}</span>
                                </div>
                                <button
                                    type="button"
                                    disabled={submitting}
                                    className="block w-full text-center px-4 py-2.5 rounded-xl bg-primary-500 hover:bg-primary-600 disabled:opacity-60 disabled:cursor-not-allowed text-white text-sm font-medium transition-colors border-0 cursor-pointer"
                                    onClick={() => submitPayment()}
                                >
                                    {submitting
                                        ? t("common.labels.processing")
                                        : t("receipt.public.payNow")}
                                </button>
                            </div>
                        )}
                    </div>

                    <div className="px-6 py-4 border-t border-slate-100 text-center text-xs text-slate-400">
                        {t("transactions.print.thankYou")}
                    </div>
                </div>
            </div>
        </>
    );
}

TransactionDetail.layout = (page) => <GuestLayout children={page} />;
