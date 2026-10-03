import { useEffect, useState } from 'react';
import { router, usePage } from '@inertiajs/react';
import { useTranslation } from 'react-i18next';
import Sidebar from '@/Components/Dashboard/Sidebar';
import Navbar from '@/Components/Dashboard/Navbar';
import { Toaster } from 'react-hot-toast';
import { useTheme } from '@/Context/ThemeSwitcherContext';

export default function AppLayout({ children }) {
    const { t } = useTranslation();
    // darkMode still needed here for the toast theme; the toggle itself now lives
    // in the shared ThemeToggle, which owns the switcher.
    const { darkMode } = useTheme();
    const { url } = usePage();
    const { auth, security } = usePage().props;

    const getInitialSidebarState = () => {
        if (typeof window === 'undefined') return false;
        const stored = localStorage.getItem('sidebarOpen');
        if (stored !== null) return stored === 'true';
        return window.innerWidth >= 768;
    };

    const [sidebarOpen, setSidebarOpen] = useState(getInitialSidebarState);
    const [isMobile, setIsMobile] = useState(
        typeof window !== 'undefined' ? window.innerWidth < 768 : false
    );

    useEffect(() => {
        localStorage.setItem('sidebarOpen', sidebarOpen);
    }, [sidebarOpen]);

    // Auto-close sidebar on mobile after navigation
    useEffect(() => {
        if (isMobile) {
            setSidebarOpen(false);
        }
    }, [url]);

    useEffect(() => {
        const handleResize = () => {
            const mobile = window.innerWidth < 768;
            setIsMobile(mobile);
            if (mobile) {
                setSidebarOpen(false);
            }
        };

        window.addEventListener('resize', handleResize);
        return () => window.removeEventListener('resize', handleResize);
    }, []);

    const toggleSidebar = () => setSidebarOpen(!sidebarOpen);
    const securityWarnings = security?.warnings ?? [];
    const showSecurityWarnings = auth?.super === true && securityWarnings.length > 0;

    return (
        <div className="flex h-screen overflow-hidden bg-slate-100 transition-colors duration-200 dark:bg-slate-950">
            <Sidebar sidebarOpen={sidebarOpen} />
            {/* Mobile overlay */}
            <div
                className={`fixed inset-0 bg-slate-900/40 transition-opacity duration-300 md:hidden ${
                    sidebarOpen
                        ? 'pointer-events-auto z-30 opacity-100'
                        : 'pointer-events-none opacity-0'
                }`}
                onClick={() => setSidebarOpen(false)}
            />
            <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
                <Navbar toggleSidebar={toggleSidebar} />
                <main className="dashboard-scrollbar flex-1 overflow-y-auto">
                    <div className="w-full px-4 py-6 pb-20 md:px-6 md:pb-6 lg:px-8">
                        {showSecurityWarnings && (
                            <div className="mb-6 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-4 text-amber-800 dark:border-amber-800 dark:bg-amber-950/30 dark:text-amber-200">
                                <p className="text-sm font-semibold">
                                    {t('layout.dashboard.securityWarning')}
                                </p>
                                <ul className="mt-2 space-y-1 text-sm">
                                    {securityWarnings.map((warning) => (
                                        <li key={warning.key}>- {warning.message}</li>
                                    ))}
                                </ul>
                            </div>
                        )}
                        <Toaster
                            position="top-right"
                            toastOptions={{
                                className: 'text-sm',
                                duration: 3000,
                                style: {
                                    background: darkMode ? '#1e293b' : '#fff',
                                    color: darkMode ? '#f1f5f9' : '#1e293b',
                                    border: `1px solid ${darkMode ? '#334155' : '#e2e8f0'}`,
                                    borderRadius: '12px',
                                },
                            }}
                        />
                        {children}
                    </div>
                </main>
            </div>
        </div>
    );
}
