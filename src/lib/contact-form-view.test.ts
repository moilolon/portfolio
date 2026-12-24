import './testing/modules.ts';
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import type { ContactFormState } from './contact-form-state.ts';
import type { ContactOutcome } from './contact-outcome.ts';

const { changeField, INITIAL_STATE, receiveOutcome, refuse, startSending } = await import('./contact-form-state.ts');
const { viewField, viewFooter, viewNotice } = await import('./contact-form-view.ts');

const EMAIL = 'owner@example.com';
const sending = startSending(INITIAL_STATE);
const failed = (message: 'tooMany' | 'captchaUnavailable' | 'captchaFailed' | 'genericError'): ContactOutcome =>
  ({ sent: false, message, errors: {}, offerEmail: true });
const invalid: ContactOutcome = {
  sent: false,
  message: 'checkFields',
  errors: { message: 'tooLong', email: 'invalidEmail' },
  offerEmail: false,
};

// The state of a form after what a part of it asks for
function after(state: ContactFormState, ask: (change: (step: (current: ContactFormState) => ContactFormState) => void) => void) {
  let current = state;
  ask((step) => {
    current = step(current);
  });
  return current;
}

describe('the end of the form', () => {
  const footer = (state: ContactFormState) => viewFooter(state, EMAIL);

  it('says nothing before a failure, while sending or once it is sent', () => {
    const quiet = { undelivered: undefined, asksToCheckFields: false };

    assert.deepEqual(footer(INITIAL_STATE), { isSending: false, ...quiet });
    for (const outcome of [failed('tooMany'), invalid]) {
      assert.deepEqual(footer(startSending(receiveOutcome(sending, outcome))), { isSending: true, ...quiet });
    }
    assert.deepEqual(footer(receiveOutcome(sending, { sent: true, message: 'success' })), { isSending: false, ...quiet });
  });

  it('gives the address and the same reason as the notice when the message cannot be sent', () => {
    for (const reason of ['tooMany', 'captchaUnavailable', 'captchaFailed', 'genericError'] as const) {
      const state = receiveOutcome(sending, failed(reason));

      assert.deepEqual(footer(state), { isSending: false, undelivered: { reason, email: EMAIL }, asksToCheckFields: false });
      assert.equal(viewNotice(state, () => {})?.message, reason);
    }
  });

  it('asks to check the fields while one that the server refused is wrong', () => {
    const refused = receiveOutcome(sending, invalid);
    const halfway = changeField(refused, 'email', 'a');

    assert.deepEqual(footer(refused), { isSending: false, undelivered: undefined, asksToCheckFields: true });
    assert.equal(footer(halfway).asksToCheckFields, true);
    assert.equal(footer(changeField(halfway, 'message', 'a')).asksToCheckFields, false);
  });

  it('keeps nothing of what the server said when the form refuses the next message, but the address', () => {
    const corrected = changeField(changeField(receiveOutcome(sending, invalid), 'email', 'a'), 'message', 'a');

    assert.equal(footer(refuse(corrected, { name: 'required' })).asksToCheckFields, false);
    assert.equal(footer(refuse(INITIAL_STATE, { name: 'required' })).asksToCheckFields, false);
    assert.deepEqual(
      footer(refuse(receiveOutcome(sending, failed('tooMany')), { name: 'required' })).undelivered,
      { reason: undefined, email: EMAIL },
    );
  });

  it('says what the server answers after a refusal of the form', () => {
    const again = startSending(refuse(receiveOutcome(sending, failed('tooMany')), { name: 'required' }));

    assert.equal(footer(receiveOutcome(again, invalid)).asksToCheckFields, true);
    assert.equal(footer(receiveOutcome(again, failed('genericError'))).undelivered?.reason, 'genericError');
  });
});

describe('the notice', () => {
  const noticeOf = (state: ContactFormState) => {
    const { onClose, ...rest } = viewNotice(state, () => {}) ?? { onClose: null };
    return onClose && rest;
  };

  it('is there after each answer, and is another one each time', () => {
    const first = receiveOutcome(sending, failed('tooMany'));

    assert.equal(noticeOf(INITIAL_STATE), null);
    assert.deepEqual(noticeOf(first), { id: 1, message: 'tooMany', type: 'error' });
    assert.deepEqual(noticeOf(receiveOutcome(first, failed('tooMany'))), { id: 2, message: 'tooMany', type: 'error' });
    assert.deepEqual(noticeOf(receiveOutcome(first, { sent: true, message: 'success' })), { id: 2, message: 'success', type: 'success' });
  });

  it('goes away when its time is over, but does not take the next one with it', () => {
    const first = receiveOutcome(sending, failed('tooMany'));
    const second = receiveOutcome(first, failed('tooMany'));
    const endOfFirst = (state: ContactFormState) => after(state, (change) => viewNotice(first, change)?.onClose());

    assert.equal(noticeOf(endOfFirst(first)), null);
    assert.deepEqual(noticeOf(endOfFirst(second)), noticeOf(second));
  });
});

describe('a field', () => {
  it('has its own value and its own error', () => {
    const refused = refuse(changeField(INITIAL_STATE, 'name', 'Ada'), { email: 'invalidEmail' });

    assert.deepEqual([viewField(refused, 'name', () => {}).value, viewField(refused, 'name', () => {}).error], ['Ada', undefined]);
    assert.deepEqual([viewField(refused, 'email', () => {}).value, viewField(refused, 'email', () => {}).error], ['', 'invalidEmail']);
  });

  it('changes the latest state with what is typed in it', () => {
    const typed = after(changeField(INITIAL_STATE, 'name', 'Ada'), (change) => viewField(INITIAL_STATE, 'subject', change).onChange('Hello'));

    assert.deepEqual(typed.values, { ...INITIAL_STATE.values, name: 'Ada', subject: 'Hello' });
  });

  it('tells that the visitor is busy with the keys pressed in it', () => {
    const press = (key: string) => after(sending, (change) => viewField(sending, 'name', change).onKey(key)).hasTypedMeanwhile;

    assert.deepEqual([press('ArrowLeft'), press('Enter')], [true, false]);
  });
});
