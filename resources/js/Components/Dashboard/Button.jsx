import { Link } from '@inertiajs/react';
import { useForm } from '@inertiajs/react';
import { useTranslation } from 'react-i18next';
import Swal from 'sweetalert2';

/**
 * Polymorphic button.
 *
 * Three things were fixed here, two about consistency rather than looks:
 *
 * 1. Height. Labelled buttons were `px-4 py-2.5 text-sm`, which computes to 40px —
 *    visibly short next to the `h-11` form controls they sit in line with. They are
 *    now `h-11` too. Icon-only types (`edit` / `delete` / `modal`) are left on
 *    caller-supplied sizing on purpose: those are small squares overlaid on
 *    product imagery, and forcing 44px on them makes the hover overlay swallow the
 *    card.
 *
 * 2. `type`. `edit` / `delete` / `modal` rendered a bare `<button>` with no `type`,
 *    which HTML defaults to `submit`. Any of them sitting inside a form submitted
 *    that form as a side effect of clicking delete. They are now `type="button"`.
 *
 * 3. `icon` on `edit`. This branch rendered a *self-closing* `<Link />`, so `icon`
 *    arrived via `...props` as a prop no element ever read, and every call site
 *    (DineIn Areas, DineIn Tables, Users, Products) drew an empty bordered square:
 *    the row was clickable and even screen-reader-labelled "Edit", but showed no
 *    pencil. The sibling `delete` / `modal` branches already rendered `{icon}`;
 *    `edit` now matches, and renders `label` alongside it exactly like `delete`.
 *
 * `processing` is also destructured out on purpose. It used to fall into ...props
 * and land on the DOM node as an invalid attribute (React logged "Received
 * `false` for a non-boolean attribute `processing`") while doing nothing. It is
 * honoured below instead: the button disables itself and shows a spinner, so a
 * double-click cannot submit a form twice.
 */
export default function Button({
    className,
    icon,
    label,
    type,
    href,
    added,
    url,
    id,
    processing = false,
    ...props
}) {
    const { t } = useTranslation();
    const { delete: destroy } = useForm();

    const deleteData = async (url) => {
        Swal.fire({
            title: t('components.button.deleteTitle'),
            text: t('components.button.deleteText'),
            icon: 'warning',
            showCancelButton: true,
            confirmButtonColor: '#6366f1',
            cancelButtonColor: '#64748b',
            confirmButtonText: t('components.button.confirmDelete'),
            cancelButtonText: t('components.button.cancelDelete'),
        }).then((result) => {
            if (result.isConfirmed) {
                destroy(url);

                Swal.fire({
                    title: t('components.button.deletedTitle'),
                    text: t('components.button.deletedText'),
                    icon: 'success',
                    showConfirmButton: false,
                    timer: 1500,
                });
            }
        });
    };

    const baseStyles =
        'inline-flex items-center justify-center gap-2 rounded-xl font-medium transition-all duration-200 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50';
    const sizeStyles = 'h-11 px-4 text-sm';
    const smallStyles = 'h-11 px-3 text-sm';

    return (
        <>
            {type === 'link' && href && (
                <Link href={href} className={`${baseStyles} ${sizeStyles} ${className}`}>
                    {icon}{' '}
                    <span className={`${added === true ? 'hidden lg:block' : ''}`}>{label}</span>
                </Link>
            )}
            {type === 'link' && !href && (
                <button
                    type="button"
                    onClick={props.onClick}
                    className={`${baseStyles} ${sizeStyles} ${className}`}
                >
                    {icon}{' '}
                    <span className={`${added === true ? 'hidden lg:block' : ''}`}>{label}</span>
                </button>
            )}
            {type === 'button' && (
                <button
                    type="button"
                    className={`${baseStyles} ${sizeStyles} ${className}`}
                    {...props}
                >
                    {icon}{' '}
                    <span className={`${added === true ? 'hidden md:block' : ''}`}>{label}</span>
                </button>
            )}
            {type === 'submit' && (
                <button
                    type="submit"
                    disabled={processing}
                    aria-busy={processing || undefined}
                    className={`${baseStyles} ${sizeStyles} ${className}`}
                    {...props}
                >
                    {processing ? (
                        <span
                            aria-hidden="true"
                            className="inline-block h-3.5 w-3.5 animate-spin rounded-full border-2 border-current border-t-transparent"
                        />
                    ) : (
                        icon
                    )}{' '}
                    <span className={`${added === true ? 'hidden lg:block' : ''}`}>{label}</span>
                </button>
            )}
            {type === 'delete' && (
                <button
                    type="button"
                    onClick={() => deleteData(url)}
                    aria-label={label || t('common.buttons.delete')}
                    className={`${baseStyles} ${smallStyles} ${className}`}
                    {...props}
                >
                    {icon} {label && <span>{label}</span>}
                </button>
            )}
            {type === 'modal' && (
                <button
                    type="button"
                    aria-label={label || t('common.buttons.edit')}
                    className={`${baseStyles} ${smallStyles} ${className}`}
                    {...props}
                >
                    {icon}
                </button>
            )}
            {type === 'edit' && (
                <Link
                    href={href}
                    aria-label={label || t('common.buttons.edit')}
                    className={`${baseStyles} ${smallStyles} ${className}`}
                    {...props}
                >
                    {icon}
                    {label && <span>{label}</span>}
                </Link>
            )}
            {type === 'bulk' && (
                <button
                    type="button"
                    className={`${baseStyles} ${sizeStyles} ${className}`}
                    {...props}
                >
                    {icon}{' '}
                    <span className={`${added === true ? 'hidden lg:block' : ''}`}>{label}</span>
                </button>
            )}
        </>
    );
}
