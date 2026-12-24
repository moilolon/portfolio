import { readContactErrors, type ContactApiError, type ContactErrors } from '@/lib/contact';

// What the visitor is told after sending the contact form. It decides from the answer of the
// server only: the request is src/lib/contact-request.ts, and the form draws the outcome.

// The messages "contact.<key>" that explain why a message was not sent
type FailureMessage = 'checkFields' | 'captchaUnavailable' | 'captchaFailed' | 'tooMany' | 'genericError';

interface ContactFailure {
  sent: false;
  message: FailureMessage;
  // What to correct in each field
  errors: ContactErrors;
  // Whether to offer the email address, because trying again from here may not work
  offerEmail: boolean;
}

export type ContactOutcome = { sent: true; message: 'success' } | ContactFailure;

const failure = (message: FailureMessage, offerEmail = true): ContactFailure =>
  ({ sent: false, message, errors: {}, offerEmail });

// What each code of the API means for the visitor. A code without its line here does not compile.
const REJECTIONS: Record<ContactApiError, ContactFailure> = {
  invalid_request: failure('genericError'),
  validation: failure('checkFields', false),
  recaptcha_required: failure('captchaFailed'),
  recaptcha_failed: failure('captchaFailed'),
  store_failed: failure('genericError'),
  internal: failure('genericError'),
};

const isApiError = (code: unknown): code is ContactApiError =>
  typeof code === 'string' && Object.hasOwn(REJECTIONS, code);

// The body is what came as JSON, or undefined when it was something else
export function readContactAnswer(status: number, body?: unknown): ContactOutcome {
  if (status >= 200 && status < 300) {
    return { sent: true, message: 'success' };
  }
  // The rate limit of the Vercel Firewall, which knows nothing of the codes of the API
  if (status === 429) {
    return failure('tooMany');
  }

  const { error, fields } = (body ?? {}) as { error?: unknown; fields?: unknown };
  if (!isApiError(error)) {
    return failure('genericError');
  }
  if (error !== 'validation') {
    return REJECTIONS[error];
  }
  const errors = readContactErrors(fields);
  // With no field to point at, there is nothing the visitor can correct
  return Object.keys(errors).length > 0 ? { ...REJECTIONS.validation, errors } : failure('genericError');
}

// What stopped a message before any answer: the reCAPTCHA script, usually because of a content
// blocker, or the network
export function readContactInterruption(cause: 'captcha' | 'network'): ContactOutcome {
  return failure(cause === 'captcha' ? 'captchaUnavailable' : 'genericError');
}
