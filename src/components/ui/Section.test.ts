import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { draw } from '../../lib/testing/components.ts';
import type { SectionId } from '@/lib/sections';

const { default: Section } = await import('./Section.tsx');

const section = (id: SectionId) => draw(Section, { id, title: 'Jobs', children: 'What it holds' });

describe('Section', () => {
  it('is a section that a link can point to, with its title as the heading before what it holds', () => {
    assert.match(section('experience'), /^<section id="experience" [^>]*><div [^>]*><h2 [^>]*>Jobs<\/h2>What it holds<\/div><\/section>$/);
  });

  it('keeps the same space and width in every section, and only the background changes', () => {
    const classes = (id: SectionId) => [...section(id).matchAll(/class="([^"]*)"/g)].map(([, value]) => value);
    const [plain, ...inside] = classes('experience');
    const [grey, ...insideGrey] = classes('projects');

    assert.equal(plain, 'py-20');
    assert.equal(grey, 'py-20 bg-foreground/5');
    assert.deepEqual(insideGrey, inside);
    assert.deepEqual(inside, [
      'max-w-7xl mx-auto px-4 sm:px-6 lg:px-8',
      'text-3xl md:text-4xl font-bold mb-12 text-center',
    ]);
  });
});
