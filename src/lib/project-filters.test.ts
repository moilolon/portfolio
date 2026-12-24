import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';
import type { Project } from '@/types/projects';
import { namesInDailyUse, projectsWith, QUICK_FILTERS, rankTechnologies, visibleFilters } from './project-filters.ts';

// A project with only what the filters read, each technology with a color of its own
const project = (name: string, technologies: string[]): Project => ({
  name,
  owner: '',
  summary: '',
  highlights: [],
  technologies: technologies.map((technology) => ({ name: technology, color: `color of ${technology}` })),
  image: '',
  links: {},
});

const names = (items: { name: string }[]) => items.map(({ name }) => name);

describe('namesInDailyUse', () => {
  it('takes them from every category, without the ones that say something else or nothing', () => {
    const technology = (name: string, usage?: 'daily' | 'experienced') => ({ name, color: '', usage });
    const categories = [
      { items: [technology('Java', 'experienced'), technology('SQL', 'daily')] },
      { items: [technology('JPA'), technology('Git', 'daily')] },
    ];

    assert.deepEqual(namesInDailyUse(categories), ['SQL', 'Git']);
    assert.deepEqual(namesInDailyUse([]), []);
  });
});

describe('rankTechnologies', () => {
  it('offers nothing without projects, not even a technology in daily use', () => {
    assert.deepEqual(rankTechnologies([], ['Java']), []);
  });

  it('gives each technology once, with its color and the number of projects that use it', () => {
    const filters = rankTechnologies([project('New', ['Java', 'SQL']), project('Old', ['Java'])], ['SQL']);

    assert.deepEqual(filters, [
      { name: 'SQL', color: 'color of SQL', count: 1, quick: true },
      { name: 'Java', color: 'color of Java', count: 2, quick: false },
    ]);
  });

  it('puts the ones in most projects first, wherever they appear', () => {
    const projects = [
      project('New', ['Once', 'Twice']),
      project('Mid', ['Twice', 'Thrice']),
      project('Old', ['Thrice']),
      project('Older', ['Thrice']),
    ];

    assert.deepEqual(names(rankTechnologies(projects, [])), ['Thrice', 'Twice', 'Once']);
  });

  it('breaks a tie by first appearance, which follows the order of the projects', () => {
    const recent = project('New', ['Zig', 'Java']);
    const old = project('Old', ['Ada', 'COBOL']);

    assert.deepEqual(names(rankTechnologies([recent, old], [])), ['Zig', 'Java', 'Ada', 'COBOL']);
    assert.deepEqual(names(rankTechnologies([old, recent], [])), ['Ada', 'COBOL', 'Zig', 'Java']);
  });

  it('puts the ones in daily use before the rest, each group by its own ranking', () => {
    const projects = [project('New', ['A', 'B', 'C', 'D']), project('Old', ['C', 'D'])];
    const filters = rankTechnologies(projects, ['B', 'D']);

    assert.deepEqual(names(filters), ['D', 'B', 'C', 'A']);
    assert.deepEqual(filters.map(({ quick }) => quick), [true, true, false, false]);
  });

  it('keeps six quick filters at most, and the daily ones left out take their place in the rest', () => {
    const daily = ['D1', 'D2', 'D3', 'D4', 'D5', 'D6', 'D7'];
    const filters = rankTechnologies([project('New', ['Other', ...daily]), project('Old', ['Other'])], daily);

    assert.deepEqual(names(filters.filter(({ quick }) => quick)), ['D1', 'D2', 'D3', 'D4', 'D5', 'D6']);
    assert.deepEqual(names(filters.filter(({ quick }) => !quick)), ['Other', 'D7']);
  });

  it('does not offer a technology in daily use that no project has', () => {
    assert.deepEqual(names(rankTechnologies([project('Only', ['Java'])], ['Rust', 'Java'])), ['Java']);
  });
});

describe('visibleFilters', () => {
  const filters = rankTechnologies([project('Only', ['Quick', 'Second', 'Third'])], ['Quick']);

  it('shows only the quick ones at first', () => {
    assert.deepEqual(names(visibleFilters(filters, null, false)), ['Quick']);
  });

  it('keeps the selected one on screen when the rest are hidden', () => {
    assert.deepEqual(names(visibleFilters(filters, 'Third', false)), ['Quick', 'Third']);
  });

  it('shows all of them, in the same order, when asked', () => {
    assert.deepEqual(visibleFilters(filters, null, true), filters);
  });
});

describe('projectsWith', () => {
  const projects = [project('New', ['Java', 'SQL']), project('Mid', ['JavaScript']), project('Old', ['Java'])];

  it('leaves every project when no technology is selected', () => {
    assert.deepEqual(projectsWith(projects, null), projects);
    assert.deepEqual(projectsWith([], null), []);
  });

  it('leaves the projects that use the technology, by its whole name and in their order', () => {
    assert.deepEqual(names(projectsWith(projects, 'Java')), ['New', 'Old']);
    assert.deepEqual(names(projectsWith(projects, 'SQL')), ['New']);
  });

  it('leaves none for a technology no project has', () => {
    assert.deepEqual(projectsWith(projects, 'Rust'), []);
  });
});

// What has to hold whatever the content says, so that adding a project does not break a test
describe('the filters of the real projects', () => {
  const read = (file: string) => JSON.parse(readFileSync(new URL(`../content/${file}`, import.meta.url), 'utf8'));
  const content: { name: { en: string }; technologies: string[] }[] = read('projects.json');

  const projects = content.map(({ name, technologies }) => project(name.en, technologies));
  const daily = namesInDailyUse(read('technologies.json'));
  const filters = rankTechnologies(projects, daily);
  const quick = filters.filter((filter) => filter.quick);

  it('are every technology of the projects, each once', () => {
    const used = new Set(content.flatMap(({ technologies }) => technologies));

    assert.ok(used.size > 0);
    assert.deepEqual(names(filters).sort(), [...used].sort());
  });

  it('say how many projects each one leaves', () => {
    for (const { name, count } of filters) {
      assert.equal(projectsWith(projects, name).length, count, name);
    }
  });

  it('start with the quick ones, all in daily use and no more than fit', () => {
    assert.ok(quick.length > 0 && quick.length <= QUICK_FILTERS);
    assert.deepEqual(filters.slice(0, quick.length), quick);
    assert.deepEqual(names(quick).filter((name) => !daily.includes(name)), []);
  });

  it('go from more projects to fewer, and by first appearance on a tie, in each group', () => {
    const appearance = content.flatMap(({ technologies }) => technologies);
    for (const group of [quick, filters.slice(quick.length)]) {
      group.slice(1).forEach((filter, index) => {
        const previous = group[index];
        assert.ok(
          previous.count > filter.count
          || (previous.count === filter.count && appearance.indexOf(previous.name) < appearance.indexOf(filter.name)),
          `${previous.name} before ${filter.name}`,
        );
      });
    }
  });
});
