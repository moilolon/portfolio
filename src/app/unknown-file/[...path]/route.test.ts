import '../../../lib/testing/pages.ts';
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { LOCALES } from '../../../lib/i18n.ts';
import { cvPath } from '../../../lib/cv/file-name.ts';

const { NextRequest } = await import('next/server.js');
const { getPathMatch } = await import('next/dist/shared/lib/router/utils/path-match.js');
const { default: nextConfig } = await import('../../../../next.config.ts');
const route = await import('./route.ts');

const rewrites = await nextConfig.rewrites?.();
assert.ok(rewrites && !Array.isArray(rewrites));
const [rule] = rewrites.afterFiles ?? [];

// Whether the rule takes a path, read as Next.js reads it
const isTaken = (pathname: string) => Boolean(getPathMatch(rule.source, { strict: true, removeUnnamedParams: true })(pathname));

const UNKNOWN = ['/zzz.png', '/robots.tx', '/a.b/c.d', '/a.b/c', '/projects/zzz.png', '/cv/zzz.pdf', '/api.x', '/en.x/y', '/en.txt', '/.env'];

describe('the rule for a path with a dot', () => {
  it('only acts once no file has answered', () => {
    assert.deepEqual(rewrites.beforeFiles, []);
    assert.deepEqual(rewrites.fallback, []);
    assert.equal(rewrites.afterFiles?.length, 1);
    assert.equal(rule.destination, '/unknown-file/:path');
  });

  it('takes the unknown ones', () => {
    for (const pathname of UNKNOWN) {
      assert.equal(isTaken(pathname), true, pathname);
    }
  });

  // Next.js looks for these after the rule, or they are not its own
  it('leaves the CV, the pages of each language, the API, Next.js and Vercel alone', () => {
    const paths = [
      ...LOCALES.flatMap((locale) => [cvPath(locale), `/${locale}/zzz.png`, `/${locale}/a.b/c.d`]),
      ...LOCALES.flatMap((locale) => [`/${locale}.rsc`, `/${locale}.segments/_tree.segment.rsc`]),
      '/api/contact.x',
      '/_next/static/chunks/a.js',
      '/_vercel/insights/script.js',
      '/_vercel/speed-insights/script.js',
    ];
    for (const pathname of paths) {
      assert.equal(isTaken(pathname), false, pathname);
    }
  });

  // Next.js answers it with the data of a page, even when there is no such page
  it('leaves whatever ends in .rsc alone, and nothing else that has it', () => {
    for (const pathname of ['/zzz.rsc', '/a.b/zzz.rsc', '/index.rsc']) {
      assert.equal(isTaken(pathname), false, pathname);
    }
    for (const pathname of ['/zzz.rsc.png', '/zzz.rscx', '/zzz.rsc/a']) {
      assert.equal(isTaken(pathname), true, pathname);
    }
  });

  it('leaves a path without a dot to the proxy', () => {
    for (const pathname of ['/', '/zzz', '/en', '/unknown-file/a']) {
      assert.equal(isTaken(pathname), false, pathname);
    }
  });
});

describe('a path with a dot that is no file', () => {
  const ask = (address: string, headers: Record<string, string> = {}) =>
    route.GET(new NextRequest(`https://site.example${address}`, { headers }));

  it('goes to the language the proxy chooses, with the rest of the address', () => {
    const spanish = { 'accept-language': 'es' };
    const cases: [string, Record<string, string>, string][] = [
      ['/zzz.png', {}, '/en/zzz.png'],
      ['/zzz.png', spanish, '/es/zzz.png'],
      ['/zzz.png', { ...spanish, cookie: 'moilolon-lang=en' }, '/en/zzz.png'],
      ['/a.b/c.d?q=1', { cookie: 'moilolon-lang=es' }, '/es/a.b/c.d?q=1'],
    ];
    for (const [address, headers, expected] of cases) {
      const response = ask(address, headers);
      assert.equal(response.status, 307, address);
      assert.equal(response.headers.get('location'), expected, address);
    }
  });

  it('never leaves the site', () => {
    const addresses = [
      '//evil.example/x.png',
      '/\\evil.example/x.png',
      '/\\/evil.example/x.png',
      '///evil.example/x.png',
      '/%2F%2Fevil.example/x.png',
      '/%5Cevil.example/x.png',
      '/https://evil.example/x.png',
      '/@evil.example/x.png',
      '/x.png?next=//evil.example',
    ];
    const forged = { 'host': 'evil.example', 'x-forwarded-host': 'evil.example', 'x-forwarded-proto': 'http' };
    const cookie = { cookie: 'moilolon-lang=es' };
    const visitors: Record<string, string>[] = [{}, cookie, forged, { ...forged, ...cookie }];
    for (const address of addresses) {
      for (const headers of visitors) {
        const location = ask(address, headers).headers.get('location') ?? '';
        assert.match(location, /^\/(en|es)\//, address);
        assert.equal(new URL(location, 'https://site.example').host, 'site.example', address);
      }
    }
  });

  // The rule does not send one here: without this it would fail with a 500
  it('is not found when it already has a language', () => {
    for (const locale of LOCALES) {
      assert.throws(() => ask(`/${locale}/zzz.png`), { digest: 'NEXT_HTTP_ERROR_FALLBACK;404' }, locale);
    }
  });

  it('answers every method the same, as the proxy does', () => {
    for (const method of ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'] as const) {
      const response = route[method](new NextRequest('https://site.example/zzz.png', { method }));
      assert.equal(response.headers.get('location'), '/en/zzz.png', method);
    }
  });
});
