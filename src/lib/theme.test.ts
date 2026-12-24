import assert from 'node:assert/strict';
import { afterEach, describe, it } from 'node:test';
import { saveTheme, THEME_STORAGE_KEY, themeInitScript } from './theme.ts';

const unavailable = () => {
  throw new Error('the storage is unavailable');
};

interface Visit {
  cookie?: string;
  // What the storage of the browser holds, or null when it cannot be read
  stored?: Record<string, string> | null;
  prefersDark?: boolean;
}

// The theme the script leaves in <html>, given what it finds in the browser
function themeOf({ cookie = '', stored = {}, prefersDark = false }: Visit): string | undefined {
  const html = new Map<string, string>();
  const page = { cookie, documentElement: { setAttribute: (name: string, value: string) => html.set(name, value) } };
  const storage = { getItem: (key: string) => (stored ? stored[key] ?? null : unavailable()) };
  const matchMedia = (query: string) => ({ matches: query === '(prefers-color-scheme: dark)' && prefersDark });

  new Function('document', 'localStorage', 'window', themeInitScript)(page, storage, { matchMedia });
  return html.get('data-theme');
}

describe('themeInitScript', () => {
  it('uses the shared cookie, wherever it is among the others', () => {
    for (const theme of ['light', 'dark']) {
      const prefersDark = theme === 'light';

      for (const cookie of [`moilolon-theme=${theme}`, `a=1; moilolon-theme=${theme}; moilolon-lang=es`]) {
        assert.equal(themeOf({ cookie, prefersDark }), theme, cookie);
      }
    }
  });

  it('lets the cookie win over the choice saved in this browser', () => {
    const stored = { [THEME_STORAGE_KEY]: 'light' };

    assert.equal(themeOf({ cookie: 'moilolon-theme=dark', stored }), 'dark');
  });

  it('uses the saved choice without the cookie, also when another one ends in its name', () => {
    const stored = { [THEME_STORAGE_KEY]: 'dark' };

    assert.equal(themeOf({ stored }), 'dark');
    assert.equal(themeOf({ cookie: 'not-moilolon-theme=light', stored }), 'dark');
  });

  it('follows the system without a choice, or with one that is not a theme', () => {
    for (const prefersDark of [true, false]) {
      const theme = prefersDark ? 'dark' : 'light';

      assert.equal(themeOf({ prefersDark }), theme);
      assert.equal(themeOf({ cookie: 'moilolon-theme=blue', prefersDark }), theme);
      assert.equal(themeOf({ stored: { [THEME_STORAGE_KEY]: 'blue' }, prefersDark }), theme);
    }
  });

  it('is light when the storage cannot be read, unless the cookie says otherwise', () => {
    assert.equal(themeOf({ stored: null, prefersDark: true }), 'light');
    assert.equal(themeOf({ cookie: 'moilolon-theme=dark', stored: null }), 'dark');
  });
});

describe('saveTheme', () => {
  const globals = globalThis as Record<string, unknown>;

  afterEach(() => {
    delete globals.window;
    delete globals.localStorage;
  });

  it('does not fail when the storage is unavailable', () => {
    globals.window = { location: { hostname: 'localhost' } };
    Object.defineProperty(globals, 'localStorage', { configurable: true, value: { setItem: unavailable } });

    assert.doesNotThrow(() => saveTheme('dark'));
  });
});
