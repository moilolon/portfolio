import type { TechnologyLabel } from './technologies';

export type Experience = {
  company: string;
  // Shown in the CV only
  location: string;
  title: string;
  period: string;
  description: string;
  highlights: string[];
  technologies: TechnologyLabel[];
};
