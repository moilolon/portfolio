// Relative imports with their extension, so the tests can load this file with plain Node
import type { Metadata } from 'next';
import { LOCALES, type Locale } from './i18n.ts';
import { SITE_URL } from './site.ts';
import type { PersonalInfo } from '@/types/information';

// What the page says of itself to search engines and to the sites where it is shared. Who it is
// about comes from the profile it shows.

// The texts of the "metadata" namespace of src/messages/
type MetadataTexts = (key: 'description', values: { name: string }) => string;

export function pageMetadata(locale: Locale, profile: PersonalInfo, t: MetadataTexts): Metadata {
  const title = `${profile.name} | ${profile.title}`;
  const description = t('description', { name: profile.name });

  return {
    metadataBase: new URL(SITE_URL),
    title,
    description,
    keywords: ['Salesforce Commerce Cloud', 'SFCC', 'SFRA', 'Salesforce developer', 'e-commerce', 'full stack', 'Node.js', 'JavaScript', 'Java', 'portfolio', profile.city],
    authors: [{ name: 'moilolon' }],
    creator: profile.name,
    alternates: {
      canonical: `/${locale}`,
      languages: {
        ...Object.fromEntries(LOCALES.map((language) => [language, `/${language}`])),
        // Without a language the proxy chooses one
        'x-default': '/',
      },
    },
    // The card of a shared link; its image is opengraph-image.tsx
    openGraph: {
      type: 'profile',
      url: `/${locale}`,
      siteName: 'moilolon',
      title,
      description,
      locale,
      alternateLocale: LOCALES.filter((language) => language !== locale),
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
    },
  };
}

// Who the page is about, for search engines (schema.org)
export const personData = (locale: Locale, profile: PersonalInfo) => ({
  '@context': 'https://schema.org',
  '@type': 'Person',
  'name': profile.name,
  'jobTitle': profile.title,
  'description': profile.description,
  'url': `${SITE_URL}/${locale}`,
  'image': `${SITE_URL}${profile.avatar}`,
  'email': `mailto:${profile.email}`,
  'address': { '@type': 'PostalAddress', 'addressLocality': profile.city, 'addressCountry': profile.countryCode },
  'sameAs': [profile.github, profile.linkedin],
});
