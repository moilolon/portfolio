import type { ReactElement } from 'react';

export type TechnologyUsage = 'daily' | 'experienced';

export type Technology = {
  name: string;
  icon?: ReactElement;
  usage?: TechnologyUsage;
  color: string;
};

// What a chip shows of a technology: all that jobs, projects and filters carry of it
export type TechnologyLabel = Pick<Technology, 'name' | 'color'>;

export type TechnologyCategory = {
  category: string;
  items: Technology[];
};
