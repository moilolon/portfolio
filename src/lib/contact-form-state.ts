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
  // Where the focus goes after a failure, because a screen reader reads there what went wrong: the
  // first field to correct or, when no field is wrong, the button that sends. A new object for each
  // failure, even in the same place.
  focusOn: { target: ContactField | 'send' } | null;
}

const EMPTY_FORM: ContactData = { name: '', email: '', subject: '', message: '' };

export const INITIAL_STATE: ContactFormState = {
  values: EMPTY_FORM,
  errors: {},
  isSending: false,
  offerEmail: false,
  notice: { id: 0, isVisible: false, message: 'success', type: 'success' },
  focusOn: null,
};

// The order of the fields on screen is the one of their limits
function placeOfFailure(errors: ContactErrors): ContactFormState['focusOn'] {
  const field = (Object.keys(CONTACT_LIMITS) as ContactField[]).find((name) => errors[name]);
  return { target: field ?? 'send' };
}

// Typing in a field takes its error away
export function changeField(state: ContactFormState, field: ContactField, value: string): ContactFormState {
  return {
    ...state,
    values: { ...state.values, [field]: value },
    errors: { ...state.errors, [field]: undefined },
  };
}

// The message was not sent: these are the errors in its fields, if any
export function refuse(state: ContactFormState, errors: ContactErrors): ContactFormState {
  return { ...state, errors, focusOn: placeOfFailure(errors) };
}

export function startSending(state: ContactFormState): ContactFormState {
  return { ...state, errors: {}, isSending: true, offerEmail: false, focusOn: null };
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
