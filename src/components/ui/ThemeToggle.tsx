'use client';

import { useTranslations } from 'next-intl';
import { MoonIcon, SunIcon } from '@/components/icons/navigation';
import { saveTheme, THEME_ATTRIBUTE, type Theme } from '@/lib/theme';

export default function ThemeToggle() {
  const t = useTranslations('nav');

  const toggleTheme = () => {
    const root = document.documentElement;
    const next: Theme = root.getAttribute(THEME_ATTRIBUTE) === 'dark' ? 'light' : 'dark';
    root.setAttribute(THEME_ATTRIBUTE, next);
    saveTheme(next);
  };

  // Icons are switched with the `dark:` variant, so the server render never mismatches the client
  return (
    <button
      type="button"
      onClick={toggleTheme}
      className="p-2 rounded-md hover:bg-foreground/10 transition-colors cursor-pointer"
      aria-label={t('toggleTheme')}
      title={t('toggleThemeTitle')}
    >
      <MoonIcon className="h-5 w-5 dark:hidden" />
      <SunIcon className="h-5 w-5 hidden dark:block" />
    </button>
  );
}
