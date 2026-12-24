import 'server-only';
import content from '@/content/profile.json';
import { cvPath } from '@/lib/cv/file-name';
import { localize, type Locale } from '@/lib/i18n';
import type { PersonalInfo } from '@/types/information';

// The personal details are content: src/content/profile.json
export function getPersonalInfo(locale: Locale): PersonalInfo {
  const profile = localize(content, locale);
  return { ...profile, location: `${profile.city}, ${profile.country}`, cv: cvPath(locale) };
}
