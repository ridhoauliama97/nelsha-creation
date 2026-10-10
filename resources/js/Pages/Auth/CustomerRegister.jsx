import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Head, Link, useForm } from '@inertiajs/react';
import AuthBotGuardFields from '@/Components/AuthBotGuardFields';
import {
    IconShoppingCart,
    IconUser,
    IconMail,
    IconLock,
    IconEye,
    IconEyeOff,
    IconLoader2,
    IconPhone,
    IconMapPin,
    IconPhoto,
    IconBuildingBank,
} from '@tabler/icons-react';

export default function CustomerRegister({ botGuard }) {
    const { t } = useTranslation();
    const honeypotField = botGuard?.honeypot_field || 'company_website';
    const tokenField = botGuard?.token_field || 'bot_guard_token';
    const { data, setData, post, processing, errors, reset, progress } = useForm({
        name: '',
        email: '',
        password: '',
        password_confirmation: '',
        no_telp: '',
        address: '',
        avatar: null,
        [honeypotField]: '',
        [tokenField]: botGuard?.token || '',
    });
    const [showPassword, setShowPassword] = useState(false);
    const [showConfirmPassword, setShowConfirmPassword] = useState(false);
    const [avatarPreview, setAvatarPreview] = useState(null);

    useEffect(() => {
        return () => {
            reset('password', 'password_confirmation');
            if (avatarPreview) URL.revokeObjectURL(avatarPreview);
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    const submit = (e) => {
        e.preventDefault();
        post(route('customer-register.store'), { preserveScroll: true });
    };

    const inputClass = (field) =>
        `h-12 w-full rounded-xl border-2 pl-12 pr-4 ${
            errors[field]
                ? 'border-danger-500 focus:border-danger-500'
                : 'border-slate-200 focus:border-primary-500 dark:border-slate-700'
        } bg-white text-slate-900 placeholder-slate-400 transition-all focus:ring-4 focus:ring-primary-500/20 dark:bg-slate-800 dark:text-white`;

    const passwordClass = (field) =>
        `h-12 w-full rounded-xl border-2 pl-12 pr-12 ${
            errors[field]
                ? 'border-danger-500 focus:border-danger-500'
                : 'border-slate-200 focus:border-primary-500 dark:border-slate-700'
        } bg-white text-slate-900 placeholder-slate-400 transition-all focus:ring-4 focus:ring-primary-500/20 dark:bg-slate-800 dark:text-white`;

    const labelClass = 'mb-2 block text-sm font-medium text-slate-700 dark:text-slate-300';

    return (
        <>
            <Head title={t('auth.customerRegister.meta')} />

            <div className="flex min-h-screen bg-slate-50 dark:bg-slate-950">
                {/* Left - Decoration */}
                <div className="hidden flex-1 items-center justify-center bg-gradient-to-br from-primary-500 to-primary-700 p-12 lg:flex">
                    <div className="max-w-md text-center text-white">
                        <div className="mx-auto mb-8 flex h-24 w-24 items-center justify-center rounded-2xl bg-white/20">
                            <IconBuildingBank size={48} />
                        </div>
                        <h2 className="mb-4 text-3xl font-bold">
                            {t('auth.customerRegister.joinTitle')}
                        </h2>
                        <p className="text-lg opacity-90">{t('auth.customerRegister.joinBody')}</p>
                        <div className="mt-8 space-y-3">
                            {[
                                t('auth.customerRegister.feature1'),
                                t('auth.customerRegister.feature2'),
                                t('auth.customerRegister.feature3'),
                            ].map((feature, i) => (
                                <div key={i} className="text-sm font-medium opacity-90">
                                    {feature}
                                </div>
                            ))}
                        </div>
                    </div>
                </div>

                {/* Right - Form */}
                <div className="flex flex-1 items-center justify-center p-8">
                    <div className="w-full max-w-md">
                        <div className="mb-8">
                            <Link href="/" className="mb-6 inline-flex items-center gap-3">
                                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br from-primary-500 to-primary-600">
                                    <IconShoppingCart size={24} className="text-white" />
                                </div>
                                <span className="text-2xl font-bold text-slate-900 dark:text-white">
                                    Nelsha Creations Store
                                </span>
                            </Link>
                            <Link
                                href="/toko"
                                className="mb-4 inline-block text-sm font-medium text-primary-500 hover:text-primary-600"
                            >
                                ← {t('auth.customerRegister.backToStore')}
                            </Link>
                            <h1 className="text-3xl font-bold text-slate-900 dark:text-white">
                                {t('auth.customerRegister.title')}
                            </h1>
                            <p className="mt-2 text-slate-600 dark:text-slate-400">
                                {t('auth.customerRegister.subtitle')}
                            </p>
                        </div>

                        <form onSubmit={submit} encType="multipart/form-data" className="space-y-5">
                            <AuthBotGuardFields botGuard={botGuard} data={data} setData={setData} />
                            {errors.human && (
                                <div className="rounded-xl bg-danger-50 px-4 py-3 text-sm text-danger-600 dark:bg-danger-950/40 dark:text-danger-300">
                                    {errors.human}
                                </div>
                            )}

                            {/* Avatar */}
                            <div>
                                <label className={labelClass}>
                                    {t('auth.customerRegister.avatarLabel')}
                                </label>
                                <div className="flex items-center gap-4">
                                    <div className="h-16 w-16 shrink-0 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                                        {avatarPreview ? (
                                            <img
                                                src={avatarPreview}
                                                alt={t('auth.customerRegister.avatarAlt')}
                                                className="h-full w-full object-cover"
                                            />
                                        ) : (
                                            <div className="flex h-full w-full items-center justify-center text-slate-400">
                                                <IconUser size={28} />
                                            </div>
                                        )}
                                    </div>
                                    <div className="relative">
                                        <input
                                            type="file"
                                            accept="image/jpeg,image/png,image/webp"
                                            onChange={(e) => {
                                                const file = e.target.files?.[0];
                                                setData('avatar', file);
                                                if (avatarPreview)
                                                    URL.revokeObjectURL(avatarPreview);
                                                setAvatarPreview(
                                                    file ? URL.createObjectURL(file) : null
                                                );
                                            }}
                                            className="absolute inset-0 cursor-pointer opacity-0"
                                            aria-label={t('auth.customerRegister.avatarLabel')}
                                        />
                                        <button
                                            type="button"
                                            className="inline-flex items-center gap-2 rounded-xl border-2 border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:border-primary-300 dark:border-slate-700 dark:text-slate-300"
                                        >
                                            <IconPhoto size={18} />
                                            {t('auth.customerRegister.avatarChoose')}
                                        </button>
                                    </div>
                                </div>
                                {errors.avatar && (
                                    <p className="mt-1.5 text-sm text-danger-500">
                                        {errors.avatar}
                                    </p>
                                )}
                            </div>

                            {/* Name */}
                            <div>
                                <label className={labelClass}>
                                    {t('auth.customerRegister.nameLabel')}
                                </label>
                                <div className="relative">
                                    <div className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400">
                                        <IconUser size={20} />
                                    </div>
                                    <input
                                        type="text"
                                        value={data.name}
                                        onChange={(e) => setData('name', e.target.value)}
                                        placeholder={t('auth.customerRegister.namePlaceholder')}
                                        className={inputClass('name')}
                                        required
                                    />
                                </div>
                                {errors.name && (
                                    <p className="mt-1.5 text-sm text-danger-500">{errors.name}</p>
                                )}
                            </div>

                            {/* Phone */}
                            <div>
                                <label className={labelClass}>
                                    {t('auth.customerRegister.phoneLabel')}
                                </label>
                                <div className="relative">
                                    <div className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400">
                                        <IconPhone size={20} />
                                    </div>
                                    <input
                                        type="tel"
                                        value={data.no_telp}
                                        onChange={(e) => setData('no_telp', e.target.value)}
                                        placeholder={t('auth.customerRegister.phonePlaceholder')}
                                        className={inputClass('no_telp')}
                                        required
                                    />
                                </div>
                                {errors.no_telp && (
                                    <p className="mt-1.5 text-sm text-danger-500">
                                        {errors.no_telp}
                                    </p>
                                )}
                            </div>

                            {/* Address */}
                            <div>
                                <label className={labelClass}>
                                    {t('auth.customerRegister.addressLabel')}
                                </label>
                                <div className="relative">
                                    <div className="absolute left-4 top-4 text-slate-400">
                                        <IconMapPin size={20} />
                                    </div>
                                    <textarea
                                        value={data.address}
                                        onChange={(e) => setData('address', e.target.value)}
                                        placeholder={t('auth.customerRegister.addressPlaceholder')}
                                        rows={3}
                                        className={`w-full rounded-xl border-2 py-2 pl-12 pr-4 ${
                                            errors.address
                                                ? 'border-danger-500 focus:border-danger-500'
                                                : 'border-slate-200 focus:border-primary-500 dark:border-slate-700'
                                        } bg-white text-slate-900 placeholder-slate-400 transition-all focus:ring-4 focus:ring-primary-500/20 dark:bg-slate-800 dark:text-white`}
                                        required
                                    />
                                </div>
                                {errors.address && (
                                    <p className="mt-1.5 text-sm text-danger-500">
                                        {errors.address}
                                    </p>
                                )}
                            </div>

                            {/* Email */}
                            <div>
                                <label className={labelClass}>Email</label>
                                <div className="relative">
                                    <div className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400">
                                        <IconMail size={20} />
                                    </div>
                                    <input
                                        type="email"
                                        value={data.email}
                                        onChange={(e) => setData('email', e.target.value)}
                                        placeholder="nama@email.com"
                                        className={inputClass('email')}
                                        required
                                    />
                                </div>
                                {errors.email && (
                                    <p className="mt-1.5 text-sm text-danger-500">{errors.email}</p>
                                )}
                            </div>

                            {/* Password + Confirm */}
                            <div className="grid gap-5 sm:grid-cols-2">
                                <div>
                                    <label className={labelClass}>
                                        {t('auth.customerRegister.passwordLabel')}
                                    </label>
                                    <div className="relative">
                                        <div className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400">
                                            <IconLock size={20} />
                                        </div>
                                        <input
                                            type={showPassword ? 'text' : 'password'}
                                            value={data.password}
                                            onChange={(e) => setData('password', e.target.value)}
                                            placeholder={t(
                                                'auth.customerRegister.passwordPlaceholder'
                                            )}
                                            className={passwordClass('password')}
                                            required
                                        />
                                        <button
                                            type="button"
                                            onClick={() => setShowPassword(!showPassword)}
                                            className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                                        >
                                            {showPassword ? (
                                                <IconEyeOff size={20} />
                                            ) : (
                                                <IconEye size={20} />
                                            )}
                                        </button>
                                    </div>
                                    {errors.password && (
                                        <p className="mt-1.5 text-sm text-danger-500">
                                            {errors.password}
                                        </p>
                                    )}
                                </div>
                                <div>
                                    <label className={labelClass}>
                                        {t('auth.customerRegister.confirmPasswordLabel')}
                                    </label>
                                    <div className="relative">
                                        <div className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400">
                                            <IconLock size={20} />
                                        </div>
                                        <input
                                            type={showConfirmPassword ? 'text' : 'password'}
                                            value={data.password_confirmation}
                                            onChange={(e) =>
                                                setData('password_confirmation', e.target.value)
                                            }
                                            placeholder={t(
                                                'auth.customerRegister.confirmPasswordPlaceholder'
                                            )}
                                            className={passwordClass('password_confirmation')}
                                            required
                                        />
                                        <button
                                            type="button"
                                            onClick={() =>
                                                setShowConfirmPassword(!showConfirmPassword)
                                            }
                                            className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                                        >
                                            {showConfirmPassword ? (
                                                <IconEyeOff size={20} />
                                            ) : (
                                                <IconEye size={20} />
                                            )}
                                        </button>
                                    </div>
                                    {errors.password_confirmation && (
                                        <p className="mt-1.5 text-sm text-danger-500">
                                            {errors.password_confirmation}
                                        </p>
                                    )}
                                </div>
                            </div>

                            <button
                                type="submit"
                                disabled={processing}
                                className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-primary-500 to-primary-600 font-semibold text-white transition-all hover:from-primary-600 hover:to-primary-700 focus:ring-4 focus:ring-primary-500/30 disabled:opacity-50"
                            >
                                {processing ? (
                                    <>
                                        <IconLoader2 size={20} className="animate-spin" />
                                        {t('auth.customerRegister.processing')}
                                    </>
                                ) : (
                                    t('auth.customerRegister.submit')
                                )}
                            </button>

                            <p className="text-center text-sm text-slate-600 dark:text-slate-400">
                                {t('auth.customerRegister.haveAccount')}{' '}
                                <Link
                                    href="/login"
                                    className="font-semibold text-primary-500 hover:text-primary-600"
                                >
                                    {t('auth.customerRegister.signIn')}
                                </Link>
                            </p>
                        </form>
                    </div>
                </div>
            </div>
        </>
    );
}
