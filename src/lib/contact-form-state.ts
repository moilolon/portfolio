import { CONTACT_LIMITS, type ContactData, type ContactErrors, type ContactField } from '@/lib/contact';
import type { ContactOutcome } from '@/lib/contact-outcome';

// What the contact form shows, and how it changes with each step. Pure: the form draws it.

export interface ContactFormState {
  values: ContactData;
  errors: ContactErrors;
  isSending: boolean;
  // Whether the message could not be sent from here, to offer the email address instead
  offerEmail: boolean;
  // The last notice. Its id is new each time: a notice like the one before is another one, which
  // is announced again and has its whole time on screen.
  notice: { id: number; isVisible: boolean; message: ContactOutcome['message']; type: 'success' | 'error' };
  // The first field to correct, where the focus goes: that is how a screen reader tells the
  // error. A new object each time the message is refused, even for the same field.
  toCorrect: { field: ContactField } | null;
}

const EMPTY_FORM: ContactData = { name: '', email: '', subject: '', message: '' };

export const INITIAL_STATE: ContactFormState = {
  values: EMPTY_FORM,
  errors: {},
  isSending: false,
  offerEmail: false,
  notice: { id: 0, isVisible: false, message: 'success', type: 'success' },
  toCorrect: null,
};

// The order of the fields on screen is the one of their limits
function firstToCorrect(errors: ContactErrors): ContactFormState['toCorrect'] {
  const field = (Object.keys(CONTACT_LIMITS) as ContactField[]).find((name) => errors[name]);
  return field ? { field } : null;
}

// Typing in a field takes its error away
export function changeField(state: ContactFormState, field: ContactField, value: string): ContactFormState {
  return {
    ...state,
    values: { ...state.values, [field]: value },
    errors: { ...state.errors, [field]: undefined },
  };
}

// The form itself found something to correct
export function refuse(state: ContactFormState, errors: ContactErrors): ContactFormState {
  return { ...state, errors, toCorrect: firstToCorrect(errors) };
}

export function startSending(state: ContactFormState): ContactFormState {
  return { ...state, errors: {}, isSending: true, offerEmail: false, toCorrect: null };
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
    ? { ...next, values: EMPTY_FORM, errors: {} }
    : { ...refuse(next, outcome.errors), offerEmail: outcome.offerEmail };
}

export function hideNotice(state: ContactFormState): ContactFormState {
  return { ...state, notice: { ...state.notice, isVisible: false } };
}
