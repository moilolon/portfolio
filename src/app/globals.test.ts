import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { describe, it } from 'node:test';
import { THEME_BACKGROUNDS } from '../lib/theme.ts';

const SRC = new URL('../', import.meta.url);
const read = (file: string) => readFileSync(new URL(file.replaceAll('\\', '/'), SRC), 'utf8');

const css = read('app/globals.css').replace(/\/\*[\s\S]*?\*\//g, '');
const code = readdirSync(SRC, { recursive: true, encoding: 'utf8' })
  .filter((file) => /\.tsx?$/.test(file) && !file.endsWith('.test.ts'))
  .map(read)
  .join('\n');

// What is inside the block that opens with a selector, and the names it declares
const blockOf = (selector: string) => css.split(`\n${selector} {`)[1]?.split('\n}')[0] ?? '';
const declaredIn = (selector: string) =>
  [...blockOf(selector).matchAll(/^ {2}(--[\w-]+):/gm)].map(([, name]) => name);

// Every word of the code, the classes among them
const words = new Set(code.split(/[\s'"`]+/));

// The colors named by a class of Tailwind: card in dark:hover:bg-card/50
const COLOR_CLASS = /^(?:[^\s]*:)?(?:bg|text|border(?:-[xytrblse])?|divide|outline|ring|shadow|accent|caret|decoration|fill|stroke|from|via|to|placeholder)-([a-z][\w-]*)(?:\/\d+)?$/;
const colorsInClasses = new Set([...words].map((word) => word.match(COLOR_CLASS)?.[1]));

// The class of Google's badge: its script writes the element, not the site
const FOREIGN_CLASSES = ['grecaptcha-badge'];

describe('globals.css', () => {
  it('has every color of the light theme in the dark one', () => {
    const light = declaredIn(':root');
    assert.ok(light.length > 0);
    assert.deepEqual(declaredIn(':root[data-theme="dark"]'), light);
  });

  // The page that arrives without these styles writes them by itself
  it('has the background that the 404 has before its styles', () => {
    const backgroundOf = (selector: string) => blockOf(selector).match(/--background: ([^;]+);/)?.[1];

    assert.deepEqual({ light: backgroundOf(':root'), dark: backgroundOf(':root[data-theme="dark"]') }, THEME_BACKGROUNDS);
  });

  it('has no color that nothing uses', () => {
    // To be named in @theme is not a use: it only lets a class have that color
    const theme = blockOf('@theme inline');
    const outsideTheme = css.replace(theme, '') + code;
    const offered = declaredIn('@theme inline').filter((name) => name.startsWith('--color-'));
    const isUsed = (name: string) =>
      outsideTheme.includes(`var(${name})`) || colorsInClasses.has(name.replace('--color-', ''));
    const isUsedByClass = (name: string) =>
      offered.some((color) => theme.includes(`${color}: var(${name});`) && isUsed(color));

    assert.ok(offered.length > 0);
    assert.deepEqual(offered.filter((name) => !isUsed(name)), []);
    assert.deepEqual(declaredIn(':root').filter((name) => !isUsed(name) && !isUsedByClass(name)), []);
  });

  it('has no class that no element has', () => {
    const classes = [...css.matchAll(/^\.([\w-]+)/gm)].map(([, name]) => name);
    assert.ok(classes.length > 0);
    assert.deepEqual(classes.filter((name) => !words.has(name) && !FOREIGN_CLASSES.includes(name)), []);
  });
});
