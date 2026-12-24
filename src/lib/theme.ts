// A relative import with its extension, so the tests can load this file with plain Node
import { isSharedHost, sharedCookieText } from './shared-cookie.ts';

export type Theme = 'light' | 'dark';

// The attribute of <html> that holds the theme. src/app/globals.css reads it by this same name
export const THEME_ATTRIBUTE = 'data-theme';

export const THEME_STORAGE_KEY = 'theme';

// The theme is shared with the other sites under moilolon.com through a cookie of the
// whole domain (src/lib/shared-cookie.ts). It wins over the choice saved in this browser
// for this site alone.
export const THEME_COOKIE = 'moilolon-theme';

// Runs before the first paint (inlined in <head>) so the page never flashes the wrong theme.
// Uses the shared cookie, then the saved choice, otherwise the system preference.
export const themeInitScript = `(function () {
  try {
    var shared = document.cookie.match(/(?:^|; )${THEME_COOKIE}=([^;]*)/);
    var theme = shared ? shared[1] : localStorage.getItem('${THEME_STORAGE_KEY}');
    if (theme !== 'light' && theme !== 'dark') {
      theme = window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    }
    document.documentElement.setAttribute('${THEME_ATTRIBUTE}', theme);
  } catch (e) {
    document.documentElement.setAttribute('${THEME_ATTRIBUTE}', 'light');
  }
})();`;

// Saves the choice for this site and, on the published domain, for the other sites too. Anywhere
// else there is no cookie, unlike the language: this browser's storage is enough.
export function saveTheme(theme: Theme) {
  const { hostname } = window.location;
  if (isSharedHost(hostname)) {
    document.cookie = sharedCookieText({ name: THEME_COOKIE, value: theme, hostname });
  }
  try {
    localStorage.setItem(THEME_STORAGE_KEY, theme);
  } catch {
    // Storage can be unavailable (private mode); the theme still applies for this visit
  }
}
