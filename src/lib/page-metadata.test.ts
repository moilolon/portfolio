import './testing/modules.ts';
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { createTranslator } from 'next-intl';
import { LOCALES, type Locale } from './i18n.ts';
import { pageMetadata, personData } from './page-metadata.ts';

const { getPersonalInfo } = await import('./constants/information.ts');
const { alt } = await import('../app/[locale]/opengraph-image.tsx');
const texts = {
  en: (await import('../messages/en.json')).default,
  es: (await import('../messages/es.json')).default,
};

// Somebody else, so nothing can come from anywhere but the profile
const ada = {
  name: 'Ada Lovelace',
  title: 'Analyst',
  city: 'London',
  country: 'England',
  countryCode: 'GB',
  location: 'London, England',
  description: 'Wrote the first program.',
  avatar: '/ada.jpg',
  email: 'ada@example.com',
  cv: '/cv/ada.pdf',
  github: 'https://github.com/ada',
  linkedin: 'https://linkedin.com/in/ada',
};

const metadata = (locale: Locale) =>
  pageMetadata(locale, ada, createTranslator({ locale, messages: texts[locale], namespace: 'metadata' }));

describe('pageMetadata', () => {
  it('has the name and the job title of the profile as the title, also when shared', () => {
    for (const locale of LOCALES) {
      const { title, openGraph, twitter } = metadata(locale);

      assert.deepEqual([title, openGraph?.title, twitter?.title], Array(3).fill('Ada Lovelace | Analyst'), locale);
    }
  });

  it('names the person in the description of each language, also when shared', () => {
    const starts = { en: 'Portfolio of Ada Lovelace, ', es: 'Portfolio de Ada Lovelace, ' };

    for (const locale of LOCALES) {
      const { description, openGraph, twitter } = metadata(locale);

      assert.ok(description?.startsWith(starts[locale]), locale);
      assert.deepEqual([openGraph?.description, twitter?.description], [description, description], locale);
    }
  });

  it('takes the creator and the city among the keywords from the profile', () => {
    const { creator, keywords } = metadata('en');

    assert.equal(creator, 'Ada Lovelace');
    assert.equal(
      [keywords].flat().join(),
      'Salesforce Commerce Cloud,SFCC,SFRA,Salesforce developer,e-commerce,full stack,Node.js,JavaScript,Java,portfolio,London',
    );
  });

  it('is of the published site, whoever the profile is about', () => {
    const { metadataBase, authors, openGraph } = metadata('en');

    // The base of every address in the tags
    assert.equal(String(metadataBase), 'https://portfolio.moilolon.com/');
    assert.deepEqual(authors, [{ name: 'moilolon' }]);
    assert.equal(openGraph?.siteName, 'moilolon');
  });

  it('is shared as the profile of a person, with a large image', () => {
    const { openGraph, twitter } = metadata('en');

    assert.partialDeepStrictEqual(openGraph, { type: 'profile' });
    assert.partialDeepStrictEqual(twitter, { card: 'summary_large_image' });
  });

  it('points to the page of its language, and to the other ones', () => {
    const { alternates, openGraph } = metadata('es');

    assert.deepEqual(alternates, { canonical: '/es', languages: { 'en': '/en', 'es': '/es', 'x-default': '/' } });
    assert.deepEqual([openGraph?.url, openGraph?.locale, openGraph?.alternateLocale], ['/es', 'es', ['en']]);
  });
});

describe('personData', () => {
  it('describes the person of the profile', () => {
    assert.deepEqual(personData('es', ada), {
      '@context': 'https://schema.org',
      '@type': 'Person',
      'name': 'Ada Lovelace',
      'jobTitle': 'Analyst',
      'description': 'Wrote the first program.',
      'url': 'https://portfolio.moilolon.com/es',
      'image': 'https://portfolio.moilolon.com/ada.jpg',
      'email': 'mailto:ada@example.com',
      'address': { '@type': 'PostalAddress', 'addressLocality': 'London', 'addressCountry': 'GB' },
      'sameAs': ['https://github.com/ada', 'https://linkedin.com/in/ada'],
    });
  });
});

describe('the profile', () => {
  it('shows the city and the country as its location', () => {
    for (const locale of LOCALES) {
      const { city, country, location } = getPersonalInfo(locale);

      assert.equal(location, `${city}, ${country}`);
    }
  });

  it('names the image of the card of a shared link', () => {
    assert.equal(alt, getPersonalInfo('en').name);
  });
});
