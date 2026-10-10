import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import DashboardLayout from '@/Layouts/DashboardLayout';
import { Head, router, usePage, useForm } from '@inertiajs/react';
import Button from '@/Components/Dashboard/Button';
import Modal from '@/Components/Dashboard/Modal';
import Input from '@/Components/Dashboard/Input';
import toast from 'react-hot-toast';
import { IconCreditCard, IconPlus, IconEdit, IconTrash, IconStar } from '@tabler/icons-react';

export default function CustomerBankAccounts({ accounts }) {
    const { t } = useTranslation();
    const { flash } = usePage().props;

    const [showModal, setShowModal] = useState(false);
    const [editing, setEditing] = useState(null);
    const [deleting, setDeleting] = useState(null);
    const { data, setData, post, put, processing, errors, reset } = useForm({
        bank_name: '',
        account_number: '',
        account_name: '',
        is_default: false,
    });

    useEffect(() => {
        if (flash?.success) toast.success(flash.success);
        if (flash?.error) toast.error(flash.error);
    }, [flash?.success, flash?.error]);

    const openCreate = () => {
        setEditing(null);
        reset({
            bank_name: '',
            account_number: '',
            account_name: '',
            is_default: accounts.length === 0,
        });
        setShowModal(true);
    };

    const openEdit = (acc) => {
        setEditing(acc);
        setData({
            bank_name: acc.bank_name,
            account_number: acc.account_number,
            account_name: acc.account_name,
            is_default: acc.is_default,
        });
        setShowModal(true);
    };

    const submit = (e) => {
        e.preventDefault();
        const options = {
            preserveScroll: true,
            onSuccess: () => {
                setShowModal(false);
                reset();
            },
            onError: () => {},
        };
        if (editing) {
            put(route('customer.bank-accounts.update', editing.id), options);
        } else {
            post(route('customer.bank-accounts.store'), options);
        }
    };

    const remove = () => {
        router.delete(route('customer.bank-accounts.destroy', deleting.id), {
            preserveScroll: true,
        });
        setDeleting(null);
    };

    return (
        <>
            <Head title={t('customerDashboard.bank.title')} />
            <div className="space-y-6">
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                        <h1 className="flex items-center gap-2 text-2xl font-bold text-slate-900 dark:text-white">
                            <IconCreditCard size={26} className="text-primary-500" />
                            {t('customerDashboard.bank.title')}
                        </h1>
                        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                            {t('customerDashboard.bank.subtitle')}
                        </p>
                    </div>
                    <Button
                        type="link"
                        icon={<IconPlus size={18} />}
                        label={t('customerDashboard.bank.add')}
                        onClick={openCreate}
                    />
                </div>

                {accounts?.length > 0 ? (
                    <div className="grid gap-3 sm:grid-cols-2">
                        {accounts.map((acc) => (
                            <div
                                key={acc.id}
                                className="flex items-start justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900"
                            >
                                <div>
                                    <p className="flex items-center gap-2 font-semibold text-slate-900 dark:text-white">
                                        {acc.bank_name}
                                        {acc.is_default && (
                                            <span className="inline-flex items-center gap-1 rounded-md bg-success-100 px-2 py-0.5 text-xs font-medium text-success-700 dark:bg-success-900/50 dark:text-success-400">
                                                <IconStar size={12} />
                                                {t('customerDashboard.bank.default')}
                                            </span>
                                        )}
                                    </p>
                                    <p className="font-mono text-sm text-slate-700 dark:text-slate-300">
                                        {acc.account_number}
                                    </p>
                                    <p className="text-xs text-slate-400">{acc.account_name}</p>
                                </div>
                                <div className="flex items-center gap-2">
                                    <button
                                        type="button"
                                        onClick={() => openEdit(acc)}
                                        className="rounded-lg border border-warning-200 bg-warning-100 p-1.5 text-warning-700 hover:bg-warning-200 dark:border-warning-800 dark:bg-warning-900/40 dark:text-warning-300"
                                        aria-label={t('common.buttons.edit')}
                                    >
                                        <IconEdit size={15} />
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setDeleting(acc)}
                                        className="rounded-lg border border-danger-200 bg-danger-100 p-1.5 text-danger-700 hover:bg-danger-200 dark:border-danger-800 dark:bg-danger-900/40 dark:text-danger-300"
                                        aria-label={t('common.buttons.delete')}
                                    >
                                        <IconTrash size={15} />
                                    </button>
                                </div>
                            </div>
                        ))}
                    </div>
                ) : (
                    <div className="rounded-2xl border border-slate-200 bg-white py-14 text-center dark:border-slate-800 dark:bg-slate-900">
                        <IconCreditCard className="mx-auto mb-3 h-12 w-12 text-slate-300 dark:text-slate-600" />
                        <p className="text-slate-500 dark:text-slate-400">
                            {t('customerDashboard.bank.empty')}
                        </p>
                    </div>
                )}

                {/* Add / edit modal */}
                <Modal show={showModal} onClose={() => setShowModal(false)} maxWidth="md">
                    <form onSubmit={submit} className="space-y-4">
                        <h3 className="font-semibold text-slate-900 dark:text-white">
                            {editing
                                ? t('customerDashboard.bank.editTitle')
                                : t('customerDashboard.bank.addTitle')}
                        </h3>

                        <Input
                            label={t('customerDashboard.bank.fields.bankName')}
                            value={data.bank_name}
                            onChange={(e) => setData('bank_name', e.target.value)}
                            errors={errors.bank_name}
                            placeholder="BCA"
                            required
                        />
                        <Input
                            label={t('customerDashboard.bank.fields.accountNumber')}
                            value={data.account_number}
                            onChange={(e) => setData('account_number', e.target.value)}
                            errors={errors.account_number}
                            placeholder="1234567890"
                            required
                        />
                        <Input
                            label={t('customerDashboard.bank.fields.accountName')}
                            value={data.account_name}
                            onChange={(e) => setData('account_name', e.target.value)}
                            errors={errors.account_name}
                            placeholder="NAMA PEMILIK"
                            required
                        />

                        <label className="flex cursor-pointer items-center gap-2 text-sm text-slate-700 dark:text-slate-300">
                            <input
                                type="checkbox"
                                checked={data.is_default}
                                onChange={(e) => setData('is_default', e.target.checked)}
                                className="rounded border-slate-300 text-primary-600 focus:ring-primary-500"
                            />
                            {t('customerDashboard.bank.setDefault')}
                        </label>

                        <div className="flex justify-end gap-2 border-t border-slate-100 pt-4 dark:border-slate-800">
                            <Button type="button" onClick={() => setShowModal(false)}>
                                {t('common.buttons.cancel')}
                            </Button>
                            <Button
                                type="submit"
                                processing={processing}
                                label={t('common.buttons.save')}
                            />
                        </div>
                    </form>
                </Modal>

                {/* Delete confirmation */}
                <Modal show={deleting} onClose={() => setDeleting(null)} maxWidth="sm">
                    <div className="flex items-start gap-4">
                        <IconTrash className="mt-1 h-8 w-8 text-danger-500" />
                        <div>
                            <h3 className="font-semibold text-slate-900 dark:text-white">
                                {t('customerDashboard.bank.deleteTitle')}
                            </h3>
                            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                                {deleting?.bank_name} — {deleting?.account_number}
                            </p>
                        </div>
                    </div>
                    <div className="mt-6 flex justify-end gap-2">
                        <Button type="button" onClick={() => setDeleting(null)}>
                            {t('common.buttons.cancel')}
                        </Button>
                        <Button type="delete" onClick={remove}>
                            {t('common.buttons.delete')}
                        </Button>
                    </div>
                </Modal>
            </div>
        </>
    );
}

CustomerBankAccounts.layout = (page) => <DashboardLayout children={page} />;
