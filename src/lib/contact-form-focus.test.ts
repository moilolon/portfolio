import './testing/modules.ts';
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import type { ContactOutcome } from './contact-outcome.ts';
import { element, focusOn, setSmallScreen } from './testing/focus.ts';

const { focusFailure, SMALL_SCREEN_ID } = await import('./contact-form-focus.ts');
const { changeField, INITIAL_STATE, pressKey, receiveOutcome, refuse, startSending } = await import('./contact-form-state.ts');

const wrongEmail: ContactOutcome = { sent: false, message: 'checkFields', errors: { email: 'invalidEmail' }, offerEmail: false };
const failed: ContactOutcome = { sent: false, message: 'genericError', errors: {}, offerEmail: true };

// A form, and where its focus ends after a failure
function drawForm({ hasBox = false, isSmall = false } = {}) {
  setSmallScreen(isSmall);
  const [email, message, send, note, close] = [element(), element(), element(), element(), element()];
  const controls: Record<string, HTMLElement> = { '[name="email"]': email, '[name="message"]': message, '[type="submit"]': send };
  const box = element();
  const said = Object.assign(element(), { closest: () => box });
  if (hasBox) {
    controls[`#${SMALL_SCREEN_ID}`] = said;
  }
  const partOf = (...controls: unknown[]) => Object.assign(element(), { contains: (other: unknown) => controls.includes(other) });
  const parts = { email: partOf(email), message: partOf(message), end: partOf(send, note) };
  const form = { querySelector: (selector: string) => controls[selector] ?? null, children: Object.values(parts) } as unknown as HTMLElement;
  return { form, email, message, send, note, close, box, parts };
}

describe('focusFailure', () => {
  it('goes to the field, or to the button, when the focus was lost while sending', () => {
    const { form, email, send } = drawForm();
    focusOn(null);

    focusFailure(form, receiveOutcome(startSending(INITIAL_STATE), wrongEmail).focusOn, send);
    assert.deepEqual([email.focus.mock.callCount(), send.focus.mock.callCount()], [1, 0]);

    focusFailure(form, receiveOutcome(startSending(INITIAL_STATE), failed).focusOn, send);
    assert.deepEqual([email.focus.mock.callCount(), send.focus.mock.callCount()], [1, 1]);
  });

  it('goes to the field from the control the message was sent from', () => {
    const { form, email, message, send } = drawForm();

    focusOn(send);
    focusFailure(form, refuse(INITIAL_STATE, { email: 'required' }).focusOn, send);
    focusOn(message);
    focusFailure(form, receiveOutcome(startSending(INITIAL_STATE), wrongEmail).focusOn, message);
    assert.equal(email.focus.mock.callCount(), 2);
  });

  it('stays with a visitor who has moved to another control', () => {
    const { form, email, message, send, close } = drawForm();

    for (const elsewhere of [message, close]) {
      focusOn(elsewhere);
      focusFailure(form, receiveOutcome(startSending(INITIAL_STATE), wrongEmail).focusOn, send);
      focusFailure(form, receiveOutcome(startSending(INITIAL_STATE), failed).focusOn, send);
    }
    assert.deepEqual([email.focus.mock.callCount(), send.focus.mock.callCount()], [0, 0]);
  });

  it('stays with a visitor who sent from a field and goes on typing in it', () => {
    const { form, email, message } = drawForm();
    const typing = changeField(startSending(INITIAL_STATE), 'message', 'Hi there and more');

    focusOn(message);
    focusFailure(form, receiveOutcome(typing, wrongEmail).focusOn, message);
    assert.equal(email.focus.mock.callCount(), 0);
  });

  it('stays with a visitor who sent from a field and moves the caret in it', () => {
    const { form, email, message } = drawForm();
    const moving = pressKey(startSending(INITIAL_STATE), 'ArrowLeft');

    focusOn(message);
    focusFailure(form, receiveOutcome(moving, wrongEmail).focusOn, message);
    assert.equal(email.focus.mock.callCount(), 0);
  });

  it('stays in the field it was sent from when no field is wrong', () => {
    const { form, message, send } = drawForm();

    focusOn(message);
    focusFailure(form, receiveOutcome(startSending(INITIAL_STATE), failed).focusOn, message);
    assert.equal(send.focus.mock.callCount(), 0);
  });

  it('does not move when nothing has failed', () => {
    const { form, email, send } = drawForm();

    focusOn(null);
    focusFailure(form, INITIAL_STATE.focusOn, null);
    assert.deepEqual([email.focus.mock.callCount(), send.focus.mock.callCount()], [0, 0]);
  });
});

describe('what a small window shows after a failure', () => {
  // What is scrolled into view, in order
  function scrolled(drawn: ReturnType<typeof drawForm>, focused: Element | null, outcome = wrongEmail) {
    const { form, send, note, box, parts } = drawn;
    const order: string[] = [];
    for (const [name, part] of Object.entries({ send, note, box, ...parts })) {
      (part as ReturnType<typeof element>).scrollIntoView.mock.mockImplementation((how: unknown) => {
        assert.deepEqual(how, { block: 'nearest' });
        order.push(name);
      });
    }
    focusOn(focused);
    focusFailure(form, receiveOutcome(startSending(INITIAL_STATE), outcome).focusOn, null);
    return order;
  }

  it('is the button, the box and, before them if they do not fit, the field to correct', () => {
    const drawn = drawForm({ hasBox: true, isSmall: true });

    assert.deepEqual(scrolled(drawn, drawn.email), ['send', 'box', 'email']);
    assert.deepEqual(scrolled(drawn, null), ['send', 'box', 'email']);
    assert.deepEqual(scrolled(drawn, drawn.close), ['send', 'box', 'email']);
  });

  it('is the field that a visitor is typing in, instead of the one to correct', () => {
    const drawn = drawForm({ hasBox: true, isSmall: true });

    assert.deepEqual(scrolled(drawn, drawn.message), ['send', 'box', 'message']);
  });

  it('is the box and the button when no field is wrong, though the button never lost the focus', () => {
    const drawn = drawForm({ hasBox: true, isSmall: true });

    assert.deepEqual(scrolled(drawn, drawn.message, failed), ['send', 'box', 'message']);
    assert.deepEqual(scrolled(drawn, drawn.send, failed), ['send', 'box']);
    assert.deepEqual(scrolled(drawn, null, failed), ['send', 'box']);
  });

  it('is the link that a visitor has gone on to, not all of the note that it is in', () => {
    const drawn = drawForm({ hasBox: true, isSmall: true });

    assert.deepEqual(scrolled(drawn, drawn.note, failed), ['send', 'box', 'note']);
  });

  it('is the whole field, with its error, when the form itself refuses the message', () => {
    const drawn = drawForm({ isSmall: true });

    assert.deepEqual(scrolled(drawn, drawn.email), ['email']);
  });

  it('is not left to the browser, which would scroll by itself to what takes the focus', () => {
    for (const isSmall of [true, false]) {
      const drawn = drawForm({ hasBox: true, isSmall });

      scrolled(drawn, null);
      assert.deepEqual(drawn.email.focus.mock.calls.map((made) => made.arguments), [[{ preventScroll: isSmall }]]);
    }
  });

  it('is the button when that is all there is to show', () => {
    assert.deepEqual(scrolled(drawForm({ isSmall: true }), null, failed), ['send']);
  });

  it('stays as the browser leaves it from `sm` up', () => {
    const drawn = drawForm({ hasBox: true });

    assert.deepEqual(scrolled(drawn, null), []);
    assert.deepEqual(scrolled(drawn, drawn.send, failed), []);
  });
});
