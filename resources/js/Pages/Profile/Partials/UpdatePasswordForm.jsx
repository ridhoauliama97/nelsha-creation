import { useForm } from '@inertiajs/react';
import { useTranslation } from 'react-i18next';
import toast from 'react-hot-toast';
import { IconLock } from '@tabler/icons-react';
import Input from '@/Components/Dashboard/Input';

export default function UpdatePasswordForm() {
    const { t } = useTranslation();
    const { data, setData, errors, put, reset, processing, recentlySuccessful } = useForm({
        current_password: '',
        password: '',
        password_confirmation: '',
    });

    const updatePassword = (e) => {
        e.preventDefault();

        put(route('password.update'), {
            preserveScroll: true,
            onSuccess: () => {
                reset();
                toast.success('Kata sandi diperbarui');
            },
            onError: (errors) => {
                if (errors.password) {
                    reset('password', 'password_confirmation');
                    document.getElementById('new_password')?.focus();
                }

                if (errors.current_password) {
                    reset('current_password');
                    document.getElementById('current_password')?.focus();
                }
            },
        });
    };

    return (
        <section>
            <header className="mb-6">
                <h2 className="flex items-center gap-2 text-sm font-semibold text-slate-700 dark:text-slate-300">
                    <IconLock size={16} />
                    {t('profile.password.title')}
                </h2>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                    {t('profile.password.hint')}
                </p>
            </header>

            <form onSubmit={updatePassword} className="space-y-4">
                <Input
                    id="current_password"
                    type="password"
                    label={t('profile.password.currentLabel')}
                    placeholder={t('profile.password.currentPlaceholder')}
                    value={data.current_password}
                    onChange={(e) => setData('current_password', e.target.value)}
                    errors={errors.current_password}
                    autoComplete="current-password"
                />
                <Input
                    id="new_password"
                    type="password"
                    label={t('profile.password.newLabel')}
                    placeholder={t('profile.password.newPlaceholder')}
                    value={data.password}
                    onChange={(e) => setData('password', e.target.value)}
                    errors={errors.password}
                    autoComplete="new-password"
                />
                <Input
                    id="password_confirmation"
                    type="password"
                    label={t('profile.password.confirmLabel')}
                    placeholder={t('profile.password.confirmPlaceholder')}
                    value={data.password_confirmation}
                    onChange={(e) => setData('password_confirmation', e.target.value)}
                    errors={errors.password_confirmation}
                    autoComplete="new-password"
                />

                <div className="flex items-center justify-end gap-3 pt-2">
                    {recentlySuccessful && (
                        <span className="text-xs font-medium text-success-600 dark:text-success-400">
                            {t('profile.password.saved')}
                        </span>
                    )}
                    <button
                        type="submit"
                        disabled={processing}
                        className="inline-flex items-center gap-2 rounded-xl bg-primary-500 px-5 py-2.5 font-medium text-white transition-colors hover:bg-primary-600 disabled:opacity-50"
                    >
                        {processing ? t('common.labels.processing') : t('profile.password.submit')}
                    </button>
                </div>
            </form>
        </section>
    );
}
