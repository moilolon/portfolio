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

// The token must be valid, come from the contact form and look human enough
export function isAcceptedVisitor(verdict: RecaptchaVerdict): boolean {
  if (!verdict.success || verdict.action !== RECAPTCHA_CONTACT_ACTION) {
    return false;
  }
  // Not the same as `>=`: a score that cannot be read as a number ('abc'), which Google does not
  // document, is never below the minimum, so it is accepted. Turning it away would be a bugfix.
  return !((verdict.score ?? 0) < RECAPTCHA_MIN_SCORE);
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

  if (verdict.success) {
    console.error('reCAPTCHA rejected:', { action: verdict.action, score: verdict.score });
  } else {
    console.error('reCAPTCHA verification failed:', verdict['error-codes']);
  }
  return false;
}
