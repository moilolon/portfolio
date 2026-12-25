import { classesOf, draw, elementsOf } from '../../lib/testing/components.ts';
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

const { default: Modal } = await import('./Modal.tsx');
const { default: ModalContent } = await import('./ModalContent.tsx');

// What the window returns while it is open. It is drawn over the page, and only in a browser.
function open() {
  const drawn: ReturnType<typeof elementsOf> = [];
  draw(Modal, { isOpen: true, onClose: () => {}, openers: [], title: 'Hello', closeLabel: 'Close', children: 'What it holds' }, [
    (returned) => drawn.push(...elementsOf(returned)),
  ]);
  const only = (matches: (element: typeof drawn[number]) => boolean) => {
    const found = drawn.filter(matches);
    assert.equal(found.length, 1);
    return found[0];
  };
  return { dialog: only(({ props }) => props.role === 'dialog'), title: only(({ type }) => type === 'h2'), part: only(({ type }) => type === ModalContent) };
}

describe('Modal', () => {
  it('holds the close button out of what scrolls below `sm`', () => {
    const { dialog } = open();
    const [top] = elementsOf(dialog.props.children);
    const inTop = elementsOf(top.props.children).map(({ type }) => type);

    assert.equal(inTop.includes('button'), true);
    assert.equal(inTop.includes(ModalContent), false);
    assert.equal(open().part.props.children, 'What it holds');
  });

  it('does not scroll as a whole below `sm`, where it gives what it holds the height that is left', () => {
    const { always, small } = classesOf(open().dialog.props.className);

    assert.deepEqual(small, ['flex', 'flex-col', 'overflow-hidden']);
    assert.deepEqual(always.filter((name) => /^(flex|overflow|max-h)/.test(name)), ['max-h-[90vh]', 'overflow-y-auto']);
  });

  it('names what it holds after its title', () => {
    const { dialog, title, part } = open();

    assert.ok(title.props.id);
    assert.deepEqual([dialog.props['aria-labelledby'], part.props.titleId], [title.props.id, title.props.id]);
  });
});
