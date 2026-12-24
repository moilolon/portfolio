import assert from 'node:assert/strict';
import { afterEach, beforeEach, describe, it } from 'node:test';
import { saveLang } from './lang.ts';
import { isSharedHost, sharedCookieText } from './shared-cookie.ts';
import { saveTheme } from './theme.ts';

const SHARED = ['moilolon.com', 'portfolio.moilolon.com', 'www.moilolon.com', 'a.b.moilolon.com'];
const OTHERS = [
  'notmoilolon.com',
  'moilolon.com.evil.test',
  'moilolon.community',
  'moilolon.es',
  'moilolonxcom',
  'com',
  'localhost',
  'portfolio-git-main-moilolon-projects.vercel.app',
  '127.0.0.1',
  '[::1]',
  '',
  // Not what a browser gives as a hostname, which has no port and is in lower case
  'MOILOLON.COM',
  'Portfolio.Moilolon.com',
  'moilolon.com:3000',
];

describe('isSharedHost', () => {
  it('accepts the domain and its subdomains', () => {
    for (const host of SHARED) assert.equal(isSharedHost(host), true, host);
  });

  it('refuses any other host, also the ones that look alike', () => {
    for (const host of OTHERS) assert.equal(isSharedHost(host), false, host);
  });
});

describe('sharedCookieText', () => {
  const parts = (hostname: string) => sharedCookieText({ name: 'choice', value: 'one', hostname }).split('; ');

  it('starts with the name and the value', () => {
    for (const host of [...SHARED, ...OTHERS]) assert.equal(parts(host)[0], 'choice=one', host);
  });

  it('lasts a year, on every path, and is not sent from other sites', () => {
    for (const host of [...SHARED, ...OTHERS]) {
      const attributes = parts(host);

      assert.ok(attributes.includes('max-age=31536000'), host);
      assert.ok(attributes.includes('path=/'), host);
      assert.ok(attributes.includes('samesite=lax'), host);
    }
  });

  it('is of the whole domain, and only over HTTPS, on a shared host', () => {
    for (const host of SHARED) {
      assert.ok(parts(host).includes('domain=.moilolon.com'), host);
      assert.ok(parts(host).includes('secure'), host);
      assert.equal(parts(host).length, 6, host);
    }
  });

  it('stays on any other host, which may have no HTTPS', () => {
    for (const host of OTHERS) assert.equal(parts(host).length, 4, host);
  });
});

// The other sites read these two, so their text is compared whole
describe('the cookies of a choice', () => {
  const globals = globalThis as Record<string, unknown>;
  let written: string[];
  let stored: string[][];

  beforeEach(() => {
    written = [];
    stored = [];
    globals.document = {
      set cookie(text: string) {
        written.push(text);
      },
    };
    // Node has its own, which warns without a file to write to
    Object.defineProperty(globals, 'localStorage', {
      configurable: true,
      value: { setItem: (...item: string[]) => stored.push(item) },
    });
  });

  afterEach(() => {
    for (const name of ['window', 'document', 'localStorage']) delete globals[name];
  });

  const at = (hostname: string) => {
    globals.window = { location: { hostname } };
  };

  it('are both of the whole domain on the published one', () => {
    at('portfolio.moilolon.com');
    saveLang('es');
    saveTheme('dark');

    assert.deepEqual(written, [
      'moilolon-lang=es; domain=.moilolon.com; secure; path=/; max-age=31536000; samesite=lax',
      'moilolon-theme=dark; domain=.moilolon.com; path=/; max-age=31536000; samesite=lax; secure',
    ]);
  });

  it('are only the one of the language anywhere else', () => {
    at('localhost');
    saveLang('en');
    saveTheme('light');

    assert.deepEqual(written, ['moilolon-lang=en; path=/; max-age=31536000; samesite=lax']);
  });

  it('leave the theme saved in this browser on every host', () => {
    for (const host of ['portfolio.moilolon.com', 'localhost']) {
      at(host);
      saveTheme('dark');
    }

    assert.deepEqual(stored, [['theme', 'dark'], ['theme', 'dark']]);
  });
});
