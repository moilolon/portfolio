import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { createElement } from 'react';
import { attribute, buttonsOf, draw, press } from '../../lib/testing/components.ts';
import type { TechnologyCategory } from '@/types/technologies';

const { default: TechnologiesTabs } = await import('./TechnologiesTabs.tsx');

const category = (name: string): TechnologyCategory => ({
  category: name,
  items: [{ name: `Technology of ${name}`, icon: createElement('svg'), usage: 'daily', color: '#000000' }],
});

describe('TechnologiesTabs', () => {
  const props = { technologies: ['Frontend', 'Backend', 'Cloud'].map(category) };
  const pressed = (html: string) => buttonsOf(html).map(({ tag, text }) => [text, attribute(tag, 'aria-pressed')]);
  const shown = (html: string) => [...html.matchAll(/<h4[^>]*>(.*?)<\/h4>/g)].map(([, name]) => name);

  it('tells a screen reader which category is chosen, the one whose technologies are shown', () => {
    const start = draw(TechnologiesTabs, props);
    assert.deepEqual(pressed(start), [['Frontend', 'true'], ['Backend', 'false'], ['Cloud', 'false']]);
    assert.deepEqual(shown(start), ['Technology of Frontend']);

    const cloud = draw(TechnologiesTabs, props, [press('Cloud')]);
    assert.deepEqual(pressed(cloud), [['Frontend', 'false'], ['Backend', 'false'], ['Cloud', 'true']]);
    assert.deepEqual(shown(cloud), ['Technology of Cloud']);
  });
});
