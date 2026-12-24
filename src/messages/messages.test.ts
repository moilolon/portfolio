import '../lib/testing/modules.ts';
import assert from 'node:assert/strict';
import { globSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';
import { LOCALES } from '../lib/i18n.ts';

const { getPersonalInfo } = await import('../lib/constants/information.ts');
const { default: en } = await import('./en.json');
const { default: es } = await import('./es.json');

// Every value by its key and its parents, "contact.fields.name", also the ones that are not a text
const valuesOf = (messages: object, parent = ''): [string, unknown][] => Object.entries(messages)
  .flatMap(([key, value]) => (value && typeof value === 'object' && Object.keys(value).length > 0
    ? valuesOf(value, `${parent}${key}.`)
    : [[`${parent}${key}`, value]]));

// What the component fills in, `{name}`, and the tags it draws, `<email>`. Of a choice,
// `{locale, select, es {Español} other {English}}`, only what it depends on: the rest is text.
const filledIn = (text: string): string[] => {
  const simple = text.replace(/\{(\w+), *(?:select|plural)\b(?:[^{}]|\{[^{}]*\})*\}/g, '{$1}');
  return [...new Set(simple.match(/\{\w+|<\w+/g))].sort();
};

// The types only follow en.json, so the build does not see what is wrong only in es.json
describe('the messages', () => {
  it('have the same keys in both languages', () => {
    const keysOf = (messages: object) => valuesOf(messages).map(([key]) => key).sort();

    assert.deepEqual(keysOf(es), keysOf(en));
  });

  it('are all texts, and none is empty', () => {
    const wrong = [en, es].flatMap((messages) => valuesOf(messages))
      .filter(([, value]) => typeof value !== 'string' || !value.trim());

    assert.deepEqual(wrong, []);
  });

  it('leave the same things to fill in, in both languages', () => {
    const toFill = (messages: object) =>
      Object.fromEntries(valuesOf(messages).map(([key, value]) => [key, filledIn(String(value))]));

    assert.deepEqual(toFill(es), toFill(en));
  });
});

// A reminder against copying them, not a proof: it looks for each one whole. The tests may
// write any of them, for somebody else.
describe('the name, the job title and the city', () => {
  it('are written in the content only', () => {
    const facts = LOCALES.map(getPersonalInfo).flatMap(({ name, title, city }) => [name, title, city]);
    const written = globSync('src/**/*.{ts,tsx,json}')
      .filter((file) => !file.startsWith(path.join('src', 'content')) && !file.endsWith('.test.ts'))
      .filter((file) => facts.some((fact) => readFileSync(file, 'utf8').includes(fact)));

    assert.deepEqual(written, []);
  });
});
