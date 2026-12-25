import { call, classesOf, draw } from '../../lib/testing/components.ts';
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { content, focusOn, observeSizes } from '../../lib/testing/focus.ts';

const { default: ModalContent } = await import('./ModalContent.tsx');

// Its HTML once it is on the page, 400 px high, with this much in it
function drawContent(scrollHeight: number) {
  const sizes = observeSizes();
  focusOn(null);
  return draw(ModalContent, { titleId: 'title', children: 'What it holds' }, [
    call('ref', ({ type }) => type === 'div', content({ holds: [], clientHeight: 400, scrollHeight })),
    () => sizes.change(),
  ]);
}

describe('ModalContent', () => {
  it('is a region with the name of the window while it scrolls, where Tab does not stop', () => {
    assert.match(drawContent(1000), /^<div role="region" aria-labelledby="title" tabindex="-1" class="[^"]*">What it holds<\/div>$/);
  });

  it('is nothing for a screen reader when it all fits, as from `sm` up', () => {
    assert.match(drawContent(400), /^<div class="[^"]*">What it holds<\/div>$/);
  });

  it('scrolls below `sm` only, with room around the control that takes the focus', () => {
    const { always, small } = classesOf(drawContent(400).match(/class="([^"]*)"/)?.[1]);

    assert.deepEqual(always, ['p-6']);
    assert.deepEqual(small, ['pt-3', 'overflow-y-auto', 'outline-none', 'scroll-py-2']);
  });
});
