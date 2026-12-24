import { mock } from 'node:test';

// Only for the tests: the part of the browser that loads the script of reCAPTCHA, which here
// answers at once. Import it before the module under test, which reads the site key as it loads.

process.env.NEXT_PUBLIC_RECAPTCHA_SITE_KEY = 'site-key';

interface Script {
  src: string;
  onload: () => void;
  onerror: () => void;
}

export const appendScript = mock.fn((script: Script) => script.onload());
export const execute = mock.fn(async (): Promise<string> => 'visitor-token');

Object.assign(globalThis, {
  window: { grecaptcha: { ready: (callback: () => void) => callback(), execute } },
  document: { createElement: () => ({}), head: { appendChild: appendScript } },
});
