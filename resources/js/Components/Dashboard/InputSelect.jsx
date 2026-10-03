import { useState } from 'react';
import { Listbox } from '@headlessui/react';
import { IconChevronDown, IconCircle, IconCircleFilled } from '@tabler/icons-react';
import { useTranslation } from 'react-i18next';

/**
 * Single/multi select built on a headlessui `Listbox`.
 *
 * Rebuilt on the `Input` recipe (h-11, rounded-xl, 1px border, slate + primary
 * tokens) so it lines up with the other form controls. It was the most divergent
 * component in the set: `py-1.5` (~30px tall), `rounded-md`/`rounded-lg`, and
 * still on the legacy `gray-*` palette with `focus:ring-0` — i.e. no visible
 * focus indicator at all.
 */
export default function InputSelect({
    selected,
    data,
    setSelected,
    label,
    errors,
    placeholder,
    multiple = false,
    searchable = false,
    displayKey = 'name',
    className = '',
}) {
    const { t } = useTranslation();
    const [search, setSearch] = useState('');

    const filteredData = data.filter((item) =>
        item[displayKey]?.toLowerCase().includes(search.toLowerCase())
    );

    const panelClass =
        'flex flex-col gap-2 rounded-xl border border-slate-200 bg-white p-3 dark:border-slate-700 dark:bg-slate-800';

    const triggerClass =
        'flex h-11 w-full items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50 px-4 text-sm text-slate-800 transition-all duration-200 focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200';

    return (
        <div className={`flex flex-col gap-2 ${className}`}>
            {label && (
                <label className="text-sm font-medium text-slate-700 dark:text-slate-300">
                    {label}
                </label>
            )}

            <Listbox value={selected} onChange={setSelected} multiple={multiple} by="id">
                <Listbox.Button className={triggerClass}>
                    <span className="min-w-0 flex-1 truncate text-left">
                        {multiple
                            ? selected.length > 0
                                ? selected.map((item) => item[displayKey]).join(', ')
                                : placeholder
                            : selected
                              ? selected[displayKey]
                              : placeholder}
                    </span>
                    <IconChevronDown
                        size={18}
                        strokeWidth={1.5}
                        className="shrink-0 text-slate-400"
                    />
                </Listbox.Button>

                <Listbox.Options className={panelClass}>
                    {searchable && (
                        <input
                            type="text"
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder={t('components.inputSelect.search')}
                            className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50 px-4 text-sm text-slate-800 placeholder-slate-400 transition-all duration-200 focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                        />
                    )}
                    {filteredData.map((item) => (
                        <Listbox.Option key={item.id} value={item}>
                            {({ selected: isSelected }) => (
                                <div
                                    className={`flex cursor-pointer items-center gap-2 rounded-lg border px-3 py-2.5 text-sm transition-colors ${
                                        isSelected
                                            ? 'border-primary-200 bg-primary-50 text-primary-800 dark:border-primary-800 dark:bg-primary-950/40 dark:text-primary-200'
                                            : 'border-slate-200 text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-700/50'
                                    }`}
                                >
                                    {isSelected ? (
                                        <IconCircleFilled
                                            size={15}
                                            strokeWidth={1.5}
                                            className="shrink-0 text-primary-500"
                                        />
                                    ) : (
                                        <IconCircle
                                            size={15}
                                            strokeWidth={1.5}
                                            className="shrink-0 text-slate-400"
                                        />
                                    )}
                                    <span className="min-w-0 flex-1 truncate">
                                        {item[displayKey]}
                                    </span>
                                </div>
                            )}
                        </Listbox.Option>
                    ))}
                </Listbox.Options>
            </Listbox>

            {errors && <small className="text-xs text-danger-500">{errors}</small>}
        </div>
    );
}
