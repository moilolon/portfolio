import { call, classesOf, draw } from '../../lib/testing/components.ts';
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { content, element, focusOn, observeSizes } from '../../lib/testing/focus.ts';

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

  it('hands the focus to the window for Shift+Tab, which Firefox would take out of the page', () => {
    // How many times the window takes the focus with a key pressed there, or in what it holds
    const taken = (key: string, shiftKey: boolean, isInside = false) => {
      const [window, control] = [element({ tabIndex: -1 }), element()];
      const part = content({ holds: [control], window, clientHeight: 400, scrollHeight: 1000 });
      const event = { key, shiftKey, target: isInside ? control : part, currentTarget: part };
      draw(ModalContent, { titleId: 'title', children: '' }, [call('onKeyDown', ({ type }) => type === 'div', event)]);
      return window.focus.mock.callCount();
    };

    assert.equal(taken('Tab', true), 1);
    assert.equal(taken('Tab', false), 0);
    assert.equal(taken('ArrowUp', true), 0);
    assert.equal(taken('Tab', true, true), 0, 'from a control');
  });

  it('scrolls below `sm` only, with room around the control that takes the focus', () => {
    const { always, small } = classesOf(drawContent(400).match(/class="([^"]*)"/)?.[1]);

    assert.deepEqual(always, ['p-6']);
    assert.deepEqual(small, ['pt-3', 'overflow-y-auto', 'outline-none', 'scroll-py-2']);
  });
});
