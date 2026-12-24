// Relative imports with their extension, so the tests can load this file with plain Node
import { LOCALES, type Locale } from './i18n.ts';
import { sharedCookieText } from './shared-cookie.ts';

// The language is shared with the other sites under moilolon.com through a cookie of the
// whole domain (src/lib/shared-cookie.ts), like the theme. The proxy (src/proxy.ts) reads it
// to choose the language of a URL without one.
export const LANG_COOKIE = 'moilolon-lang';

export const isLocale = (value: unknown): value is Locale => LOCALES.includes(value as Locale);

// Whether a path already says its language: /es or /es/anything, but not /español
export const hasLanguage = (pathname: string) =>
  LOCALES.some((locale) => pathname === `/${locale}` || pathname.startsWith(`/${locale}/`));

// Where the shared cookie sends a request, or null when it has no say: the path already
// has a language (a URL always wins), or the cookie is missing or is not a language.
export function sharedLanguagePath(pathname: string, cookie: string | undefined): string | null {
  if (hasLanguage(pathname) || !isLocale(cookie)) {
    return null;
  }
  return `/${cookie}${pathname === '/' ? '' : pathname}`;
}

// Saves the language the visitor chose. On the published domain the cookie reaches the
// other sites too; anywhere else (localhost, a preview) it stays on this host.
export function saveLang(locale: Locale) {
  document.cookie = sharedCookieText({ name: LANG_COOKIE, value: locale, hostname: window.location.hostname });
}
