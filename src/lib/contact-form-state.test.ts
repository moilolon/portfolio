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

describe('the field to correct', () => {
  it('is the first one on screen, whatever the order of the errors', () => {
    assert.deepEqual(refuse(filled, { message: 'required', subject: 'required' }).toCorrect, { field: 'subject' });
    assert.deepEqual(receiveOutcome(sending, invalid).toCorrect, { field: 'email' });
  });

  it('is asked for again when the same field is refused again', () => {
    const first = refuse(filled, { email: 'invalidEmail' });

    assert.notEqual(refuse(first, { email: 'invalidEmail' }).toCorrect, first.toCorrect);
  });

  it('is not asked for again while typing', () => {
    const refused = refuse(filled, { name: 'required', email: 'invalidEmail' });

    assert.equal(changeField(refused, 'name', 'A').toCorrect, refused.toCorrect);
  });

  it('is none when nothing in the fields is wrong', () => {
    assert.equal(receiveOutcome(sending, failed).toCorrect, null);
    assert.equal(startSending(refuse(filled, { name: 'required' })).toCorrect, null);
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
