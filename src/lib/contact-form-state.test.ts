import './testing/modules.ts';
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import type { ContactOutcome } from './contact-outcome.ts';

const {
  asksToCheckFields,
  changeField,
  hideNotice,
  INITIAL_STATE,
  pressKey,
  receiveOutcome,
  refuse,
  startSending,
} = await import('./contact-form-state.ts');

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
    assert.deepEqual(refuse(filled, { message: 'required', subject: 'required' }).focusOn, { target: 'subject', leavesSender: true });
    assert.deepEqual(receiveOutcome(sending, invalid).focusOn, { target: 'email', leavesSender: true });
  });

  it('is the button that sends when no field is wrong', () => {
    assert.deepEqual(receiveOutcome(sending, failed).focusOn, { target: 'send', leavesSender: false });
    assert.deepEqual(receiveOutcome(sending, { ...invalid, errors: {} }).focusOn, { target: 'send', leavesSender: false });
  });

  it('leaves alone who goes on typing while the message is sent, but not in the next attempt', () => {
    const refused = receiveOutcome(changeField(sending, 'message', 'More'), invalid);

    assert.deepEqual(refused.focusOn, { target: 'email', leavesSender: false });
    assert.equal(refuse(refused, { email: 'invalidEmail' }).focusOn?.leavesSender, true);
    assert.equal(receiveOutcome(startSending(changeField(refused, 'email', 'a')), invalid).focusOn?.leavesSender, true);
  });

  it('leaves alone who presses a key that changes nothing while the message is sent', () => {
    for (const key of ['ArrowLeft', 'Home', ' ']) {
      const refused = receiveOutcome(pressKey(sending, key), invalid);

      assert.deepEqual(refused.focusOn, { target: 'email', leavesSender: false }, key);
      assert.equal(refuse(refused, { email: 'invalidEmail' }).focusOn?.leavesSender, true);
    }
  });

  it('still leaves the sender when the key is the one that sent it, or does nothing alone', () => {
    for (const key of ['Enter', 'Shift', 'Control']) {
      assert.equal(receiveOutcome(pressKey(sending, key), invalid).focusOn?.leavesSender, true, key);
    }
  });

  it('forgets the keys pressed before sending', () => {
    assert.equal(receiveOutcome(startSending(pressKey(filled, 'ArrowLeft')), invalid).focusOn?.leavesSender, true);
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
    const typing = changeField(sending, 'name', 'A');
    const { notice, closesIn, ...rest } = receiveOutcome(typing, { sent: true, message: 'success' });
    const { notice: first, closesIn: never, ...initial } = INITIAL_STATE;

    assert.deepEqual(rest, initial);
    assert.deepEqual([never, closesIn], [null, 2000]);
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

describe('what the form itself says of a message that was not sent', () => {
  it('is the email or, while one is wrong, the fields to check', () => {
    const undelivered = receiveOutcome(sending, failed);
    const refused = receiveOutcome(sending, invalid);

    assert.deepEqual([undelivered.offerEmail, asksToCheckFields(undelivered)], [true, false]);
    assert.deepEqual([refused.offerEmail, asksToCheckFields(refused)], [false, true]);
  });

  it('stops asking to check the fields once they are all corrected, or sent again', () => {
    const refused = receiveOutcome(sending, invalid);
    const halfway = changeField(refused, 'email', 'a');

    assert.equal(asksToCheckFields(halfway), true);
    assert.equal(asksToCheckFields(changeField(halfway, 'message', 'a')), false);
    assert.equal(asksToCheckFields(startSending(refused)), false);
  });

  it('is only in its fields when it did not leave the form', () => {
    assert.equal(asksToCheckFields(refuse(filled, { email: 'invalidEmail' })), false);
  });
});

describe('the window', () => {
  const sent = receiveOutcome(sending, { sent: true, message: 'success' });

  it('closes two seconds after the message is sent, and not after a failure', () => {
    assert.equal(sent.closesIn, 2000);
    assert.equal(hideNotice(sent, sent.notice.id).closesIn, 2000);
    assert.equal(receiveOutcome(sending, failed).closesIn, null);
    assert.equal(receiveOutcome(sending, invalid).closesIn, null);
  });

  it('stays open for who starts another message', () => {
    const another = changeField(sent, 'name', 'A');

    assert.equal(another.closesIn, null);
    assert.equal(startSending(sent).closesIn, null);
    assert.equal(receiveOutcome(startSending(another), failed).closesIn, null);
  });
});

describe('the notice', () => {
  it('is another one each time, even with the same text', () => {
    const first = receiveOutcome(sending, failed);
    const second = receiveOutcome(startSending(first), failed);

    assert.deepEqual(first.notice, { id: 1, isVisible: true, message: 'genericError', type: 'error' });
    assert.equal(second.notice.id, 2);
    assert.equal(receiveOutcome(hideNotice(second, second.notice.id), failed).notice.id, 3);
  });

  it('stays the same one while the message is sent, and goes away when its time is over', () => {
    const { notice } = receiveOutcome(sending, failed);

    assert.equal(startSending({ ...filled, notice }).notice, notice);
    assert.deepEqual(hideNotice({ ...filled, notice }, notice.id).notice, { ...notice, isVisible: false });
  });

  it('is not taken away by the one before, whose time ends just as it arrives', () => {
    const first = receiveOutcome(sending, failed);
    const second = receiveOutcome(startSending(first), failed);

    assert.equal(hideNotice(second, first.notice.id).notice.isVisible, true);
    assert.equal(hideNotice(second, second.notice.id).notice.isVisible, false);
  });
});
