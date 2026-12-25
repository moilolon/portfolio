'use client';

import { useTranslations } from 'next-intl';
import { LoadingSpinnerIcon } from '@/components/icons/forms';
import { SMALL_SCREEN_ID } from '@/lib/contact-form-focus';
import type { FooterView } from '@/lib/contact-form-view';

const FAILURE_ID = 'send-error';
const failureClass = 'rounded-lg border border-red-500/40 bg-red-500/10 p-3 text-sm';
const linkClass = 'text-blue-500 hover:text-blue-600';

// The end of the contact form: what to do when it cannot be sent, its button and the note of
// reCAPTCHA. The failure describes the button, as the error of a field describes the field.
export default function FormFooter({ isSending, undelivered, asksToCheckFields }: FooterView) {
  const t = useTranslations('contact');
  const reason = undelivered?.reason;

  return (
    <>
      {/* From `sm` up the notice says the reason, and what to check. The address stays there after
          an earlier message; below, where it would push the fields away, it does not. */}
      {undelivered && (
        <p id={reason && FAILURE_ID} role="alert" className={reason ? failureClass : `max-sm:hidden ${failureClass}`}>
          {reason && <span id={SMALL_SCREEN_ID} className="sm:hidden">{`${t(reason)} `}</span>}
          {t.rich('fallback', {
            email: () => (
              <a href={`mailto:${undelivered.email}`} className={`font-medium ${linkClass}`}>
                {undelivered.email}
              </a>
            ),
          })}
        </p>
      )}
      {asksToCheckFields && (
        <p id={SMALL_SCREEN_ID} role="alert" className={`sm:hidden ${failureClass}`}>{t('checkFields')}</p>
      )}

      <div>
        <button
          type="submit"
          disabled={isSending}
          aria-describedby={reason && FAILURE_ID}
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
