import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';
import { call, draw, press } from '../../lib/testing/components.ts';
import { namesInDailyUse, rankTechnologies } from '../../lib/project-filters.ts';
import type { Project } from '@/types/projects';

const { default: ProjectCard } = await import('./ProjectCard.tsx');
const { default: Projects } = await import('./Projects.tsx');
const { default: ProjectsGrid } = await import('./ProjectsGrid.tsx');

const project = (name: string, technologies: string[]): Project => ({
  name,
  owner: 'Owner',
  summary: 'Summary',
  highlights: [`Highlight of ${name}`],
  technologies: technologies.map((technology) => ({ name: technology, color: '#000000' })),
  image: '/projects/guess.png',
  links: {},
});

// What a visitor reads in the elements that match
const texts = (html: string, element: RegExp) => [...html.matchAll(element)].map(([, text]) => text);
const titles = (html: string) => texts(html, /<h3[^>]*>(.*?)<\/h3>/g);
const highlights = (html: string) => texts(html, /<li>(.*?)<\/li>/g);
const chips = (html: string) => texts(html, /<span[^>]*rounded-full[^>]*>(.*?)<\/span>/g);
const filters = (html: string) => texts(html, /<button[^>]* aria-pressed[^>]*>(.*?)<\/button>/g);

describe('ProjectCard', () => {
  const card = (technologies: string[], isExpanded = false, onToggle = () => {}) =>
    ({ project: project('Shop', technologies), isExpanded, onToggle });

  it('shows the details only when it is open, and its button says what it will do', () => {
    const closed = draw(ProjectCard, card(['Java']));
    assert.deepEqual(highlights(closed), []);
    assert.match(closed, />View Details</);
    assert.doesNotMatch(closed, />View Less</);

    const open = draw(ProjectCard, card(['Java'], true));
    assert.deepEqual(highlights(open), ['Highlight of Shop']);
    assert.match(open, />View Less</);
    assert.doesNotMatch(open, />View Details</);
  });

  it('asks to be opened or closed when its button is pressed', () => {
    let asked = 0;
    const onToggle = () => {
      asked += 1;
    };

    draw(ProjectCard, card(['Java'], false, onToggle), [press('View Details')]);
    assert.equal(asked, 1);
    draw(ProjectCard, card(['Java'], true, onToggle), [press('View Less')]);
    assert.equal(asked, 2);
  });

  it('names three technologies when it is closed, and counts the rest', () => {
    assert.deepEqual(chips(draw(ProjectCard, card(['A', 'B', 'C']))), ['A', 'B', 'C']);
    assert.deepEqual(chips(draw(ProjectCard, card(['A', 'B', 'C', 'D', 'E']))), ['A', 'B', 'C', '+2 more']);
  });
});

describe('ProjectsGrid', () => {
  const projects = [project('Shop', ['Java', 'SQL']), project('Blog', ['Java']), project('Game', ['Rust'])];
  const props = { projects, technologyFilters: rankTechnologies(projects, ['Java']) };
  const toggle = (name: string) => call('onToggle', (element) =>
    element.type === ProjectCard && (element.props.project as Project).name === name);

  it('starts with every project closed and only the quick filters', () => {
    const html = draw(ProjectsGrid, props);

    assert.deepEqual(titles(html), ['Shop', 'Blog', 'Game']);
    assert.deepEqual(highlights(html), []);
    assert.deepEqual(filters(html), ['All (3)', 'Java (2)']);
  });

  it('opens and closes each card without touching the others', () => {
    const steps = [toggle('Blog'), toggle('Shop'), toggle('Blog')];

    assert.deepEqual(highlights(draw(ProjectsGrid, props, steps.slice(0, 1))), ['Highlight of Blog']);
    assert.deepEqual(
      highlights(draw(ProjectsGrid, props, steps.slice(0, 2))),
      ['Highlight of Shop', 'Highlight of Blog'],
    );
    assert.deepEqual(highlights(draw(ProjectsGrid, props, steps)), ['Highlight of Shop']);
  });

  it('leaves the projects of the pressed filter, and all of them when it is let go', () => {
    const java = press('Java (2)');

    assert.deepEqual(titles(draw(ProjectsGrid, props, [java])), ['Shop', 'Blog']);
    assert.deepEqual(titles(draw(ProjectsGrid, props, [java, java])), ['Shop', 'Blog', 'Game']);
    assert.deepEqual(titles(draw(ProjectsGrid, props, [java, press('All (3)')])), ['Shop', 'Blog', 'Game']);
  });

  it('keeps open a card that a filter hid', () => {
    const hidden = [toggle('Game'), press('Java (2)')];

    assert.deepEqual(highlights(draw(ProjectsGrid, props, hidden)), []);
    assert.deepEqual(highlights(draw(ProjectsGrid, props, [...hidden, press('All (3)')])), ['Highlight of Game']);
  });

  it('shows every filter when asked, and then only the quick ones and the selected one', () => {
    const all = press('Show all (+2)');
    const less = press('Show less');

    assert.deepEqual(filters(draw(ProjectsGrid, props, [all])), ['All (3)', 'Java (2)', 'SQL (1)', 'Rust (1)']);
    assert.deepEqual(filters(draw(ProjectsGrid, props, [all, less])), ['All (3)', 'Java (2)']);
    assert.deepEqual(
      filters(draw(ProjectsGrid, props, [all, press('Rust (1)'), less])),
      ['All (3)', 'Java (2)', 'Rust (1)'],
    );
  });
});

describe('Projects', () => {
  it('offers at first only technologies in daily use, taken from the real content', () => {
    const technologies = JSON.parse(readFileSync(new URL('../../content/technologies.json', import.meta.url), 'utf8'));
    const daily = namesInDailyUse(technologies);

    const [, ...quick] = filters(draw(Projects, {})).map((text) => text.replace(/ \(\d+\)$/, ''));

    assert.ok(quick.length > 0);
    assert.deepEqual(quick.filter((name) => !daily.includes(name)), []);
  });
});
