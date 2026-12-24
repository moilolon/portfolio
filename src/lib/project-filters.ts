import type { Project } from '@/types/projects';
import type { Technology, TechnologyCategory } from '@/types/technologies';

// The technology filters of the projects: which ones are offered, in which order, and which
// projects each one leaves.

// `quick`: shown from the start; the others wait behind "Show all"
export type TechnologyFilter = Pick<Technology, 'name' | 'color'> & { count: number; quick: boolean };

// The most quick filters there can be
export const QUICK_FILTERS = 6;

// The names of the technologies in daily use, which the quick filters are taken from
export function namesInDailyUse(categories: Pick<TechnologyCategory, 'items'>[]): string[] {
  return categories.flatMap(({ items }) => items).filter(({ usage }) => usage === 'daily').map(({ name }) => name);
}

// Every technology of the projects, the ones in most projects first. A tie goes to the one that
// appears first, which is the one of the most recent project only because the projects come newest
// first: reordering src/content/projects.json reorders the filters.
// The quick filters, taken from the technologies in daily use, go before the rest, so they keep
// their place when all of them are shown.
export function rankTechnologies(projects: Project[], dailyTechnologies: string[]): TechnologyFilter[] {
  // A Map keeps the order of first appearance, and sorting keeps it between equal counts
  const filters = new Map<string, TechnologyFilter>();
  for (const { name, color } of projects.flatMap((project) => project.technologies)) {
    const count = (filters.get(name)?.count ?? 0) + 1;
    filters.set(name, { name, color, count, quick: false });
  }
  const sorted = [...filters.values()].sort((a, b) => b.count - a.count);
  const quick = sorted.filter(({ name }) => dailyTechnologies.includes(name)).slice(0, QUICK_FILTERS);
  const rest = sorted.filter((filter) => !quick.includes(filter));
  return [...quick.map((filter) => ({ ...filter, quick: true })), ...rest];
}

// The filters on screen: the quick ones and the selected one, or all of them
export function visibleFilters(
  filters: TechnologyFilter[],
  selectedTechnology: string | null,
  showAll: boolean,
): TechnologyFilter[] {
  return filters.filter(({ name, quick }) => showAll || quick || name === selectedTechnology);
}

// The projects that use a technology, or every project when none is selected
export function projectsWith(projects: Project[], technology: string | null): Project[] {
  return technology === null
    ? projects
    : projects.filter(({ technologies }) => technologies.some(({ name }) => name === technology));
}
