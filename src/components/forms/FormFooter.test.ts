import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { draw } from '../../lib/testing/components.ts';

const { default: FormFooter } = await import('./FormFooter.tsx');

const buttonOf = (html: string) => html.match(/<button[^>]*>/)?.[0] ?? '';

const quiet = { isSending: false, asksToCheckFields: false };

describe('FormFooter', () => {
  it('ties the failure to the button, which can be pressed again', () => {
    const html = draw(FormFooter, { ...quiet, undelivered: { reason: 'tooMany', email: 'owner@example.com' } });
    const [, id, text] = html.match(/<p id="([^"]*)" role="alert"[^>]*>(.*?)<\/p>/) ?? [];

    assert.match(text, /Your message could not be sent from here\..*<a href="mailto:owner@example\.com"/);
    assert.match(buttonOf(html), new RegExp(` aria-describedby="${id}"`));
    assert.doesNotMatch(buttonOf(html), / disabled=/);
  });

  it('says the reason once, before the email, and only where the notice that says it is not shown', () => {
    for (const [reason, sentence] of [
      ['tooMany', 'Too many messages. Please try again in a minute.'],
      ['captchaUnavailable', 'The anti-spam check could not load.'],
      ['captchaFailed', 'The anti-spam check did not pass. Please try again.'],
      ['genericError', 'Something went wrong. Please try again in a moment.'],
    ] as const) {
      const html = draw(FormFooter, { ...quiet, undelivered: { reason, email: 'owner@example.com' } });
      const [, classes, said] = html.match(/<p [^>]*role="alert"[^>]*><span id="small-screen-failure" class="([^"]*)">(.*?) <\/span>Your message/) ?? [];

      assert.equal(said, sentence);
      assert.equal(classes, 'sm:hidden');
      assert.equal(html.split(sentence).length, 2, 'said once');
      assert.equal(html.match(/role="alert"/g)?.length, 1);
    }
  });

  it('asks to check the fields only where the notice that says it is not shown', () => {
    const html = draw(FormFooter, { ...quiet, asksToCheckFields: true });
    const [, classes, text] = html.match(/<p id="small-screen-failure" role="alert" class="([^"]*)">(.*?)<\/p>/) ?? [];

    assert.equal(text, 'Please check the highlighted fields');
    assert.deepEqual(classes.split(' ').filter((name) => /hidden/.test(name)), ['sm:hidden']);
  });

  it('keeps the address of an earlier failure only where the fields do not need its room, and says no more of it', () => {
    const html = draw(FormFooter, { ...quiet, undelivered: { email: 'owner@example.com' } });
    const [, classes, text] = html.match(/<p role="alert" class="([^"]*)">(.*?)<\/p>/) ?? [];

    assert.match(text, /^Your message could not be sent from here\./);
    assert.deepEqual(classes.split(' ').filter((name) => /hidden/.test(name)), ['max-sm:hidden']);
    assert.doesNotMatch(buttonOf(html), /aria-describedby/);
  });

  it('says nothing of a failure when there is none', () => {
    const html = draw(FormFooter, quiet);

    assert.doesNotMatch(html, /role="alert"|mailto:/);
    assert.doesNotMatch(buttonOf(html), /aria-describedby/);
  });
});
