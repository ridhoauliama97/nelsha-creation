import { useState } from 'react';
import { usePage } from '@inertiajs/react';
import { IconLanguage } from '@tabler/icons-react';
import { Menu, Transition } from '@headlessui/react';
import { useTranslation } from 'react-i18next';
import axios from 'axios';
import { setLanguage, supportedLocales } from '@/i18n';

const FLAGS = {
    id: '🇮🇩',
    en: '🇬🇧',
};

export default function LanguageSwitcher() {
    const { t, i18n } = useTranslation();
    const { locale } = usePage().props;
    const [busy, setBusy] = useState(false);

    const options = (locale?.available ?? supportedLocales).map((code) => ({
        code,
        name: locale?.names?.[code] ?? code.toUpperCase(),
        flag: FLAGS[code] ?? '🏳️',
    }));

    // The live client language, not the `locale.current` prop: after an instant
    // switch the prop still holds whatever the server rendered, so it would show
    // the wrong checkmark until the next visit.
    const current = i18n.resolvedLanguage ?? i18n.language;

    const handleChange = async (code) => {
        if (busy || code === current) {
            return;
        }

        setBusy(true);

        // Swap the language first so the interface re-renders immediately. This
        // writes the `locale` cookie that SetLocale reads, so the *next* request
        // is served in the new language too.
        await setLanguage(code);

        // The cookie alone is not enough to persist the choice: SetLocale checks
        // the user column and the session ahead of the cookie, so without this
        // background POST the old language would come back on the next
        // navigation. Deliberately plain axios, not router.post — Inertia would
        // swap the page props and remount everything, which is exactly the
        // reload this switcher exists to avoid.
        try {
            await axios.post(
                route('language.switch'),
                { locale: code },
                { headers: { Accept: 'application/json' } }
            );
        } catch {
            // The interface is already in the new language; a failed persist only
            // means the preference may not survive a hard reload.
        } finally {
            setBusy(false);
        }
    };

    return (
        <Menu as="div" className="relative">
            <Menu.Button
                className="flex items-center gap-2 rounded-xl p-2.5 text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-700 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-200"
                title={t('components.languageSwitcher.button')}
                aria-label={t('components.languageSwitcher.button')}
            >
                <IconLanguage size={20} strokeWidth={1.5} />
                <span className="hidden text-sm font-medium lg:inline">
                    {current.toUpperCase()}
                </span>
            </Menu.Button>

            <Transition
                enter="transition ease-out duration-100"
                enterFrom="transform opacity-0 scale-95"
                enterTo="transform opacity-100 scale-100"
                leave="transition ease-in duration-75"
                leaveFrom="transform opacity-100 scale-100"
                leaveTo="transform opacity-0 scale-95"
            >
                <Menu.Items className="absolute right-0 mt-2 w-48 origin-top-right overflow-hidden rounded-xl bg-white shadow-lg ring-1 ring-slate-200 focus:outline-none dark:bg-slate-800 dark:ring-slate-700">
                    <div className="p-1">
                        <div className="px-3 py-2 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                            {t('components.languageSwitcher.select')}
                        </div>
                        {options.map((lang) => (
                            <Menu.Item key={lang.code}>
                                {({ active }) => (
                                    <button
                                        onClick={() => handleChange(lang.code)}
                                        disabled={busy}
                                        className={`${
                                            active ? 'bg-slate-100 dark:bg-slate-700' : ''
                                        } ${
                                            current === lang.code
                                                ? 'bg-primary-50 dark:bg-primary-900/20'
                                                : ''
                                        } flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-slate-700 transition-colors disabled:opacity-50 dark:text-slate-200`}
                                    >
                                        <span className="text-lg">{lang.flag}</span>
                                        <span className="flex-1 text-left">{lang.name}</span>
                                        {current === lang.code && (
                                            <svg
                                                className="h-4 w-4 text-primary-600"
                                                fill="none"
                                                viewBox="0 0 24 24"
                                                stroke="currentColor"
                                            >
                                                <path
                                                    strokeLinecap="round"
                                                    strokeLinejoin="round"
                                                    strokeWidth={2}
                                                    d="M5 13l4 4L19 7"
                                                />
                                            </svg>
                                        )}
                                    </button>
                                )}
                            </Menu.Item>
                        ))}
                    </div>
                </Menu.Items>
            </Transition>
        </Menu>
    );
}
