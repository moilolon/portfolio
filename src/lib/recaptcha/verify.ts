import 'server-only';
import { RECAPTCHA_CONTACT_ACTION } from '@/lib/recaptcha';

// The server half of reCAPTCHA v3: asks Google about a token and decides on its verdict.
// The browser half, which gets the token, is src/lib/recaptcha.ts.

export type RecaptchaVerdict = {
  'success': boolean;
  'score'?: number;
  'action'?: string;
  'hostname'?: string;
  'error-codes'?: string[];
};

// Minimum reCAPTCHA v3 score accepted (0.5 is moderate confidence)
const RECAPTCHA_MIN_SCORE = 0.5;

// The error codes Google documents. Only these are logged.
const RECAPTCHA_ERROR_CODES = [
  'missing-input-secret',
  'invalid-input-secret',
  'missing-input-response',
  'invalid-input-response',
  'bad-request',
  'timeout-or-duplicate',
];

const isContactAction = (verdict: RecaptchaVerdict) => verdict.action === RECAPTCHA_CONTACT_ACTION;

// The token must be valid, come from the contact form and look human enough. The types say what
// Google documents, and the answer is checked against them: anything else is turned away.
export function isAcceptedVisitor(verdict: RecaptchaVerdict): boolean {
  const { success, score } = verdict;
  return success === true
    && isContactAction(verdict)
    && typeof score === 'number'
    && Number.isFinite(score)
    && score >= RECAPTCHA_MIN_SCORE;
}

// Why a visitor was turned away. The browser chooses the action, and the answer could repeat the
// token, so no text of the verdict is logged as it comes.
function logRejection(verdict: RecaptchaVerdict) {
  if (verdict.success === true) {
    console.error('reCAPTCHA rejected:', {
      isContactAction: isContactAction(verdict),
      score: typeof verdict.score === 'number' ? verdict.score : typeof verdict.score,
    });
    return;
  }
  const codes: unknown = verdict['error-codes'];
  console.error(
    'reCAPTCHA verification failed:',
    Array.isArray(codes)
      ? codes.map((code) => (RECAPTCHA_ERROR_CODES.includes(code) ? code : 'unlisted'))
      : 'no error codes',
  );
}

// Whether the visitor who brings this token may send a message. It throws when Google cannot be
// reached or does not answer in 5 seconds.
export async function verifyRecaptcha(token: string): Promise<boolean> {
  const response = await fetch(
    'https://www.google.com/recaptcha/api/siteverify',
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: new URLSearchParams({
        secret: process.env.RECAPTCHA_SECRET_KEY!,
        response: token,
      }),
      signal: AbortSignal.timeout(5000),
    },
  );

  const verdict: RecaptchaVerdict = await response.json();

  if (isAcceptedVisitor(verdict)) {
    return true;
  }

  logRejection(verdict);
  return false;
}
