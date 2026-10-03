import { useEffect, useState } from 'react';
import { Link, usePage } from '@inertiajs/react';
import { IconMenu2, IconMoon, IconSun, IconBook, IconBook2 } from '@tabler/icons-react';
import { useTranslation } from 'react-i18next';
import AuthDropdown from '@/Components/Dashboard/AuthDropdown';
import Breadcrumb from '@/Components/Dashboard/Breadcrumb';
import LanguageSwitcher from '@/Components/Dashboard/LanguageSwitcher';
import Notification from '@/Components/Dashboard/Notification';
import { useTour } from '@/Hooks/useTour';

export default function Navbar({ toggleSidebar, themeSwitcher, darkMode }) {
    const { t } = useTranslation();
    const { auth, storeProfile } = usePage().props;
    const { start: startTour, isActive: tourActive } = useTour('dashboard');

    const storeName = storeProfile?.name || 'KASIR';
    const storeInitial = storeName?.charAt(0)?.toUpperCase() || 'K';

    const [isMobile, setIsMobile] = useState(false);

    useEffect(() => {
        const handleResize = () => setIsMobile(window.innerWidth <= 768);
        window.addEventListener('resize', handleResize);
        handleResize();
        return () => window.removeEventListener('resize', handleResize);
    }, []);

    return (
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-slate-200 bg-white px-4 transition-colors duration-200 dark:border-slate-800 dark:bg-slate-900 md:px-6">
            {/* Left Section */}
            <div className="flex items-center gap-4">
                {/* Sidebar Toggle */}
                <button
                    onClick={toggleSidebar}
                    className="flex rounded-lg p-2 text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-700 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-200"
                    title={t('components.navbar.toggleSidebar')}
                    aria-label={t('components.navbar.toggleSidebar')}
                >
                    <IconMenu2 size={20} strokeWidth={1.5} />
                </button>

                {/* Mobile Logo */}
                <div className="flex items-center gap-2 md:hidden">
                    <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-gradient-to-br from-primary-500 to-primary-700">
                        <span className="text-xs font-bold text-white">{storeInitial}</span>
                    </div>
                    <span className="text-lg font-bold text-slate-800 dark:text-white">
                        {storeName}
                    </span>
                </div>

                {/* Current Page — breadcrumb trail derived from the sidebar */}
                <div className="hidden min-w-0 items-center md:flex">
                    <div className="mr-4 h-6 w-px shrink-0 bg-slate-200 dark:bg-slate-700" />
                    <Breadcrumb className="min-w-0" />
                </div>
            </div>

            {/* Right Section */}
            <div className="flex items-center gap-2">
                {/* Tour Guide */}
                <button
                    onClick={startTour}
                    disabled={tourActive}
                    className="rounded-xl p-2.5 text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-700 disabled:opacity-50 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-200"
                    title={t('tour.button')}
                    aria-label={t('tour.button')}
                >
                    <IconBook size={20} strokeWidth={1.5} />
                </button>

                {/* Documentation — the in-app reader, not the tour. */}
                <Link
                    href={route('docs.index')}
                    className="rounded-xl p-2.5 text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-700 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-200"
                    title={t('components.navbar.documentation')}
                    aria-label={t('components.navbar.documentation')}
                >
                    <IconBook2 size={20} strokeWidth={1.5} />
                </Link>

                {/* Language Switcher */}
                <LanguageSwitcher />

                {/* Theme Toggle */}
                <button
                    onClick={themeSwitcher}
                    className="rounded-xl p-2.5 text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-700 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-200"
                    title={
                        darkMode
                            ? t('components.navbar.lightMode')
                            : t('components.navbar.darkMode')
                    }
                    aria-label={
                        darkMode
                            ? t('components.navbar.lightMode')
                            : t('components.navbar.darkMode')
                    }
                >
                    {darkMode ? (
                        <IconSun size={20} strokeWidth={1.5} className="text-amber-500" />
                    ) : (
                        <IconMoon size={20} strokeWidth={1.5} />
                    )}
                </button>

                {/* Notifications */}
                <Notification />

                {/* Divider */}
                <div className="mx-1 h-8 w-px bg-slate-200 dark:bg-slate-700" />

                {/* User Dropdown */}
                <AuthDropdown auth={auth} isMobile={isMobile} />
            </div>
        </header>
    );
}
