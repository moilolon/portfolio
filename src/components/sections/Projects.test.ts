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

// The value of an attribute in an opening tag, or null when the tag does not have it
const attribute = (tag: string, name: string) => tag.match(new RegExp(` ${name}="([^"]*)"`))?.[1] ?? null;
// What each button with that text tells a screen reader of what it opens
const disclosures = (html: string, text: string) =>
  [...html.matchAll(/(<button[^>]*>)([^<]*)<\/button>/g)]
    .filter(([, , label]) => label === text)
    .map(([, tag]) => ({ expanded: attribute(tag, 'aria-expanded'), controls: attribute(tag, 'aria-controls') }));
// The HTML of the element that starts there, up to its own closing tag
const elementAt = (html: string, start: number, name: string) => {
  let depth = 0;
  for (const { 0: tag, index } of html.slice(start).matchAll(new RegExp(`</?${name}(?=[ >])[^>]*>`, 'g'))) {
    depth += tag.startsWith('</') ? -1 : 1;
    if (depth === 0) {
      return html.slice(start, start + index + tag.length);
    }
  }
  throw new Error(`The <${name}> is not closed`);
};
// The HTML of each element with that id
const withId = (html: string, id: string | null) =>
  [...html.matchAll(/<([a-z][a-z0-9]*)[^>]* id="([^"]*)"[^>]*>/g)]
    .filter(([, , found]) => found === id)
    .map(({ 1: name, index }) => elementAt(html, index, name));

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

  it('tells a screen reader whether the details are open, and where they are only while they are in the page', () => {
    const closed = draw(ProjectCard, card(['Java']));
    assert.deepEqual(disclosures(closed, 'View Details'), [{ expanded: 'false', controls: null }]);

    const open = draw(ProjectCard, card(['Java'], true));
    const [{ expanded, controls }] = disclosures(open, 'View Less');
    assert.equal(expanded, 'true');
    const details = withId(open, controls);
    assert.equal(details.length, 1);
    // All the details, and nothing else: not the button, nor the rest of the card
    assert.deepEqual(highlights(details[0]), ['Highlight of Shop']);
    assert.match(details[0], />Technologies Used:</);
    assert.deepEqual(chips(details[0]), ['Java']);
    assert.doesNotMatch(details[0], /<button/);
    assert.deepEqual(titles(details[0]), []);
  });

  it('does not announce a window: the details open in the card', () => {
    for (const isExpanded of [false, true]) {
      assert.doesNotMatch(draw(ProjectCard, card(['Java'], isExpanded)), /aria-haspopup/);
    }
  });

  it('gives the details the same id each time, so that the server and the browser agree', () => {
    const open = () => draw(ProjectCard, card(['Java'], true));

    assert.equal(open(), open());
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

  it('points the button of each open card at its own details', () => {
    const html = draw(ProjectsGrid, props, [toggle('Shop'), toggle('Game')]);
    const details = disclosures(html, 'View Less').map(({ controls }) => withId(html, controls));

    assert.deepEqual(details.map((found) => found.length), [1, 1]);
    assert.deepEqual(details.map(([found]) => highlights(found)[0]), ['Highlight of Shop', 'Highlight of Game']);
    assert.deepEqual(disclosures(html, 'View Details'), [{ expanded: 'false', controls: null }]);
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

  it('tells a screen reader whether every filter is shown, and which group they are in', () => {
    const all = press('Show all (+2)');
    const drawn: [string, string, string][] = [
      [draw(ProjectsGrid, props), 'Show all (+2)', 'false'],
      [draw(ProjectsGrid, props, [all]), 'Show less', 'true'],
      [draw(ProjectsGrid, props, [all, press('Show less')]), 'Show all (+2)', 'false'],
    ];

    for (const [html, text, state] of drawn) {
      const [{ expanded, controls }, ...others] = disclosures(html, text);
      assert.deepEqual(others, []);
      assert.equal(expanded, state);
      const groups = withId(html, controls);
      assert.equal(groups.length, 1);
      assert.match(groups[0], /^<div[^>]* role="group"/);
    }
  });

  it('gives the group of filters the same id each time, so that the server and the browser agree', () => {
    assert.equal(draw(ProjectsGrid, props), draw(ProjectsGrid, props));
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
