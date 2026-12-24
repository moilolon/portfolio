'use client';

import { useEffect, useRef, useState } from 'react';
import { useTranslations } from 'next-intl';
import Toast from '@/components/ui/Toast';
import Field, { type FieldDefinition } from '@/components/forms/Field';
import {
  CONTACT_HONEYPOT_FIELD,
  validateContact,
  type ContactData,
  type ContactErrors,
  type ContactField,
} from '@/lib/contact';
import { prepareContactRequest, sendContactMessage } from '@/lib/contact-request';
import { EmailIcon, LoadingSpinnerIcon, MessageIcon, UserIcon } from '@/components/icons/forms';

interface ContactFormProps {
  // The address offered when a message cannot be sent
  contactEmail: string;
  onSuccess?: () => void;
}

const EMPTY_FORM: ContactData = { name: '', email: '', subject: '', message: '' };

// The fields, in order
const FIELDS: FieldDefinition[] = [
  { field: 'name', control: { type: 'text', autoComplete: 'name', Icon: UserIcon } },
  { field: 'email', control: { type: 'email', autoComplete: 'email', Icon: EmailIcon } },
  { field: 'subject', control: { type: 'text', autoComplete: 'off', Icon: MessageIcon } },
  { field: 'message', control: { rows: 4 } },
];

const linkClass = 'text-blue-500 hover:text-blue-600';

export default function ContactForm({ contactEmail, onSuccess }: ContactFormProps) {
  const t = useTranslations('contact');
  const [values, setValues] = useState<ContactData>(EMPTY_FORM);
  const [errors, setErrors] = useState<ContactErrors>({});
  const [honeypot, setHoneypot] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  // Set when the message could not be sent from here, to offer the email address instead
  const [showEmailFallback, setShowEmailFallback] = useState(false);
  const [toast, setToast] = useState<{
    show: boolean;
    message: string;
    type: 'success' | 'error';
  }>({ show: false, message: '', type: 'success' });
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // As soon as the form opens, before it is sent
  useEffect(() => prepareContactRequest(), []);

  // Do not close a modal that is already gone
  useEffect(() => () => {
    if (closeTimer.current) {
      clearTimeout(closeTimer.current);
    }
  }, []);

  const handleChange = (field: ContactField, value: string) => {
    setValues((current) => ({ ...current, [field]: value }));
    if (errors[field]) {
      setErrors((current) => ({ ...current, [field]: undefined }));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const validation = validateContact(values);
    setErrors(validation.errors);
    if (!validation.valid) {
      return;
    }

    setIsSubmitting(true);
    setShowEmailFallback(false);

    const outcome = await sendContactMessage(validation.data, honeypot);

    setIsSubmitting(false);
    setToast({ show: true, message: t(outcome.message), type: outcome.sent ? 'success' : 'error' });

    if (!outcome.sent) {
      setErrors(outcome.errors);
      setShowEmailFallback(outcome.offerEmail);
      return;
    }

    setValues(EMPTY_FORM);
    setErrors({});

    // Leave time to read the confirmation before the window closes
    if (onSuccess) {
      closeTimer.current = setTimeout(onSuccess, 2000);
    }
  };

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-6 max-w-md mx-auto">
      {FIELDS.map(({ field, control }) => (
        <Field
          key={field}
          field={field}
          control={control}
          value={values[field]}
          error={errors[field]}
          onChange={(value) => handleChange(field, value)}
        />
      ))}

      {/* Honeypot: hidden from people and assistive technology, bots fill it */}
      <div className="hidden" aria-hidden="true">
        <label htmlFor={CONTACT_HONEYPOT_FIELD}>Leave this field empty</label>
        <input
          id={CONTACT_HONEYPOT_FIELD}
          name={CONTACT_HONEYPOT_FIELD}
          type="text"
          tabIndex={-1}
          autoComplete="off"
          value={honeypot}
          onChange={(e) => setHoneypot(e.target.value)}
        />
      </div>

      {showEmailFallback && (
        <p role="alert" className="rounded-lg border border-red-500/40 bg-red-500/10 p-3 text-sm">
          {t.rich('fallback', {
            email: () => (
              <a href={`mailto:${contactEmail}`} className={`font-medium ${linkClass}`}>
                {contactEmail}
              </a>
            ),
          })}
        </p>
      )}

      <div>
        <button
          type="submit"
          disabled={isSubmitting}
          className="inline-flex w-full justify-center py-2.5 px-6 border border-transparent shadow-sm text-sm font-medium rounded-full text-background bg-foreground hover:bg-foreground/90 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-card focus:ring-foreground disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer transition-all duration-200"
        >
          {isSubmitting ? (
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

      {toast.show && (
        <Toast
          message={toast.message}
          type={toast.type}
          onClose={() => setToast({ ...toast, show: false })}
        />
      )}
    </form>
  );
}
