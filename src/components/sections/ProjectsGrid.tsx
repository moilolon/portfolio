'use client';

import { useState } from 'react';
import { useTranslations } from 'next-intl';
import ProjectCard from './ProjectCard';
import type { Project } from '@/types/projects';
import { tint } from '@/lib/colors';
import { projectsWith, visibleFilters, type TechnologyFilter } from '@/lib/project-filters';

const filterChipClass = 'px-3 py-1 rounded-full text-sm transition-colors cursor-pointer border';

interface ProjectsGridProps {
  projects: Project[];
  // Every filter there is, in order
  technologyFilters: TechnologyFilter[];
}

export default function ProjectsGrid({ projects, technologyFilters }: ProjectsGridProps) {
  const t = useTranslations('projects');
  // Kept here and not in each card: a card that a filter hides comes back as it was left
  const [expandedProjects, setExpandedProjects] = useState<string[]>([]);
  const [selectedTechnology, setSelectedTechnology] = useState<string | null>(null);
  const [showAllFilters, setShowAllFilters] = useState(false);

  const shownFilters = visibleFilters(technologyFilters, selectedTechnology, showAllFilters);
  const hiddenFiltersCount = technologyFilters.length - shownFilters.length;

  const toggleTechnology = (name: string) => {
    setSelectedTechnology((current) => (current === name ? null : name));
  };

  const toggleProject = (name: string) => {
    setExpandedProjects((current) =>
      current.includes(name)
        ? current.filter((expanded) => expanded !== name)
        : [...current, name]);
  };

  return (
    <section id="projects" className="py-20 bg-foreground/5">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <h2 className="text-3xl md:text-4xl font-bold mb-12 text-center">{t('title')}</h2>

        {/* Technology filter */}
        <div className="flex flex-wrap justify-center gap-2 mb-10" role="group" aria-label={t('filterLabel')}>
          <button
            type="button"
            onClick={() => setSelectedTechnology(null)}
            aria-pressed={selectedTechnology === null}
            className={`${filterChipClass} ${
              selectedTechnology === null
                ? 'bg-foreground text-background border-foreground'
                : 'bg-background border-foreground/15 hover:bg-foreground/10'
            }`}
          >
            {t('all', { count: projects.length })}
          </button>
          {shownFilters.map((tech) => {
            const isSelected = selectedTechnology === tech.name;
            return (
              <button
                key={tech.name}
                type="button"
                onClick={() => toggleTechnology(tech.name)}
                aria-pressed={isSelected}
                className={filterChipClass}
                style={{
                  backgroundColor: tint(tech.color, isSelected ? 30 : 12),
                  borderColor: isSelected ? tech.color : 'transparent',
                  color: tech.color,
                  fontWeight: isSelected ? 600 : undefined,
                }}
              >
                {tech.name} ({tech.count})
              </button>
            );
          })}
          {(hiddenFiltersCount > 0 || showAllFilters) && (
            <button
              type="button"
              onClick={() => setShowAllFilters((current) => !current)}
              className={`${filterChipClass} bg-background border-dashed border-foreground/30 hover:bg-foreground/10`}
            >
              {showAllFilters ? t('showLess') : t('showAll', { count: hiddenFiltersCount })}
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-start">
          {projectsWith(projects, selectedTechnology).map((project) => (
            <ProjectCard
              key={project.name}
              project={project}
              isExpanded={expandedProjects.includes(project.name)}
              onToggle={() => toggleProject(project.name)}
            />
          ))}
        </div>
      </div>
    </section>
  );
}
