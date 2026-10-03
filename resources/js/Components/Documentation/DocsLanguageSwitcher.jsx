import { useState } from 'react';
import { router, usePage } from '@inertiajs/react';
import { IconLanguage } from '@tabler/icons-react';
import axios from 'axios';
import { setLanguage } from '@/i18n';

/**
 * Language control for the documentation reader.
 *
 * Deliberately not the dashboard's `LanguageSwitcher`. That one swaps the client
 * language and stops there, which is right for chrome and wrong here: the document
 * body is HTML rendered by the server, so without a reload it would keep showing
 * the previous language while the interface around it changed — an English reader
 * left staring at an Indonesian page.
 *
 * So this one does the same three steps and then reloads the current route, which
 * makes the server re-render the markdown in the newly chosen locale.
 */
export default function DocsLanguageSwitcher({ locales, label }) {
    const { locale } = usePage().props;
    const [busy, setBusy] = useState(false);

    const current = locales.includes(locale) ? locale : locales[0];

    const handleChange = async (code) => {
        if (busy || code === current) {
            return;
        }

        setBusy(true);

        // The interface follows immediately; the cookie and the POST below decide
        // what SetLocale resolves on the next request, and the reload turns that
        // into a document in the right language.
        await setLanguage(code);

        try {
            await axios.post(
                route('language.switch'),
                { locale: code },
                { headers: { Accept: 'application/json' } }
            );
        } catch {
            // The choice still holds for this render; it just may not survive a
            // later hard reload.
        }

        router.reload({ only: ['categories', 'document', 'html', 'toc', 'previous', 'next'] });
        setBusy(false);
    };

    return (
        <div className="flex items-center gap-1.5" role="group" aria-label={label} title={label}>
            <IconLanguage size={16} aria-hidden="true" className="shrink-0 text-slate-400" />
            {locales.map((code) => {
                const selected = code === current;

                return (
                    <button
                        key={code}
                        type="button"
                        onClick={() => handleChange(code)}
                        disabled={busy}
                        aria-pressed={selected}
                        className={`rounded-lg px-2.5 py-1 text-xs font-semibold uppercase transition-colors disabled:opacity-50 ${
                            selected
                                ? 'bg-primary-50 text-primary-700 dark:bg-primary-950/50 dark:text-primary-300'
                                : 'text-slate-500 hover:bg-slate-100 hover:text-slate-700 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-200'
                        }`}
                    >
                        {code}
                    </button>
                );
            })}
        </div>
    );
}
