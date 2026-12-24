import { useLocale, useTranslations } from 'next-intl';
import Section from '@/components/ui/Section';
import { getAbout } from '@/lib/constants/about';

export default function AboutMe() {
  const t = useTranslations('about');
  const about = getAbout(useLocale());

  return (
    <Section id="about" title={t('title')}>
      <div>
        <div className="bg-card dark:border dark:border-border rounded-lg p-8 shadow-sm">
          {about.intro.map((paragraph) => (
            <p key={paragraph} className="mb-4 text-lg">
              {paragraph}
            </p>
          ))}

          {about.sections.map((section, index) => (
            <div key={section.title}>
              <h3 className="text-xl font-semibold mt-8 mb-4">{section.title}</h3>

              {section.paragraphs.map((paragraph, position) => (
                <p
                  key={paragraph}
                  // The very last paragraph of the card has no bottom margin
                  className={`text-lg ${index === about.sections.length - 1 && position === section.paragraphs.length - 1 ? '' : 'mb-4'}`}
                >
                  {paragraph}
                </p>
              ))}
            </div>
          ))}
        </div>
      </div>
    </Section>
  );
}
