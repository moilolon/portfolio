import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { draw, press } from '../../lib/testing/components.ts';
import { hasGreyBackground, SECTIONS } from '../../lib/sections.ts';
import type { Technology } from '@/types/technologies';

const { default: ExperienceCards } = await import('./ExperienceCards.tsx');
const { default: ProjectCard } = await import('./ProjectCard.tsx');
const { default: Sections } = await import('./Sections.tsx');
const { default: TechnologyChip } = await import('../ui/TechnologyChip.tsx');

const technologies: Technology[] = [{ name: 'Java', color: '#E76F00' }];
const chip = (variant: 'regular' | 'compact' | 'stretched') =>
  draw(TechnologyChip, { technology: technologies[0], variant });

describe('Sections', () => {
  const html = draw(Sections, {});
  const drawn = [...html.matchAll(/<section id="([^"]*)" class="([^"]*)"/g)];

  it('draws every section once, in the order of the list', () => {
    assert.deepEqual(drawn.map(([, id]) => id), [...SECTIONS]);
  });

  it('gives the grey background to the ones the rule says', () => {
    assert.deepEqual(
      drawn.filter(([, , classes]) => classes.includes('bg-foreground/5')).map(([, id]) => id),
      SECTIONS.filter(hasGreyBackground),
    );
  });

  it('titles each one with its own text, except Information, which has a frame of its own', () => {
    const titles = [...html.matchAll(/<section id="([^"]*)" class="py-20[^"]*"><div [^>]*><h2 [^>]*>(.*?)<\/h2>/g)];

    // By id: the order is the one of the list, whatever it is
    assert.deepEqual(Object.fromEntries(titles.map(([, id, title]) => [id, title])), {
      technologies: 'Technologies',
      experience: 'Experience',
      projects: 'Projects',
      training: 'Training &amp; Education',
      about: 'About Me',
    });
  });
});

describe('the chips of the sections', () => {
  it('are the regular ones in an open job', () => {
    const job = { title: 'Engineer', company: 'Acme', location: '', period: '2020', description: '', highlights: [], technologies };
    const html = draw(ExperienceCards, { experiences: [job] }, [press('EngineerAcme2020')]);

    assert.ok(html.includes(chip('regular')));
  });

  it('are stretched in a closed project, and the open one adds the compact ones', () => {
    const project = { name: 'Shop', owner: '', summary: '', highlights: [], technologies, image: '/projects/guess.png', links: {} };
    const card = (isExpanded: boolean) => draw(ProjectCard, { project, isExpanded, onToggle: () => {} });

    assert.ok(card(false).includes(chip('stretched')));
    assert.ok(!card(false).includes(chip('compact')));
    assert.ok(card(true).includes(chip('stretched')) && card(true).includes(chip('compact')));
  });
});
