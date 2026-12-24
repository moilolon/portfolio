'use client';

import type { ComponentType } from 'react';
import { useTranslations } from 'next-intl';
import { CONTACT_LIMITS, type ContactErrorCode, type ContactField } from '@/lib/contact';

interface InputControl {
  type: string;
  autoComplete: string;
  Icon: ComponentType<{ className?: string }>;
}

// Several lines of text, with a count of the characters
interface TextareaControl {
  rows: number;
}

export interface FieldDefinition {
  field: ContactField;
  control: InputControl | TextareaControl;
}

interface FieldProps extends FieldDefinition {
  value: string;
  error?: ContactErrorCode;
  onChange: (value: string) => void;
  // Any key pressed in the control, also those that change nothing
  onKey: (key: string) => void;
}

const controlClass = 'block w-full rounded-lg border bg-foreground/5 shadow-sm focus:outline-none focus:ring-2 transition-colors';
const controlStateClass = (hasError: boolean) => hasError
  ? 'border-red-500 focus:border-red-500 focus:ring-red-500/20'
  : 'border-foreground/10 focus:border-blue-500 focus:ring-blue-500/20';

// A field of the contact form: its label, its control and what is wrong with it
export default function Field({ field, control, value, error, onChange, onKey }: FieldProps) {
  const t = useTranslations('contact');
  const hasError = Boolean(error);
  const errorId = `${field}-error`;
  const maxLength = CONTACT_LIMITS[field];
  const className = `${controlClass} ${controlStateClass(hasError)}`;

  // What both kinds of control share
  const shared = {
    'value': value,
    'onChange': (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => onChange(e.target.value),
    'onKeyDown': (e: React.KeyboardEvent) => onKey(e.key),
    'required': true,
    'maxLength': maxLength,
    'aria-invalid': hasError,
    'aria-describedby': hasError ? errorId : undefined,
  };

  const label = (
    <label htmlFor={field} className="block text-sm font-medium text-foreground">
      {t(`fields.${field}`)}
    </label>
  );

  return (
    <div>
      {'rows' in control ? (
        <div className="flex items-baseline justify-between">
          {label}
          <span className="text-xs text-foreground/60" aria-hidden="true">
            {value.length} / {maxLength}
          </span>
        </div>
      ) : label}
      <div className="mt-1 relative rounded-md shadow-sm">
        {'rows' in control ? (
          <textarea id={field} name={field} rows={control.rows} {...shared} className={`p-3 resize-none ${className}`} />
        ) : (
          <>
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <control.Icon className="h-5 w-5 text-foreground/40" />
            </div>
            <input
              id={field}
              name={field}
              type={control.type}
              autoComplete={control.autoComplete}
              {...shared}
              className={`pl-10 h-10 ${className}`}
            />
          </>
        )}
      </div>
      {error && (
        <p id={errorId} className="mt-1 text-sm text-red-600 dark:text-red-400">
          {t(`errors.${error}`, { field: t(`fields.${field}`), max: maxLength })}
        </p>
      )}
    </div>
  );
}
