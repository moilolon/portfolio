'use client';

import type { ReactNode } from 'react';

interface HtmlProps {
  lang: string;
  children: ReactNode;
}

// The <html> of the page. Another language is another root layout, so React mounts <html> again, and
// then it removes every attribute that is not in the props. The theme is written by a script before
// React starts (src/lib/theme.ts) and by the toggle, so it goes in the props too, as it is on screen
// at that moment: it is put back in the same step, before anything is painted.
export default function Html({ lang, children }: HtmlProps) {
  const theme = typeof document === 'undefined' ? undefined : document.documentElement.dataset.theme;

  return (
    // suppressHydrationWarning: the server does not know the theme, which is there when React hydrates
    <html lang={lang} data-theme={theme} className="scroll-smooth" suppressHydrationWarning>
      {children}
    </html>
  );
}
