import { getTranslations, paramsOf, returnedBy } from '../../lib/testing/pages.ts';
import assert from 'node:assert/strict';
import { afterEach, describe, it } from 'node:test';
import { cloneElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { elementsOf } from '../../lib/testing/components.ts';
import { LOCALES, type Locale } from '../../lib/i18n.ts';

const { getPersonalInfo } = await import('../../lib/constants/information.ts');
const { pageMetadata, personData } = await import('../../lib/page-metadata.ts');
const { default: LocaleLayout, generateMetadata } = await import('./layout.tsx');
const { default: Home } = await import('./page.tsx');

describe('the layout of a language', () => {
  it('has the metadata of the profile in that language', async () => {
    for (const locale of LOCALES) {
      const t = await getTranslations({ locale, namespace: 'metadata' });

      assert.deepEqual(
        await generateMetadata({ params: paramsOf(locale) }),
        pageMetadata(locale, getPersonalInfo(locale), t),
        locale,
      );
    }
  });

  describe('<html>', () => {
    const globals = globalThis as Record<string, unknown>;

    afterEach(() => {
      delete globals.document;
    });

    // The <html ...> React writes when it draws the layout
    const tagOf = async (locale: Locale) =>
      renderToStaticMarkup(cloneElement(await LocaleLayout({ children: null, params: paramsOf(locale) }), {}, null)).match(/^<html[^>]*>/)?.[0];

    it('has its language and no theme in what the server sends, which cannot know it', async () => {
      for (const locale of LOCALES) {
        assert.equal(await tagOf(locale), `<html lang="${locale}" class="scroll-smooth">`);
      }
    });

    // React removes what it does not write itself when another language mounts <html> again
    it('keeps the theme on screen when it is drawn in the browser', async () => {
      for (const locale of LOCALES) {
        for (const theme of ['light', 'dark']) {
          globals.document = { documentElement: { getAttribute: (name: string) => (name === 'data-theme' ? theme : null) } };

          assert.equal(await tagOf(locale), `<html lang="${locale}" data-theme="${theme}" class="scroll-smooth">`);
        }
      }
    });
  });
});

describe('the page of a language', () => {
  const personOf = (locale: Locale) => {
    const scripts = elementsOf(returnedBy(Home, { params: paramsOf(locale) }, locale))
      .filter(({ props }) => props.type === 'application/ld+json')
      .map(({ props }) => (props.dangerouslySetInnerHTML as { __html: string }).__html);

    assert.equal(scripts.length, 1, locale);
    return JSON.parse(scripts[0]);
  };

  it('says who it is about, from the profile in that language', () => {
    for (const locale of LOCALES) {
      assert.deepEqual(personOf(locale), personData(locale, getPersonalInfo(locale)), locale);
    }
  });
});
