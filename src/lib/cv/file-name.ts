import type { Locale } from '@/lib/i18n';

// The name of the CV of a language, and its address. The route that writes the file and the
// Resume button both read them here.
export const cvFileName = (locale: Locale) => `curriculum_${locale}.pdf`;

export const cvPath = (locale: Locale) => `/cv/${cvFileName(locale)}`;
