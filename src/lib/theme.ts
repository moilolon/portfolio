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

// The background of each theme, as in src/app/globals.css (src/app/globals.test.ts compares them)
export const THEME_BACKGROUNDS: Record<Theme, string> = { light: '#ffffff', dark: '#0a0a0a' };

// For a page that arrives empty and without the styles (the 404): the theme, and its background so that
// the wait for the page is not a white flash. React removes the background when it draws the page.
export const blankPageThemeScript = `${themeInitScript}
(function (html) {
  html.style.background = html.getAttribute('${THEME_ATTRIBUTE}') === 'dark' ? '${THEME_BACKGROUNDS.dark}' : '${THEME_BACKGROUNDS.light}';
})(document.documentElement);`;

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
