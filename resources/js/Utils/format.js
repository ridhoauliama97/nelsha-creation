import i18n from '@/i18n';

/**
 * Locale-aware number and date formatting.
 *
 * Every call site used to hardcode `'id-ID'`, so an English interface still
 * rendered "27 Sep 2026, 10.30" and Indonesian weekday/month names. Dates now
 * follow the active UI locale.
 *
 * Money is the deliberate exception: Rupiah is formatted with Indonesian digit
 * grouping in *both* languages ("Rp 1.234.500"), because the grouping separator
 * belongs to the currency, not to the interface. Flip CURRENCY_LOCALE to
 * `i18n.language` if you would rather English showed "1,234,500".
 */
const CURRENCY_LOCALE = 'id-ID';

const DASH = '-';

const toFiniteNumber = (value) => {
    if (value === null || value === undefined || value === '') {
        return null;
    }

    const amount = Number(value);

    return Number.isFinite(amount) ? amount : null;
};

const toValidDate = (value) => {
    if (value === null || value === undefined || value === '') {
        return null;
    }

    const date = value instanceof Date ? value : new Date(value);

    return Number.isNaN(date.getTime()) ? null : date;
};

export const formatNumber = (value, options) => {
    const amount = toFiniteNumber(value);

    if (amount === null) {
        return DASH;
    }

    return new Intl.NumberFormat(i18n.language, options).format(amount);
};

export const formatCurrency = (value, options = {}) => {
    const amount = toFiniteNumber(value);

    if (amount === null) {
        return DASH;
    }

    return new Intl.NumberFormat(CURRENCY_LOCALE, {
        style: 'currency',
        currency: 'IDR',
        minimumFractionDigits: 0,
        maximumFractionDigits: 0,
        ...options,
    }).format(amount);
};

export const formatDate = (value, options = { dateStyle: 'medium' }) => {
    const date = toValidDate(value);

    return date === null ? DASH : new Intl.DateTimeFormat(i18n.language, options).format(date);
};

export const formatDateTime = (value, options = { dateStyle: 'medium', timeStyle: 'short' }) => {
    const date = toValidDate(value);

    return date === null ? DASH : new Intl.DateTimeFormat(i18n.language, options).format(date);
};

export const formatTime = (value, options = { hour: '2-digit', minute: '2-digit' }) => {
    const date = toValidDate(value);

    return date === null ? DASH : new Intl.DateTimeFormat(i18n.language, options).format(date);
};

/**
 * "in 3 days" / "3 days ago" — `Intl.RelativeTimeFormat` only understands a
 * fixed set of units, so the caller picks the largest one that fits.
 */
export const formatRelative = (value, { numeric: numericOption = 'auto' } = {}) => {
    const date = toValidDate(value);

    if (date === null) {
        return DASH;
    }

    const units = [
        { unit: 'year', ms: 31536000000 },
        { unit: 'month', ms: 2592000000 },
        { unit: 'week', ms: 604800000 },
        { unit: 'day', ms: 86400000 },
        { unit: 'hour', ms: 3600000 },
        { unit: 'minute', ms: 60000 },
    ];

    const elapsed = date.getTime() - Date.now();
    const formatter = new Intl.RelativeTimeFormat(i18n.language, { numeric: numericOption });

    for (const { unit, ms } of units) {
        if (Math.abs(elapsed) >= ms) {
            return formatter.format(Math.round(elapsed / ms), unit);
        }
    }

    return formatter.format(0, 'second');
};
