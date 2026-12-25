import { notFound } from 'next/navigation';
import type { NextRequest } from 'next/server';
import proxy from '@/proxy';

// A path with a dot that is no file (/zzz.png), which next.config.ts sends here: it goes to the same path
// in the visitor's language, where the 404 of the site is. The proxy says which language, as for any
// path without one.
function sendToLanguage(request: NextRequest) {
  const location = proxy(request).headers.get('location');
  if (!location) {
    notFound();
  }

  // Without the host, which comes from the request: the address never leaves the site
  const { pathname, search } = new URL(location, request.url);
  return new Response(null, { status: 307, headers: { Location: `${pathname}${search}` } });
}

export {
  sendToLanguage as GET,
  sendToLanguage as POST,
  sendToLanguage as PUT,
  sendToLanguage as PATCH,
  sendToLanguage as DELETE,
  sendToLanguage as OPTIONS,
};
