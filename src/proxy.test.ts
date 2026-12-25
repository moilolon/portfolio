import './lib/testing/pages.ts';
import assert from 'node:assert/strict';
import { readdirSync } from 'node:fs';
import { describe, it } from 'node:test';
import { cvPath } from './lib/cv/file-name.ts';
import { LOCALES } from './lib/i18n.ts';

const { unstable_doesMiddlewareMatch: doesMatch } = await import('next/experimental/testing/server.js');
const { config } = await import('./proxy.ts');

const runs = (url: string) => doesMatch({ config, url });

describe('the proxy', () => {
  it('does not run for the files', () => {
    const files = readdirSync(new URL('../public/', import.meta.url), { recursive: true, encoding: 'utf8' })
      .filter((name) => name.includes('.'))
      .map((name) => `/${name.replaceAll('\\', '/')}`);
    assert.ok(files.includes('/avatar.jpg'));

    for (const url of [...files, ...LOCALES.map(cvPath), '/robots.txt', '/sitemap.xml', '/icon.svg']) {
      assert.equal(runs(url), false, url);
    }
  });

  it('does not run for the API, Next.js or Vercel', () => {
    for (const url of ['/api', '/api/contact', '/api/cron/contact', '/_next/image', '/_next/static/a.js', '/_vercel/insights/view']) {
      assert.equal(runs(url), false, url);
    }
  });

  it('runs for any other path, even one that starts with the same letters', () => {
    for (const url of ['/', '/en', '/zzz', '/apizzz', '/_nextzzz', '/en/opengraph-image']) {
      assert.equal(runs(url), true, url);
    }
  });
});
