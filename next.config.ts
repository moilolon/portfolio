import type { NextConfig } from 'next';
import createNextIntlPlugin from 'next-intl/plugin';
// By their path and with their extension: the tests load this file in Node, without the `@/` alias
import { cvPath } from './src/lib/cv/file-name.ts';
import { LOCALES } from './src/lib/i18n.ts';

const languages = LOCALES.join('|');
const cvFiles = LOCALES.map((locale) => cvPath(locale).slice(1).replaceAll('.', '\\.')).join('|');

const nextConfig: NextConfig = {
  // A path with a dot does not go through src/proxy.ts, so that files are served as they are. Next.js
  // only gets to `afterFiles` when no file has answered: what is left is unknown, and the route sends it
  // to its language, where the 404 of the site is. Out of it, what is not a file for Next.js either: the
  // API, its own paths and Vercel's, the pages of each language, the CV and whatever ends in `.rsc`,
  // which is how Next.js asks for the data of a page (/en.rsc).
  rewrites: async () => ({
    beforeFiles: [],
    afterFiles: [{
      source: `/:path((?!(?:api|_next|_vercel|${languages})/|(?:${cvFiles})$|.*\\.rsc$).*\\..*)`,
      destination: '/unknown-file/:path',
    }],
    fallback: [],
  }),
};

// Points next-intl at the file that loads the messages of each language
const withNextIntl = createNextIntlPlugin('./src/i18n/request.ts');

export default withNextIntl(nextConfig);
