'use client';

import { useRef } from 'react';
import { notFound, useServerInsertedHTML } from 'next/navigation';
import { blankPageThemeScript } from '@/lib/theme';

// Any path under a language that is not a page: shows not-found.tsx inside the layout, so the 404
// comes in that language. Next.js sends it as an empty page, without the layout, which React draws in
// the browser, and a script that React draws there does not run. The one of the theme goes in that
// empty page, and `Html` keeps what it writes. It has to be asked for before notFound(), in the same
// component, or the page can fail before it is there.
export default function UnknownPage(): never {
  // Next.js asks again for each piece of the page it sends. Only the first gets the script: a copy that
  // ran after React has drawn the page would write the background again, and nothing would remove it.
  const isInserted = useRef(false);
  useServerInsertedHTML(() => {
    if (isInserted.current) {
      return null;
    }
    isInserted.current = true;
    return <script dangerouslySetInnerHTML={{ __html: blankPageThemeScript }} />;
  });

  notFound();
}
