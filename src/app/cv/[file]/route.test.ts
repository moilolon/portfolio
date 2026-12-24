import { draw } from '../../../lib/testing/components.ts';
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { LOCALES } from '../../../lib/i18n.ts';

const { default: QuickLinks } = await import('../../../components/sections/QuickLinks.tsx');
const { getPersonalInfo } = await import('../../../lib/constants/information.ts');
const { generateStaticParams, GET } = await import('./route.tsx');

describe('the address of the CV', () => {
  it('leads the Resume button to the file of its language', () => {
    const links = LOCALES.map((locale) =>
      draw(QuickLinks, { personalInfo: getPersonalInfo(locale) }).match(/href="(\/cv\/[^"]*)"/)?.[1]);
    assert.deepEqual(links, generateStaticParams().map(({ file }) => `/cv/${file}`));
  });

  // Both are out there, in applications and in search engines
  it('does not change', () => {
    assert.deepEqual(LOCALES.map((locale) => getPersonalInfo(locale).cv), [
      '/cv/curriculum_en.pdf',
      '/cv/curriculum_es.pdf',
    ]);
  });

  it('has nothing under another name', async () => {
    const answer = await GET(new Request('http://localhost/cv/other.pdf'), { params: Promise.resolve({ file: 'other.pdf' }) });
    assert.equal(answer.status, 404);
  });
});
