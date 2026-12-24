'use client';

import { useEffect, useRef, useState } from 'react';
import { useTranslations } from 'next-intl';
import Toast from '@/components/ui/Toast';
import Field, { type FieldDefinition } from '@/components/forms/Field';
import FormFooter from '@/components/forms/FormFooter';
import { CONTACT_HONEYPOT_FIELD, validateContact } from '@/lib/contact';
import {
  changeField,
  hideNotice,
  INITIAL_STATE,
  receiveOutcome,
  refuse,
  startSending,
} from '@/lib/contact-form-state';
import { prepareContactRequest, sendContactMessage } from '@/lib/contact-request';
import { runAfter } from '@/lib/run-after';
import { EmailIcon, MessageIcon, UserIcon } from '@/components/icons/forms';

interface ContactFormProps {
  // The address offered when a message cannot be sent
  contactEmail: string;
  onSuccess?: () => void;
}

// The fields, in order
const FIELDS: FieldDefinition[] = [
  { field: 'name', control: { type: 'text', autoComplete: 'name', Icon: UserIcon } },
  { field: 'email', control: { type: 'email', autoComplete: 'email', Icon: EmailIcon } },
  { field: 'subject', control: { type: 'text', autoComplete: 'off', Icon: MessageIcon } },
  { field: 'message', control: { rows: 4 } },
];

export default function ContactForm({ contactEmail, onSuccess }: ContactFormProps) {
  const t = useTranslations('contact');
  const [state, setState] = useState(INITIAL_STATE);
  const { values, errors, isSending, offerEmail, notice, focusOn } = state;
  const [honeypot, setHoneypot] = useState('');
  const formRef = useRef<HTMLFormElement>(null);
  // Aborted when the form goes away with its window
  const lifeRef = useRef<AbortController | null>(null);

  // As soon as the form opens, before it is sent
  useEffect(() => prepareContactRequest(), []);

  useEffect(() => {
    const life = new AbortController();
    lifeRef.current = life;
    return () => life.abort();
  }, []);

  // Once what failed is drawn, so that it is read with the element that takes the focus
  useEffect(() => {
    if (focusOn?.target === 'send') {
      // The button lost the focus while it was disabled. Whoever went on to another place stays there.
      if (document.activeElement === document.body) {
        formRef.current?.querySelector<HTMLElement>('[type="submit"]')?.focus();
      }
    } else if (focusOn) {
      formRef.current?.querySelector<HTMLElement>(`[name="${focusOn.target}"]`)?.focus();
    }
  }, [focusOn]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const validation = validateContact(values);
    if (!validation.valid) {
      setState((current) => refuse(current, validation.errors));
      return;
    }

    setState(startSending);
    const outcome = await sendContactMessage(validation.data, honeypot);
    setState((current) => receiveOutcome(current, outcome));

    // Leave time to read the confirmation before the window closes
    if (outcome.sent && onSuccess) {
      runAfter(2000, onSuccess, lifeRef.current?.signal);
    }
  };

  return (
    <form ref={formRef} onSubmit={handleSubmit} noValidate className="space-y-6 max-w-md mx-auto">
      {FIELDS.map(({ field, control }) => (
        <Field
          key={field}
          field={field}
          control={control}
          value={values[field]}
          error={errors[field]}
          onChange={(value) => setState((current) => changeField(current, field, value))}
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

      <FormFooter isSending={isSending} offeredEmail={offerEmail ? contactEmail : undefined} />

      {notice.isVisible && (
        <Toast
          key={notice.id}
          message={t(notice.message)}
          type={notice.type}
          onClose={() => setState(hideNotice)}
        />
      )}
    </form>
  );
}
