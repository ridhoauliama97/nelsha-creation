import { IconMoon, IconSun } from '@tabler/icons-react';
import { useTranslation } from 'react-i18next';
import { useTheme } from '@/Context/ThemeSwitcherContext';

/**
 * Dark-mode toggle.
 *
 * Shared rather than written twice: the dashboard navbar had its own inline copy,
 * and neither version exposed its state to assistive tech. This one does, via
 * aria-pressed — an icon-only button that looks different when active but never
 * says so is a switch with no label on it.
 *
 * Reads `useTheme()`, which writes `dark` onto document.body (not <html> — see
 * ThemeSwitcherContext).
 */
export default function ThemeToggle({ className = '' }) {
    const { darkMode, themeSwitcher } = useTheme();
    const { t } = useTranslation();

    const label = darkMode ? t('components.navbar.lightMode') : t('components.navbar.darkMode');

    return (
        <button
            type="button"
            onClick={themeSwitcher}
            aria-pressed={darkMode}
            aria-label={label}
            title={label}
            className={`rounded-xl p-2.5 text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500/40 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-200 ${className}`}
        >
            {darkMode ? (
                <IconSun size={20} strokeWidth={1.5} className="text-amber-500" />
            ) : (
                <IconMoon size={20} strokeWidth={1.5} />
            )}
        </button>
    );
}
