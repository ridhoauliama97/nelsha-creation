import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import DashboardLayout from '@/Layouts/DashboardLayout';
import { Head, usePage } from '@inertiajs/react';
import toast from 'react-hot-toast';
import UpdateNotificationPreferencesForm from '@/Pages/Profile/Partials/UpdateNotificationPreferencesForm';
import { IconBell } from '@tabler/icons-react';

export default function CustomerNotifications({ preferences }) {
    const { t } = useTranslation();
    const { flash } = usePage().props;

    useEffect(() => {
        if (flash?.success) toast.success(flash.success);
        if (flash?.error) toast.error(flash.error);
    }, [flash?.success, flash?.error]);

    return (
        <>
            <Head title={t('customerDashboard.notifications.title')} />
            <div className="space-y-6">
                <div>
                    <h1 className="flex items-center gap-2 text-2xl font-bold text-slate-900 dark:text-white">
                        <IconBell size={26} className="text-primary-500" />
                        {t('customerDashboard.notifications.title')}
                    </h1>
                    <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                        {t('customerDashboard.notifications.subtitle')}
                    </p>
                </div>

                <UpdateNotificationPreferencesForm preferences={preferences} />
            </div>
        </>
    );
}

CustomerNotifications.layout = (page) => <DashboardLayout children={page} />;
