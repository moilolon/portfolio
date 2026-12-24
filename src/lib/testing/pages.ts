import { registerHooks } from 'node:module';
import { createTranslator, NextIntlClientProvider } from 'next-intl';
import { createElement, type ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import type { Locale } from '../i18n.ts';
import './modules.ts';

// Only for the tests: runs the layout and the page of a language, which need more of Next.js than a
// component. Load them with `await import()`, after importing this module.

const texts = {
  en: (await import('@/messages/en.json')).default,
  es: (await import('@/messages/es.json')).default,
};

// What only a build can give, for the files of the site and nothing else
const STAND_INS: Record<string, string> = {
  'next/font/google': 'const font = () => ({ variable: "" }); export { font as Geist, font as Geist_Mono };',
  'next/script': 'export default () => null;',
  '@vercel/analytics/next': 'export const Analytics = () => null;',
  '@vercel/speed-insights/next': 'export const SpeedInsights = () => null;',
};

registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier === 'next/navigation') {
      return nextResolve('next/navigation.js', context);
    }
    // Outside a build these functions only throw: the ones below take their place
    if (specifier === 'next-intl/server') {
      return { url: import.meta.url, format: 'module-typescript', shortCircuit: true };
    }
    const source = specifier.endsWith('.css') ? '' : STAND_INS[specifier];
    if (source !== undefined) {
      return { url: `data:text/javascript,${encodeURIComponent(source)}`, format: 'module', shortCircuit: true };
    }
    return nextResolve(specifier, context);
  },
});

export const setRequestLocale = () => {};

export const getTranslations = async ({ locale, namespace }: { locale: Locale; namespace: 'metadata' }) =>
  createTranslator({ locale, messages: texts[locale], namespace });

// The `params` Next.js gives to the page of a language, already there: nothing waits for them
export function paramsOf(locale: string): Promise<{ locale: string }> {
  const value = { locale };
  return Object.assign(Promise.resolve(value), { status: 'fulfilled', value });
}

// What a page returns in a language, without drawing the components in it
export function returnedBy<Props>(page: (props: Props) => ReactNode, props: Props, locale: Locale): ReactNode {
  let returned: ReactNode;
  function Page() {
    returned = page(props);
    return null;
  }
  const site = { locale, messages: texts[locale], timeZone: 'UTC', children: createElement(Page) };
  renderToStaticMarkup(createElement(NextIntlClientProvider, site));
  return returned;
}
