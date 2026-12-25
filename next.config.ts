import type { NextConfig } from 'next';
import createNextIntlPlugin from 'next-intl/plugin';

const nextConfig: NextConfig = {
  // A path with a dot does not go through src/proxy.ts, so that files are served as they are. Next.js
  // only gets to `afterFiles` when no file has answered: what is left is unknown, and the route sends it
  // to its language, where the 404 of the site is. Out of it, what is not a file for Next.js either: the
  // API, its own paths and Vercel's, the pages of each language, their data on Vercel (/en.rsc and
  // /en.segments/) and the CV.
  rewrites: async () => ({
    beforeFiles: [],
    afterFiles: [{
      source: '/:path((?!(?:api|_next|_vercel|en|es)/|(?:en|es)\\.(?:rsc$|segments/)|cv/curriculum_(?:en|es)\\.pdf$).*\\..*)',
      destination: '/unknown-file/:path',
    }],
    fallback: [],
  }),
};

// Points next-intl at the file that loads the messages of each language
const withNextIntl = createNextIntlPlugin('./src/i18n/request.ts');

export default withNextIntl(nextConfig);
