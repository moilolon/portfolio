import { CONTACT_LIMITS, type ContactData, type ContactErrors, type ContactField } from '@/lib/contact';
import type { ContactOutcome } from '@/lib/contact-outcome';

// What the contact form shows, and how it changes with each step. Pure: the form draws it.

// Where the focus goes after a failure, because a screen reader reads there what went wrong: the
// first field to correct or, when no field is wrong, the button that sends
export interface FocusRequest {
  target: ContactField | 'send';
  // Whether it also leaves the control the message was sent from. Not to go to the button, which
  // only recovers a focus that was lost, nor when the visitor has gone on using the keyboard in a field.
  leavesSender: boolean;
}

// The last notice. Its id is new each time: a notice like the one before is another one, which is
// announced again and has its whole time on screen.
export interface ContactFormNotice {
  id: number;
  isVisible: boolean;
  message: ContactOutcome['message'];
  type: 'success' | 'error';
}

export interface ContactFormState {
  values: ContactData;
  errors: ContactErrors;
  isSending: boolean;
  // Whether a key was pressed in a field while the message was being sent, even if it changed nothing
  hasTypedMeanwhile: boolean;
  // Whether the message could not be sent from here, to offer the email address instead
  offerEmail: boolean;
  // Whether the form itself refused the last attempt, so what the server said is about an earlier one
  isRefusedByForm: boolean;
  notice: ContactFormNotice;
  // A new object for each failure, even in the same place
  focusOn: FocusRequest | null;
  // How long the window stays open, in milliseconds, once the message is sent: the time to read the
  // confirmation. Null when it is not going to close.
  closesIn: number | null;
}

const EMPTY_FORM: ContactData = { name: '', email: '', subject: '', message: '' };

export const INITIAL_STATE: ContactFormState = {
  values: EMPTY_FORM,
  errors: {},
  isSending: false,
  hasTypedMeanwhile: false,
  offerEmail: false,
  isRefusedByForm: false,
  notice: { id: 0, isVisible: false, message: 'success', type: 'success' },
  focusOn: null,
  closesIn: null,
};

// The order of the fields on screen is the one of their limits
function placeOfFailure(errors: ContactErrors, hasTypedMeanwhile: boolean): FocusRequest {
  const field = (Object.keys(CONTACT_LIMITS) as ContactField[]).find((name) => errors[name]);
  return field ? { target: field, leavesSender: !hasTypedMeanwhile } : { target: 'send', leavesSender: false };
}

// Typing in a field takes its error away, and keeps the window open: it is another message
export function changeField(state: ContactFormState, field: ContactField, value: string): ContactFormState {
  return {
    ...state,
    values: { ...state.values, [field]: value },
    errors: { ...state.errors, [field]: undefined },
    hasTypedMeanwhile: state.isSending,
    closesIn: null,
  };
}

// Keys that do not show that a field is being used. Enter sends, and stays pressed for a moment after
// sending; in the message it writes a new line, which counts as a change of the text. The others do
// nothing alone, and a screen reader is silenced with Control.
const IDLE_KEYS = ['Enter', 'Shift', 'Control', 'Alt', 'AltGraph', 'Meta', 'CapsLock'];

// A key pressed in a field. The caret may move, or a space be typed that the browser does not count as
// a change of the email: the visitor is busy there all the same.
export function pressKey(state: ContactFormState, key: string): ContactFormState {
  return state.isSending && !IDLE_KEYS.includes(key) ? { ...state, hasTypedMeanwhile: true } : state;
}

// The message was not sent: these are the errors in its fields, if any
const fail = (state: ContactFormState, errors: ContactErrors): ContactFormState =>
  ({ ...state, errors, focusOn: placeOfFailure(errors, state.hasTypedMeanwhile), hasTypedMeanwhile: false });

// The form found the errors by itself, and the message did not leave it
export const refuse = (state: ContactFormState, errors: ContactErrors): ContactFormState =>
  ({ ...fail(state, errors), isRefusedByForm: true });

export function startSending(state: ContactFormState): ContactFormState {
  return { ...state, errors: {}, isSending: true, offerEmail: false, isRefusedByForm: false, focusOn: null, closesIn: null };
}

export function receiveOutcome(state: ContactFormState, outcome: ContactOutcome): ContactFormState {
  const next: ContactFormState = {
    ...state,
    isSending: false,
    notice: {
      id: state.notice.id + 1,
      isVisible: true,
      message: outcome.message,
      type: outcome.sent ? 'success' : 'error',
    },
  };

  return outcome.sent
    ? { ...next, values: EMPTY_FORM, errors: {}, hasTypedMeanwhile: false, closesIn: 2000 }
    : { ...fail(next, outcome.errors), offerEmail: outcome.offerEmail };
}

// The notice with that id has had its time. Another one may have arrived meanwhile: it stays.
export function hideNotice(state: ContactFormState, id: number): ContactFormState {
  return state.notice.id === id ? { ...state, notice: { ...state.notice, isVisible: false } } : state;
}
