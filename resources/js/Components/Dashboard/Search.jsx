import { useEffect, useId } from 'react';
import { useForm } from '@inertiajs/react';
import { IconSearch } from '@tabler/icons-react';
import { useTranslation } from 'react-i18next';

/**
 * Search input.
 *
 * Deliberately built from the same recipe as `Input` (h-11, rounded-xl, 1px
 * border, `focus:border-primary-500` + `focus:ring-2`): it sits directly beside
 * `Input` and `Select` in the index-page toolbars, so any difference in height,
 * radius or palette read as misalignment. It previously used `rounded-lg` and
 * the legacy `gray-*` palette, neither of which appear anywhere else in the app.
 *
 * The form has no visible label, so the input gets an `sr-only` one — a
 * placeholder is not an accessible name.
 */
export default function Search({ url, placeholder, label, className = '' }) {
    const { t } = useTranslation();
    const inputId = useId();

    // define use form inertia
    const { data, setData, get } = useForm({
        search: '',
    });

    // The field used to keep its value only until the next page load, because the
    // route change re-rendered this component from scratch. Reading the query
    // string back on mount keeps it in sync with the applied filter, which is what
    // makes submitting feel like filtering rather than resetting.
    useEffect(() => {
        const applied = new URLSearchParams(window.location.search).get('search');
        if (applied) {
            setData('search', applied);
        }
        // Mount-only on purpose: re-running on every data change would clobber
        // whatever the user is currently typing.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    // define method searchData
    const searchData = (e) => {
        e.preventDefault();

        get(`${url}?search=${data.search}`);
    };

    const accessibleName = label ?? placeholder ?? t('common.labels.search');

    return (
        <form onSubmit={searchData} role="search" className={className}>
            <div className="relative">
                <label htmlFor={inputId} className="sr-only">
                    {accessibleName}
                </label>
                <input
                    id={inputId}
                    type="search"
                    value={data.search}
                    onChange={(e) => setData('search', e.target.value)}
                    className="block h-11 w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-2 pr-11 text-sm text-slate-800 placeholder-slate-400 transition-all duration-200 focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:placeholder-slate-500"
                    placeholder={placeholder}
                />
                <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center pr-4">
                    <IconSearch size={18} strokeWidth={1.5} className="text-slate-400" />
                </div>
            </div>
        </form>
    );
}
