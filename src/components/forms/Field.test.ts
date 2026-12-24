import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { createElement } from 'react';
import { call, draw } from '../../lib/testing/components.ts';
import type { ContactErrorCode, ContactField } from '../../lib/contact.ts';
import type { FieldDefinition } from './Field.tsx';

const { default: Field } = await import('./Field.tsx');

const Icon = () => createElement('svg', { id: 'icon' });
const INPUT = { type: 'email', autoComplete: 'email', Icon };
const TEXTAREA = { rows: 4 };

const props = (field: ContactField, control: FieldDefinition['control'], error?: ContactErrorCode) =>
  ({ field, control, value: 'Hello', error, onChange: () => {}, onKey: () => {} });

// The attributes of the only element of that kind, with their names in lower case, as in HTML
function attributes(html: string, tag: string): Record<string, string> {
  const found = [...html.matchAll(new RegExp(`<${tag}(?= |>)[^>]*>`, 'g'))];
  assert.equal(found.length, 1, `one <${tag}> in ${html}`);
  return Object.fromEntries([...found[0][0].matchAll(/ ([\w-]+)="([^"]*)"/g)].map(([, name, value]) => [name.toLowerCase(), value]));
}
const textOf = (html: string, tag: string) => html.match(new RegExp(`<${tag}[^>]*>([^<]*)</${tag}>`))?.[1];

// What is the same in an input and in a textarea
for (const [tag, field, control, label, limit] of [
  ['input', 'email', INPUT, 'Email', '254'],
  ['textarea', 'message', TEXTAREA, 'Message', '5000'],
] as const) {
  describe(`Field, drawn as ${tag}`, () => {
    it('has the label that names it', () => {
      const html = draw(Field, props(field, control));

      assert.equal(textOf(html, 'label'), label);
      assert.equal(attributes(html, 'label').for, attributes(html, tag).id);
      assert.equal(attributes(html, tag).id, field);
      assert.equal(attributes(html, tag).name, field);
    });

    it('is required and takes no more than its limit', () => {
      const drawn = attributes(draw(Field, props(field, control)), tag);

      assert.equal(drawn.required, '');
      assert.equal(drawn.maxlength, limit);
    });

    it('says what is wrong, and ties it to the control', () => {
      const html = draw(Field, props(field, control, 'tooLong'));
      const drawn = attributes(html, tag);

      assert.equal(textOf(html, 'p'), `${label} must be ${limit} characters or fewer`);
      assert.equal(drawn['aria-invalid'], 'true');
      assert.equal(drawn['aria-describedby'], attributes(html, 'p').id);
      assert.notEqual(drawn['aria-describedby'], drawn.id);
      assert.match(drawn.class, /border-red-500/);
    });

    it('says nothing when all is well', () => {
      const html = draw(Field, props(field, control));
      const drawn = attributes(html, tag);

      assert.doesNotMatch(html, /<p/);
      assert.equal(drawn['aria-invalid'], 'false');
      assert.equal(drawn['aria-describedby'], undefined);
      assert.doesNotMatch(drawn.class, /red/);
    });

    it('shows its value and hands over what is typed', () => {
      const typed: string[] = [];
      const typing = call('onChange', ({ type }) => type === tag, { target: { value: 'Hello!' } });

      const html = draw(Field, { ...props(field, control), onChange: (value) => typed.push(value) }, [typing]);

      assert.equal(tag === 'input' ? attributes(html, tag).value : textOf(html, tag), 'Hello');
      assert.deepEqual(typed, ['Hello!']);
    });

    it('hands over the keys pressed, also those that change nothing', () => {
      const keys: string[] = [];
      const moving = call('onKeyDown', ({ type }) => type === tag, { key: 'ArrowLeft' });

      draw(Field, { ...props(field, control), onKey: (key) => keys.push(key) }, [moving]);

      assert.deepEqual(keys, ['ArrowLeft']);
    });
  });
}

describe('Field', () => {
  it('draws an input with its type, its autocomplete and its icon, and no count', () => {
    const html = draw(Field, props('email', INPUT));

    assert.equal(attributes(html, 'input').type, 'email');
    assert.equal(attributes(html, 'input').autocomplete, 'email');
    assert.equal(attributes(html, 'svg').id, 'icon');
    assert.doesNotMatch(html, /<span/);
  });

  it('draws a textarea with its rows and the count of characters, which is not read aloud', () => {
    const html = draw(Field, props('message', TEXTAREA));

    assert.equal(attributes(html, 'textarea').rows, '4');
    assert.equal(textOf(html, 'span'), '5 / 5000');
    assert.equal(attributes(html, 'span')['aria-hidden'], 'true');
  });
});
