import 'server-only';
import content from '@/content/profile.json';
import { localize, type Locale } from '@/lib/i18n';
import type { PersonalInfo } from '@/types/information';

// The personal details are content: src/content/profile.json
export function getPersonalInfo(locale: Locale): PersonalInfo {
  return localize(content, locale);
}
