import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { draw } from '../../lib/testing/components.ts';

const { default: TechnologyChip } = await import('./TechnologyChip.tsx');

type Variant = 'regular' | 'compact' | 'stretched';

const chip = (variant: Variant) =>
  draw(TechnologyChip, { technology: { name: 'Java', color: 'var(--foreground)' }, variant });

const classes = (variant: Variant) => chip(variant).match(/class="([^"]*)"/)?.[1];

describe('TechnologyChip', () => {
  it('writes the name in the color of the technology, over a translucent version of it', () => {
    for (const variant of ['regular', 'compact', 'stretched'] as const) {
      assert.match(chip(variant), /^<span [^>]*>Java<\/span>$/);
      assert.match(
        chip(variant),
        / style="background-color:color-mix\(in srgb, var\(--foreground\) 12%, transparent\);color:var\(--foreground\)"/,
      );
    }
  });

  // Written whole: a chip that changes its look has to change here too
  it('has the size and the shape of its variant', () => {
    assert.equal(classes('regular'), 'px-3 py-1 rounded-full text-sm transition-colors');
    assert.equal(classes('compact'), 'px-2 py-1 rounded-full text-xs transition-colors');
    assert.equal(
      classes('stretched'),
      'flex items-center justify-center px-3 py-1 rounded-full text-xs leading-tight text-center transition-colors '
      + 'sm:flex-1 sm:basis-0 sm:min-w-fit sm:whitespace-nowrap',
    );
  });

  it('repeats the name as a tooltip only when it is stretched', () => {
    assert.match(chip('stretched'), / title="Java"/);
    assert.doesNotMatch(chip('regular'), / title=/);
    assert.doesNotMatch(chip('compact'), / title=/);
  });
});
