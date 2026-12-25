'use client';

import type { RefObject } from 'react';
import { useTranslations } from 'next-intl';
import Modal from '@/components/ui/Modal';
import ContactForm from '@/components/forms/ContactForm';
import { EmailIcon } from '@/components/icons/forms';

interface ContactModalProps {
  isOpen: boolean;
  onClose: () => void;
  openers: RefObject<HTMLElement | null>[];
  contactEmail: string;
}

export default function ContactModal({ isOpen, onClose, openers, contactEmail }: ContactModalProps) {
  const t = useTranslations('contact');

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      openers={openers}
      title={t('title')}
      closeLabel={t('close')}
    >
      <div className="space-y-6">
        <div className="flex items-start space-x-3">
          <EmailIcon className="h-6 w-6 text-blue-500 mt-0.5" />
          <p className="text-foreground/80">
            {t('intro')}
          </p>
        </div>
        <ContactForm contactEmail={contactEmail} onSuccess={onClose} />
      </div>
    </Modal>
  );
}
