import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { describe, it } from 'node:test';

const SRC = new URL('../', import.meta.url);
const read = (file: string) => readFileSync(new URL(file.replaceAll('\\', '/'), SRC), 'utf8');

const css = read('app/globals.css').replace(/\/\*[\s\S]*?\*\//g, '');
const code = readdirSync(SRC, { recursive: true, encoding: 'utf8' })
  .filter((file) => /\.tsx?$/.test(file) && !file.endsWith('.test.ts'))
  .map(read)
  .join('\n');

// The names declared in the block that opens with a selector
const declaredIn = (selector: string) => {
  const block = css.split(`\n${selector} {`)[1]?.split('\n}')[0] ?? '';
  return [...block.matchAll(/^ {2}(--[\w-]+):/gm)].map(([, name]) => name);
};

// The class of Google's badge: its script writes the element, not the site
const FOREIGN_CLASSES = ['grecaptcha-badge'];

describe('globals.css', () => {
  it('has every color of the light theme in the dark one', () => {
    const light = declaredIn(':root');
    assert.ok(light.length > 0);
    assert.deepEqual(declaredIn(':root[data-theme="dark"]'), light);
  });

  it('has no color that nothing uses', () => {
    const unused = declaredIn(':root').filter((name) => !`${css}${code}`.includes(`var(${name})`));
    assert.deepEqual(unused, []);
  });

  it('has no class that no element has', () => {
    const classes = [...css.matchAll(/^\.([\w-]+)/gm)].map(([, name]) => name);
    const written = new Set(code.split(/[\s'"`]+/));
    assert.ok(classes.length > 0);
    assert.deepEqual(classes.filter((name) => !written.has(name) && !FOREIGN_CLASSES.includes(name)), []);
  });
});
