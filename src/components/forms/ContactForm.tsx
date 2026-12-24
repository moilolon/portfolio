'use client';

import { useEffect, useEffectEvent, useRef, useState } from 'react';
import { useTranslations } from 'next-intl';
import Toast from '@/components/ui/Toast';
import Field, { type FieldDefinition } from '@/components/forms/Field';
import FormFooter from '@/components/forms/FormFooter';
import { CONTACT_HONEYPOT_FIELD, validateContact } from '@/lib/contact';
import { closeAfter } from '@/lib/contact-form-close';
import { focusFailure } from '@/lib/contact-form-focus';
import {
  asksToCheckFields,
  changeField,
  hideNotice,
  INITIAL_STATE,
  pressKey,
  receiveOutcome,
  refuse,
  startSending,
} from '@/lib/contact-form-state';
import { prepareContactRequest, sendContactMessage } from '@/lib/contact-request';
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
  const { values, errors, isSending, offerEmail, notice, focusOn, closesIn } = state;
  const [honeypot, setHoneypot] = useState('');
  const formRef = useRef<HTMLFormElement>(null);
  // What had the focus when the message was sent
  const sentFromRef = useRef<Element | null>(null);

  // As soon as the form opens, before it is sent
  useEffect(() => prepareContactRequest(), []);

  // Once what failed is drawn, so that it is read with the element that takes the focus
  useEffect(() => focusFailure(formRef.current, focusOn, sentFromRef.current), [focusOn]);

  const close = useEffectEvent(() => onSuccess?.());
  useEffect(() => closeAfter(closesIn, close), [closesIn]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    sentFromRef.current = document.activeElement;

    const validation = validateContact(values);
    if (!validation.valid) {
      setState((current) => refuse(current, validation.errors));
      return;
    }

    setState(startSending);
    const outcome = await sendContactMessage(validation.data, honeypot);
    setState((current) => receiveOutcome(current, outcome));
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
          onKey={(key) => setState((current) => pressKey(current, key))}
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

      <FormFooter
        isSending={isSending}
        undelivered={offerEmail ? { reason: notice.message, email: contactEmail } : undefined}
        asksToCheckFields={asksToCheckFields(state)}
      />

      {notice.isVisible && (
        <Toast
          key={notice.id}
          message={t(notice.message)}
          type={notice.type}
          onClose={() => setState((current) => hideNotice(current, notice.id))}
        />
      )}
    </form>
  );
}
