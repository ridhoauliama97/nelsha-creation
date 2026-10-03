import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import DashboardLayout from '@/Layouts/DashboardLayout';
import Select from '@/Components/Dashboard/Select';
import Button from '@/Components/Dashboard/Button';
import { Head, useForm } from '@inertiajs/react';
import toast from 'react-hot-toast';
import { IconPrinter } from '@tabler/icons-react';
import { requestPrinter, disconnectPrinter, printReceipt, kickDrawer } from '@/Utils/escpos';
import { formatCurrency, formatDateTime } from '@/Utils/format';

export default function Printer({ settings }) {
    const { t } = useTranslation();
    const { data, setData, post, processing } = useForm({
        printer_auto_print: settings.printer_auto_print || false,
        printer_paper_size: settings.printer_paper_size || '80mm',
    });
    const [printerConnected, setPrinterConnected] = useState(false);
    const [printerBusy, setPrinterBusy] = useState(false);

    const handleConnect = async () => {
        setPrinterBusy(true);
        try {
            await requestPrinter();
            setPrinterConnected(true);
            toast.success(t('settings.printer.connected'));
        } catch (e) {
            toast.error(e.message || t('settings.printer.connectFailed'));
        } finally {
            setPrinterBusy(false);
        }
    };

    const handleTestPrint = async () => {
        setPrinterBusy(true);
        try {
            await printReceipt(
                {
                    store_name: t('settings.printer.testPrintName'),
                    invoice: 'TEST-001',
                    created_at: formatDateTime(new Date()),
                    items: [
                        {
                            qty: 1,
                            name: t('settings.printer.testPrintItem'),
                            price: 1000,
                        },
                    ],
                    // Receipts are physical paper, so the money format stays in the
                    // currency's own locale rather than following the UI language.
                    money: (v) => formatCurrency(v),
                    subtotal: 1000,
                    discount_total: 0,
                    tax_total: 0,
                    shipping_cost: 0,
                    grand_total: 1000,
                    payment_method_label: t('transactions.paymentMethods.cash'),
                    cash_received: 1000,
                    change: 0,
                },
                data.printer_paper_size
            );
            toast.success(t('settings.printer.testPrintSent'));
        } catch (e) {
            toast.error(e.message || t('settings.printer.testPrintFailed'));
        } finally {
            setPrinterBusy(false);
        }
    };

    const handleKickDrawer = async () => {
        setPrinterBusy(true);
        try {
            await kickDrawer();
            toast.success(t('settings.printer.drawerOpened'));
        } catch (e) {
            toast.error(e.message || t('settings.printer.drawerFailed'));
        } finally {
            setPrinterBusy(false);
        }
    };

    const handleDisconnect = async () => {
        await disconnectPrinter();
        setPrinterConnected(false);
    };

    const submit = (e) => {
        e.preventDefault();
        post(route('settings.printer.update'), {
            preserveScroll: true,
            onSuccess: () => toast.success(t('settings.printer.saveSuccess')),
            onError: () => toast.error(t('settings.printer.saveFailed')),
        });
    };

    return (
        <>
            <Head title={t('settings.printer.title')} />
            <div className="space-y-6">
                <div>
                    <h1 className="flex items-center gap-2 text-2xl font-bold text-slate-900 dark:text-white">
                        <IconPrinter size={28} className="text-primary-500" />
                        {t('settings.printer.title')}
                    </h1>
                    <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                        {t('settings.printer.subtitle')}
                    </p>
                </div>

                <form
                    onSubmit={submit}
                    className="max-w-lg space-y-6 rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900"
                >
                    <div>
                        <label className="mb-2 block text-sm font-semibold text-slate-700 dark:text-slate-300">
                            {t('settings.printer.paperSize')}
                        </label>
                        <Select
                            value={data.printer_paper_size}
                            onChange={(value) => setData('printer_paper_size', value)}
                            options={[
                                {
                                    value: '80mm',
                                    label: t('settings.printer.paperSizes.80mm'),
                                },
                                {
                                    value: '58mm',
                                    label: t('settings.printer.paperSizes.58mm'),
                                },
                            ]}
                            className="w-full"
                        />
                    </div>

                    <label className="flex cursor-pointer items-center gap-3 text-sm text-slate-700 dark:text-slate-300">
                        <input
                            type="checkbox"
                            checked={data.printer_auto_print}
                            onChange={(e) => setData('printer_auto_print', e.target.checked)}
                            className="rounded border-slate-300 text-primary-600 focus:ring-primary-500"
                        />
                        {t('settings.printer.autoPrintHint')}
                    </label>

                    <div className="space-y-3 border-t border-slate-100 pt-4 dark:border-slate-800">
                        <p className="text-sm text-slate-500">{t('settings.printer.webusbHint')}</p>
                        <div className="flex flex-wrap gap-2">
                            {!printerConnected ? (
                                <Button
                                    type="button"
                                    onClick={handleConnect}
                                    disabled={printerBusy}
                                    label={t('settings.printer.connect')}
                                    className="border border-primary-500 text-primary-600 hover:bg-primary-50 dark:hover:bg-primary-950/30"
                                />
                            ) : (
                                <>
                                    <Button
                                        type="button"
                                        onClick={handleTestPrint}
                                        disabled={printerBusy}
                                        label={t('settings.printer.testPrint')}
                                        className="border border-primary-500 text-primary-600 hover:bg-primary-50 dark:hover:bg-primary-950/30"
                                    />
                                    <Button
                                        type="button"
                                        onClick={handleKickDrawer}
                                        disabled={printerBusy}
                                        label={t('settings.printer.openDrawer')}
                                        className="border border-slate-300 text-slate-600 hover:bg-slate-50 dark:border-slate-600 dark:text-slate-300 dark:hover:bg-slate-800"
                                    />
                                    <Button
                                        type="button"
                                        onClick={handleDisconnect}
                                        label={t('settings.printer.disconnect')}
                                        className="border border-danger-300 text-danger-600 hover:bg-danger-50 dark:hover:bg-danger-950/30"
                                    />
                                </>
                            )}
                        </div>
                        <Button
                            type="submit"
                            processing={processing}
                            label={t('settings.printer.save')}
                            className="bg-primary-500 text-white hover:bg-primary-600"
                        />
                    </div>
                </form>
            </div>
        </>
    );
}

Printer.layout = (page) => <DashboardLayout children={page} />;
