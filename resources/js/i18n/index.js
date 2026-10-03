import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';

import id from './locales/id.json';
import en from './locales/en.json';

const resources = {
    id: { translation: id },
    en: { translation: en },
};

export const supportedLocales = Object.keys(resources);

const COOKIE_MAX_AGE = 60 * 60 * 24 * 365;

// The server is the source of truth: SetLocale resolves user > session > cookie >
// Accept-Language and app.blade.php renders the result on <html lang>.
const serverLocale = (document.documentElement.lang || 'id').split('-')[0];
const initialLocale = supportedLocales.includes(serverLocale) ? serverLocale : 'id';

i18n.use(initReactI18next).init({
    resources,
    lng: initialLocale,
    fallbackLng: 'id',
    supportedLngs: supportedLocales,
    interpolation: {
        escapeValue: false,
    },
});

/**
 * Switch locale without reloading the document.
 *
 * Everything already mounted re-renders from the new bundle, so the whole UI
 * follows immediately. The cookie is what carries the choice into the *next*
 * request: SetLocale reads it, and app.blade.php then renders the new locale on
 * <html lang> so the first paint after a reload is already correct.
 *
 * The cookie is not sufficient on its own, because SetLocale checks the user
 * column and the session before it. LanguageSwitcher therefore also POSTs to
 * /language/switch in the background to keep those in step — see its onSuccess.
 */
export const setLanguage = async (locale) => {
    const next = supportedLocales.includes(locale) ? locale : i18n.fallbackLng;

    if (i18n.language !== next) {
        await i18n.changeLanguage(next);
    }

    document.documentElement.lang = next;
    document.cookie = `locale=${next}; path=/; max-age=${COOKIE_MAX_AGE}; samesite=lax`;

    return next;
};

export const getLanguage = () => i18n.language;

export default i18n;

export const languages = [
    { code: 'id', name: 'Indonesia', nativeName: 'Indonesia' },
    { code: 'en', name: 'English', nativeName: 'English' },
];
