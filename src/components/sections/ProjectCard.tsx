'use client';

import { useTranslations } from 'next-intl';
import Image from 'next/image';
import Link from 'next/link';
import { GithubIcon, LiveIcon } from '@/components/icons/projects';
import type { Project } from '@/types/projects';
import { tint } from '@/lib/colors';

// Number of technologies shown on the card before "+N more"
const PREVIEW_TECHNOLOGIES = 3;

interface ProjectCardProps {
  project: Project;
  isExpanded: boolean;
  onToggle: () => void;
}

export default function ProjectCard({ project, isExpanded, onToggle }: ProjectCardProps) {
  const t = useTranslations('projects');

  return (
    <div className="bg-card dark:border dark:border-border rounded-lg overflow-hidden shadow-sm hover:shadow-md transition-shadow">
      <div className="relative h-48 bg-white">
        <Image
          src={project.image}
          alt={project.name}
          fill
          className="object-cover"
        />
      </div>

      <div className="p-6">
        <div className="flex justify-between items-start mb-2">
          <h3 className="text-xl font-semibold md:line-clamp-2 md:min-h-14" title={project.name}>{project.name}</h3>
          <span className="text-sm text-foreground/60 shrink-0 ml-4 text-right">{project.owner}</span>
        </div>

        <p className="mb-4 md:line-clamp-3 md:min-h-12">{project.summary}</p>

        <div className="grid grid-cols-2 gap-2 mb-4 sm:flex sm:flex-wrap">
          {project.technologies.slice(0, PREVIEW_TECHNOLOGIES).map((tech) => (
            <span
              key={tech.name}
              title={tech.name}
              className="flex items-center justify-center px-3 py-1 rounded-full text-xs leading-tight text-center transition-colors sm:flex-1 sm:basis-0 sm:min-w-fit sm:whitespace-nowrap"
              style={{
                backgroundColor: tint(tech.color),
                color: tech.color,
              }}
            >
              {tech.name}
            </span>
          ))}
          {project.technologies.length > PREVIEW_TECHNOLOGIES && (
            <span className="flex items-center justify-center px-3 py-1 bg-foreground/10 rounded-full text-xs leading-tight text-center sm:flex-1 sm:basis-0 sm:min-w-fit sm:whitespace-nowrap">
              {t('more', { count: project.technologies.length - PREVIEW_TECHNOLOGIES })}
            </span>
          )}
        </div>

        <div className="flex justify-between items-center">
          <button
            onClick={onToggle}
            className="text-sm font-medium hover:underline disabled:cursor-not-allowed cursor-pointer"
          >
            {isExpanded ? t('viewLess') : t('viewDetails')}
          </button>

          <div className="flex gap-3">
            {project.links.github && (
              <Link
                href={project.links.github}
                target="_blank"
                aria-label={t('github', { name: project.name })}
                className="text-foreground/70 hover:text-foreground transition-colors"
              >
                <GithubIcon />
              </Link>
            )}
            {project.links.live && (
              <Link
                href={project.links.live}
                target="_blank"
                aria-label={t('live', { name: project.name })}
                className="text-foreground/70 hover:text-foreground transition-colors"
              >
                <LiveIcon />
              </Link>
            )}
          </div>
        </div>

        {isExpanded && (
          <div className="mt-4 pt-4 border-t border-foreground/10 animate-fadeIn">
            <ul className="mb-4 pl-5 list-disc space-y-1 text-foreground/80 marker:text-foreground/40">
              {project.highlights.map((highlight) => (
                <li key={highlight}>{highlight}</li>
              ))}
            </ul>
            <div className="mb-4">
              <h4 className="font-medium mb-2">{t('technologiesUsed')}</h4>
              <div className="flex flex-wrap gap-2">
                {project.technologies.map((tech) => (
                  <span
                    key={tech.name}
                    className="px-2 py-1 rounded-full text-xs transition-colors"
                    style={{
                      backgroundColor: tint(tech.color),
                      color: tech.color,
                    }}
                  >
                    {tech.name}
                  </span>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
