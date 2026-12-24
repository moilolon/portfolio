import { draw } from '../../../lib/testing/components.ts';
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { LOCALES } from '../../../lib/i18n.ts';

const { default: QuickLinks } = await import('../../../components/sections/QuickLinks.tsx');
const { getPersonalInfo } = await import('../../../lib/constants/information.ts');
const { generateStaticParams, GET } = await import('./route.tsx');

const answerTo = (file: string) =>
  GET(new Request(`http://localhost/cv/${file}`), { params: Promise.resolve({ file }) });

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

  it('has the PDF of each language', async () => {
    for (const file of ['curriculum_en.pdf', 'curriculum_es.pdf']) {
      const answer = await answerTo(file);
      assert.equal(answer.status, 200, file);
      assert.equal(answer.headers.get('Content-Type'), 'application/pdf', file);
    }
  });

  it('has nothing under another name', async () => {
    assert.equal((await answerTo('other.pdf')).status, 404);
  });
});
