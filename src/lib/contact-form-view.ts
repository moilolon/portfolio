import type { ContactErrorCode, ContactField } from '@/lib/contact';
import {
  changeField,
  hideNotice,
  pressKey,
  type ContactFormNotice,
  type ContactFormState,
} from '@/lib/contact-form-state';

// What each part of the contact form receives for a state, and the steps it asks for. Pure: the
// form hands it over as it comes.

// Changes the state of the form, starting from the latest one
type Change = (step: (current: ContactFormState) => ContactFormState) => void;

export interface FieldView {
  value: string;
  error?: ContactErrorCode;
  onChange: (value: string) => void;
  // Any key pressed in the control, also those that change nothing
  onKey: (key: string) => void;
}

export interface FooterView {
  isSending: boolean;
  // The address to write to when the message could not be sent from here, and why it could not:
  // without a reason, that was an earlier message
  undelivered?: { reason?: ContactFormNotice['message']; email: string };
  // Whether the server found something to correct in the fields, and it is still there
  asksToCheckFields: boolean;
}

export interface NoticeView extends Pick<ContactFormNotice, 'id' | 'message' | 'type'> {
  onClose: () => void;
}

export const viewField = (state: ContactFormState, field: ContactField, change: Change): FieldView => ({
  value: state.values[field],
  error: state.errors[field],
  onChange: (value) => change((current) => changeField(current, field, value)),
  onKey: (key) => change((current) => pressKey(current, key)),
});

// Nothing of an earlier answer is said again when the form itself refuses the next message
export function viewFooter(state: ContactFormState, contactEmail: string): FooterView {
  const { isSending, offerEmail, isRefusedByForm, notice, errors } = state;
  return {
    isSending,
    undelivered: offerEmail ? { reason: isRefusedByForm ? undefined : notice.message, email: contactEmail } : undefined,
    asksToCheckFields: !isRefusedByForm && notice.message === 'checkFields' && Object.values(errors).some(Boolean),
  };
}

// A notice can only take itself away, not the one that has replaced it
export function viewNotice({ notice }: ContactFormState, change: Change): NoticeView | null {
  const { id, isVisible, message, type } = notice;
  return isVisible ? { id, message, type, onClose: () => change((current) => hideNotice(current, id)) } : null;
}
