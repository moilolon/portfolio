import '../lib/testing/modules.ts';
import assert from 'node:assert/strict';
import { globSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';
import { LOCALES } from '../lib/i18n.ts';

const { getPersonalInfo } = await import('../lib/constants/information.ts');
const { default: en } = await import('./en.json');
const { default: es } = await import('./es.json');

// Every key with its parents: "contact.fields.name"
const keysOf = (messages: object, parent = ''): string[] => Object.entries(messages)
  .flatMap(([key, value]) => (typeof value === 'object' ? keysOf(value, `${parent}${key}.`) : `${parent}${key}`));

describe('the messages', () => {
  // The types only follow en.json, so the build does not see a key missing in es.json
  it('have the same keys in both languages', () => {
    assert.deepEqual(keysOf(es).sort(), keysOf(en).sort());
  });
});

describe('the name, the job title and the city', () => {
  it('are written in the content only', () => {
    const facts = LOCALES.map(getPersonalInfo).flatMap(({ name, title, city }) => [name, title, city]);
    const written = globSync('src/**/*.{ts,tsx,json}')
      .filter((file) => !file.startsWith(path.join('src', 'content')))
      .filter((file) => facts.some((fact) => readFileSync(file, 'utf8').includes(fact)));

    assert.deepEqual(written, []);
  });
});
