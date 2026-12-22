import type { DetailedHTMLProps, HTMLAttributes } from 'react';

// <moilolon-nav>, the site switcher, and <moilolon-account>, the account button, are shared by every
// moilolon.com site: custom elements defined by https://moilolon.com/nav.js (repo moilolon/home),
// loaded in layout.tsx.
declare module 'react' {
  namespace JSX {
    interface IntrinsicElements {
      'moilolon-nav': DetailedHTMLProps<HTMLAttributes<HTMLElement>, HTMLElement> & {
        // The id of this site in the list of nav.js
        current: 'home' | 'portfolio' | 'dashboard';
      };
      'moilolon-account': DetailedHTMLProps<HTMLAttributes<HTMLElement>, HTMLElement>;
    }
  }
}
