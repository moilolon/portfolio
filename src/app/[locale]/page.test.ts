import { getTranslations, paramsOf, returnedBy } from '../../lib/testing/pages.ts';
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import type { ReactElement } from 'react';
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

  it('says its language in <html>', async () => {
    for (const locale of LOCALES) {
      const html: ReactElement<{ lang?: string }> = await LocaleLayout({ children: null, params: paramsOf(locale) });

      assert.deepEqual([html.type, html.props.lang], ['html', locale]);
    }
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
