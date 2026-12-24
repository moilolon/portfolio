'use client';

import { useTranslations } from 'next-intl';
import { LoadingSpinnerIcon } from '@/components/icons/forms';
import type { ContactOutcome } from '@/lib/contact-outcome';

interface FormFooterProps {
  isSending: boolean;
  // Why the message could not be sent from here, and the address to write to instead
  undelivered?: { reason: ContactOutcome['message']; email: string };
  // Whether the server found something to correct in the fields
  asksToCheckFields?: boolean;
}

const FAILURE_ID = 'send-error';
const failureClass = 'rounded-lg border border-red-500/40 bg-red-500/10 p-3 text-sm';
const linkClass = 'text-blue-500 hover:text-blue-600';

// The end of the contact form: what to do when it cannot be sent, its button and the note of
// reCAPTCHA. The failure describes the button, as the error of a field describes the field.
export default function FormFooter({ isSending, undelivered, asksToCheckFields }: FormFooterProps) {
  const t = useTranslations('contact');

  return (
    <>
      {/* From `sm` up the notice says the reason, and what to check */}
      {undelivered && (
        <p id={FAILURE_ID} role="alert" className={failureClass}>
          <span className="sm:hidden">{`${t(undelivered.reason)} `}</span>
          {t.rich('fallback', {
            email: () => (
              <a href={`mailto:${undelivered.email}`} className={`font-medium ${linkClass}`}>
                {undelivered.email}
              </a>
            ),
          })}
        </p>
      )}
      {asksToCheckFields && <p role="alert" className={`sm:hidden ${failureClass}`}>{t('checkFields')}</p>}

      <div>
        <button
          type="submit"
          disabled={isSending}
          aria-describedby={undelivered ? FAILURE_ID : undefined}
          className="inline-flex w-full justify-center py-2.5 px-6 border border-transparent shadow-sm text-sm font-medium rounded-full text-background bg-foreground hover:bg-foreground/90 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-card focus:ring-foreground disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer transition-all duration-200"
        >
          {isSending ? (
            <span className="flex items-center">
              <LoadingSpinnerIcon className="-ml-1 mr-2 text-current" />
              {t('sending')}
            </span>
          ) : t('send')}
        </button>
        <small className="block text-xs text-foreground/60 mt-4">
          {t.rich('recaptcha', {
            privacy: (chunks) => (
              <a href="https://policies.google.com/privacy" target="_blank" rel="noopener noreferrer" className={linkClass}>
                {chunks}
              </a>
            ),
            terms: (chunks) => (
              <a href="https://policies.google.com/terms" target="_blank" rel="noopener noreferrer" className={linkClass}>
                {chunks}
              </a>
            ),
          })}
        </small>
      </div>
    </>
  );
}
