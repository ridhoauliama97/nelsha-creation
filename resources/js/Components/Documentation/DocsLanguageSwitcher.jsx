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
export default function DocsLanguageSwitcher({ locales, label, switchTo }) {
    const page = usePage();

    // The shared `locale` prop from HandleInertiaRequests is an OBJECT
    // ({current, available, names}) — never a bare string. Read defensively
    // anyway: `locale?.current` silently yields undefined on any page that sends
    // its own `locale`, and an undefined current falls through to locales[0],
    // which pins the selection to Indonesian on an English reader and makes the
    // button look like it never worked.
    const locale = page.props.locale ?? {};
    const current = typeof locale === 'string' ? locale : locale.current;
    const names = typeof locale === 'string' ? {} : (locale.names ?? {});
    const [busy, setBusy] = useState(false);

    const selected = current && locales.includes(current) ? current : locales[0];

    const handleChange = async (code) => {
        if (busy || code === selected) {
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

        // A plain reload on purpose. Scoping it with `only` was wrong: the pages
        // also carry `locale`, `availableLocales` and the index's `untranslated`
        // count, and leaving those out froze them at the previous language — the
        // "n documents not yet translated" banner would keep counting the old
        // total after a switch.
        router.reload();

        setBusy(false);
    };

    return (
        <div className="flex items-center gap-1" role="group" aria-label={label}>
            <IconLanguage size={16} aria-hidden="true" className="mr-0.5 shrink-0 text-slate-400" />

            {locales.map((code) => {
                const isSelected = code === selected;

                return (
                    <button
                        key={code}
                        type="button"
                        onClick={() => handleChange(code)}
                        disabled={busy}
                        // aria-pressed, not aria-checked: these toggle a state, and
                        // the accessible name has to say what turning it on does —
                        // "EN" alone is not a label a screen reader user can act on.
                        aria-pressed={isSelected}
                        aria-label={switchTo.replace(
                            '{{language}}',
                            names[code] ?? code.toUpperCase()
                        )}
                        title={names[code] ?? code.toUpperCase()}
                        className={`min-h-touch min-w-touch rounded-lg px-3 text-xs font-semibold uppercase transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500/40 disabled:opacity-50 ${
                            isSelected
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
