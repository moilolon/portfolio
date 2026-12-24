import type { TechnologyLabel } from './technologies';

export type ProjectLinks = {
  github?: string;
  live?: string;
};

export type Project = {
  name: string;
  owner: string;
  summary: string;
  highlights: string[];
  technologies: TechnologyLabel[];
  image: string;
  links: ProjectLinks;
};
