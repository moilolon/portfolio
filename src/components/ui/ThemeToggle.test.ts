import { call, draw } from '../../lib/testing/components.ts';
import assert from 'node:assert/strict';
import { afterEach, describe, it } from 'node:test';

const { default: Html } = await import('../layouts/Html.tsx');
const { default: ThemeToggle } = await import('./ThemeToggle.tsx');

describe('ThemeToggle', () => {
  const globals = globalThis as Record<string, unknown>;

  afterEach(() => {
    delete globals.document;
    delete globals.window;
    delete globals.localStorage;
  });

  // The toggle writes the theme and Html keeps it in another language: both in the same attribute
  it('changes the theme that <html> keeps, and saves it', () => {
    for (const [theme, other] of [['light', 'dark'], ['dark', 'light']]) {
      const html = new Map([['data-theme', theme]]);
      const saved: string[] = [];
      globals.document = {
        documentElement: {
          getAttribute: (name: string) => html.get(name) ?? null,
          setAttribute: (name: string, value: string) => html.set(name, value),
        },
      };
      globals.window = { location: { hostname: 'localhost' } };
      Object.defineProperty(globals, 'localStorage', {
        configurable: true,
        value: { setItem: (_key: string, value: string) => saved.push(value) },
      });

      draw(ThemeToggle, {}, [call('onClick', ({ type }) => type === 'button')]);

      assert.deepEqual([...html], [['data-theme', other]]);
      assert.equal(Html({ lang: 'en', children: null }).props['data-theme'], other);
      assert.deepEqual(saved, [other]);
    }
  });
});
