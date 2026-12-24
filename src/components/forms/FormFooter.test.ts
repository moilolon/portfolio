import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { draw } from '../../lib/testing/components.ts';

const { default: FormFooter } = await import('./FormFooter.tsx');

const buttonOf = (html: string) => html.match(/<button[^>]*>/)?.[0] ?? '';

describe('FormFooter', () => {
  it('ties the failure to the button, which can be pressed again', () => {
    const html = draw(FormFooter, { isSending: false, offeredEmail: 'owner@example.com' });
    const [, id, text] = html.match(/<p id="([^"]*)" role="alert"[^>]*>(.*?)<\/p>/) ?? [];

    assert.match(text, /^Your message could not be sent from here\..*<a href="mailto:owner@example\.com"/);
    assert.match(buttonOf(html), new RegExp(` aria-describedby="${id}"`));
    assert.doesNotMatch(buttonOf(html), / disabled=/);
  });

  it('says nothing of a failure when there is none', () => {
    const html = draw(FormFooter, { isSending: false });

    assert.doesNotMatch(html, /role="alert"|mailto:/);
    assert.doesNotMatch(buttonOf(html), /aria-describedby/);
  });
});
