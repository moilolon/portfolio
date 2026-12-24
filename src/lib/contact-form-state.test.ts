import './testing/modules.ts';
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import type { ContactOutcome } from './contact-outcome.ts';

const { changeField, hideNotice, INITIAL_STATE, receiveOutcome, refuse, startSending } = await import('./contact-form-state.ts');

const values = { name: 'Ada', email: 'ada@example.com', subject: 'Hello', message: 'Hi there' };
const filled = { ...INITIAL_STATE, values };
const sending = startSending(filled);
const failed: ContactOutcome = { sent: false, message: 'genericError', errors: {}, offerEmail: true };
const invalid: ContactOutcome = {
  sent: false,
  message: 'checkFields',
  errors: { message: 'tooLong', email: 'invalidEmail' },
  offerEmail: false,
};

describe('where the focus goes after a failure', () => {
  it('is the first field to correct on screen, whatever the order of the errors', () => {
    assert.deepEqual(refuse(filled, { message: 'required', subject: 'required' }).focusOn, { target: 'subject' });
    assert.deepEqual(receiveOutcome(sending, invalid).focusOn, { target: 'email' });
  });

  it('is the button that sends when no field is wrong', () => {
    assert.deepEqual(receiveOutcome(sending, failed).focusOn, { target: 'send' });
    assert.deepEqual(receiveOutcome(sending, { ...invalid, errors: {} }).focusOn, { target: 'send' });
  });

  it('is asked for again when it fails again in the same place', () => {
    const field = refuse(filled, { email: 'invalidEmail' });
    const button = receiveOutcome(sending, failed);

    assert.notEqual(refuse(field, { email: 'invalidEmail' }).focusOn, field.focusOn);
    assert.notEqual(receiveOutcome(button, failed).focusOn, button.focusOn);
  });

  it('is not asked for again while typing', () => {
    const refused = refuse(filled, { name: 'required', email: 'invalidEmail' });

    assert.equal(changeField(refused, 'name', 'A').focusOn, refused.focusOn);
  });

  it('is nowhere while the message is sent, and once it is sent', () => {
    const again = startSending(refuse(filled, { name: 'required' }));

    assert.equal(again.focusOn, null);
    assert.equal(receiveOutcome(again, { sent: true, message: 'success' }).focusOn, null);
  });
});

describe('the contact form', () => {
  it('takes away the error of the field that changes, and only that one', () => {
    const { errors, values: typed } = changeField(refuse(filled, { name: 'required', email: 'invalidEmail' }), 'name', 'A');

    assert.deepEqual(errors, { name: undefined, email: 'invalidEmail' });
    assert.deepEqual(typed, { ...values, name: 'A' });
  });

  it('forgets the last failure while it sends', () => {
    const again = startSending(receiveOutcome(sending, failed));

    assert.equal(again.isSending, true);
    assert.equal(again.offerEmail, false);
    assert.deepEqual(again.errors, {});
  });

  it('is empty and ready again after a message is sent', () => {
    const { notice, ...rest } = receiveOutcome(sending, { sent: true, message: 'success' });
    const { notice: first, ...initial } = INITIAL_STATE;

    assert.deepEqual(rest, initial);
    assert.deepEqual(notice, { id: first.id + 1, isVisible: true, message: 'success', type: 'success' });
  });

  it('keeps what was written after a failure, and offers the email when the outcome says so', () => {
    const afterFailure = receiveOutcome(sending, failed);
    assert.deepEqual(afterFailure.values, values);
    assert.equal(afterFailure.isSending, false);
    assert.equal(afterFailure.offerEmail, true);

    const afterRefusal = receiveOutcome(sending, invalid);
    assert.deepEqual(afterRefusal.errors, { message: 'tooLong', email: 'invalidEmail' });
    assert.equal(afterRefusal.offerEmail, false);
  });
});

describe('the notice', () => {
  it('is another one each time, even with the same text', () => {
    const first = receiveOutcome(sending, failed);
    const second = receiveOutcome(startSending(first), failed);

    assert.deepEqual(first.notice, { id: 1, isVisible: true, message: 'genericError', type: 'error' });
    assert.equal(second.notice.id, 2);
    assert.equal(receiveOutcome(hideNotice(second), failed).notice.id, 3);
  });

  it('stays the same one while the message is sent, and goes away when its time is over', () => {
    const { notice } = receiveOutcome(sending, failed);

    assert.equal(startSending({ ...filled, notice }).notice, notice);
    assert.deepEqual(hideNotice({ ...filled, notice }).notice, { ...notice, isVisible: false });
  });
});
