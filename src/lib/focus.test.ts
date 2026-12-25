import assert from 'node:assert/strict';
import { describe, it, mock } from 'node:test';
import { closeOnPressOutside, moveFocus, returnFocus } from './focus.ts';
import { element, focusOn } from './testing/focus.ts';

// Whether a move is made while the focus is there
function moves(focused: HTMLElement | null, from?: HTMLElement): boolean {
  const target = element();
  focusOn(focused);
  moveFocus(target, from);
  return target.focus.mock.callCount() === 1;
}

describe('moveFocus', () => {
  it('moves the focus when nobody is using it', () => {
    assert.equal(moves(null), true, 'nowhere');
    assert.equal(moves(element({ tabIndex: -1 })), true, 'on the page, or on the window itself');
    assert.equal(moves(element({ isInert: true })), true, 'in a window that is closing');
  });

  it('never takes it from another control', () => {
    assert.equal(moves(element()), false);
    assert.equal(moves(element(), element()), false, 'the visitor has left the one they acted from');
  });

  it('takes it from the control the visitor acted from only when it is told', () => {
    const sender = element();

    assert.equal(moves(sender, sender), true);
    assert.equal(moves(sender), false);
  });

  it('lets the browser scroll to it, unless the caller does', () => {
    const target = element();
    focusOn(null);

    moveFocus(target);
    moveFocus(target, null, true);
    assert.deepEqual(target.focus.mock.calls.map((made) => made.arguments), [[{ preventScroll: false }], [{ preventScroll: true }]]);
  });

  it('does nothing without a place to go to', () => {
    focusOn(null);
    assert.doesNotThrow(() => moveFocus(undefined));
  });
});

describe('returnFocus', () => {
  it('gives it to the button that is drawn at this width', () => {
    const [bar, menu] = [element({ isDrawn: false }), element()];
    focusOn(null);
    returnFocus([null, bar, menu]);

    assert.equal(bar.focus.mock.callCount(), 0);
    assert.equal(menu.focus.mock.callCount(), 1);
  });

  it('gives it to the first one when several are drawn', () => {
    const [first, second] = [element(), element()];
    focusOn(null);
    returnFocus([first, second]);

    assert.equal(first.focus.mock.callCount(), 1);
    assert.equal(second.focus.mock.callCount(), 0);
  });

  it('leaves it to a visitor who is already in another control', () => {
    const opener = element();
    focusOn(element());
    returnFocus([opener]);

    assert.equal(opener.focus.mock.callCount(), 0);
  });
});

describe('closeOnPressOutside', () => {
  const press = (target: HTMLElement, overlay: HTMLElement) => {
    const [preventDefault, close] = [mock.fn(), mock.fn()];
    closeOnPressOutside({ target, preventDefault }, overlay, close);
    return { prevented: preventDefault.mock.callCount(), closed: close.mock.callCount() };
  };

  it('closes, and keeps the browser from taking the focus to the page', () => {
    const overlay = element();

    assert.deepEqual(press(overlay, overlay), { prevented: 1, closed: 1 });
  });

  it('leaves a press inside the window alone', () => {
    assert.deepEqual(press(element(), element()), { prevented: 0, closed: 0 });
  });
});
