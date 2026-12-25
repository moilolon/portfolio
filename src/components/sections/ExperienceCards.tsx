'use client';

import { useState } from 'react';
import { useTranslations } from 'next-intl';
import { ChevronIcon } from '@/components/icons/experience';
import Section from '@/components/ui/Section';
import TechnologyChip from '@/components/ui/TechnologyChip';
import type { Experience } from '@/types/experience';

interface ExperienceCardsProps {
  experiences: Experience[];
}

export default function ExperienceCards({ experiences }: ExperienceCardsProps) {
  const t = useTranslations('experience');
  const [expandedIndex, setExpandedIndex] = useState<number | null>(null);

  const toggleExpand = (index: number) => {
    setExpandedIndex(expandedIndex === index ? null : index);
  };

  return (
    <Section id="experience" title={t('title')}>
      <div className="space-y-8">
        {experiences.map((exp: Experience, index) => (
          <div
            key={index}
            className={`bg-card dark:border dark:border-border rounded-lg p-6 shadow-sm transition-all duration-300 ${
              expandedIndex === index ? 'ring-2 ring-foreground/20' : 'hover:shadow-md'
            }`}
          >
            {/* A heading that is a button: reachable with the keyboard and announced as expandable */}
            <h3>
              <button
                type="button"
                onClick={() => toggleExpand(index)}
                aria-expanded={expandedIndex === index}
                // Closed, the job is not in the page: there is nothing to point at
                aria-controls={expandedIndex === index ? `experience-${index}` : undefined}
                className="flex w-full flex-col sm:flex-row sm:items-center justify-between text-left cursor-pointer rounded-md focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-blue-500"
              >
                <span>
                  <span className="block text-xl font-semibold">{exp.title}</span>
                  <span className="block text-lg text-foreground/80">{exp.company}</span>
                </span>
                <span className="flex items-center mt-2 sm:mt-0">
                  <span className="text-sm text-foreground/60">{exp.period}</span>
                  <span className={`ml-2 transition-transform ${expandedIndex === index ? 'rotate-180' : ''}`}>
                    <ChevronIcon />
                  </span>
                </span>
              </button>
            </h3>

            {expandedIndex === index && (
              <div id={`experience-${index}`} className="mt-4 pt-4 border-t border-foreground/10 animate-fadeIn">
                <p className="mb-3">{exp.description}</p>
                <ul className="mb-4 pl-5 list-disc space-y-1 text-foreground/80 marker:text-foreground/40">
                  {exp.highlights.map((highlight) => (
                    <li key={highlight}>{highlight}</li>
                  ))}
                </ul>
                <div className="flex flex-wrap gap-2">
                  {exp.technologies.map((tech) => (
                    <TechnologyChip key={tech.name} technology={tech} variant="regular" />
                  ))}
                </div>
              </div>
            )}
          </div>
        ))}
      </div>
    </Section>
  );
}
