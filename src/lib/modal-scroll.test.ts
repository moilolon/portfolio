import assert from 'node:assert/strict';
import { afterEach, describe, it, mock } from 'node:test';
import { scrollWithKey, watchScroll } from './modal-scroll.ts';
import { body, content, element, focusOn, observeSizes } from './testing/focus.ts';

const [close, window, control] = [element(), element({ tabIndex: -1 }), element()];

interface Case extends Partial<Pick<KeyboardEvent, 'shiftKey' | 'ctrlKey' | 'altKey' | 'metaKey'>> {
  focused?: Element | null;
  isInert?: boolean;
  height?: number;
}

// How much a key scrolls what a window holds, 400 px high over 1000, and whether the browser is
// kept from doing anything with it
function pressed(key: string, { focused = window, isInert = false, height = 1000, ...modifiers }: Case = {}) {
  const part = content({ holds: [control], window, around: [close], isInert, clientHeight: 400, scrollHeight: height });
  const preventDefault = mock.fn();
  focusOn(focused);
  scrollWithKey({ key, shiftKey: false, ctrlKey: false, altKey: false, metaKey: false, ...modifiers, preventDefault }, part);

  assert.equal(preventDefault.mock.callCount(), part.scrollBy.mock.callCount());
  return part.scrollBy.mock.calls.map((made) => (made.arguments[0] as ScrollToOptions).top);
}

describe('scrollWithKey', () => {
  it('scrolls with every key that scrolls a page, when the focus is on the window or nowhere', () => {
    for (const focused of [window, body, null]) {
      assert.deepEqual(pressed('ArrowDown', { focused }), [40]);
      assert.deepEqual(pressed('ArrowUp', { focused }), [-40]);
      assert.deepEqual(pressed('PageDown', { focused }), [350]);
      assert.deepEqual(pressed('PageUp', { focused }), [-350]);
      assert.deepEqual(pressed('End', { focused }), [1000]);
      assert.deepEqual(pressed('Home', { focused }), [-1000]);
      assert.deepEqual(pressed(' ', { focused }), [350]);
      assert.deepEqual(pressed(' ', { focused, shiftKey: true }), [-350]);
    }
  });

  it('scrolls from the close button too, but leaves it the key that presses it', () => {
    for (const key of ['ArrowDown', 'ArrowUp', 'PageDown', 'PageUp', 'End', 'Home']) {
      assert.equal(pressed(key, { focused: close }).length, 1, key);
    }
    assert.deepEqual(pressed(' ', { focused: close }), []);
    assert.deepEqual(pressed(' ', { focused: close, shiftKey: true }), []);
  });

  it('leaves to the browser what is pressed inside, where it scrolls or moves the caret', () => {
    assert.deepEqual(pressed('ArrowDown', { focused: control }), []);
    assert.deepEqual(pressed('End', { focused: control }), []);
  });

  it('goes to the ends with the shortcuts that take a page there, from the window and from the close button', () => {
    for (const focused of [window, close, body]) {
      assert.deepEqual(pressed('End', { focused, ctrlKey: true }), [1000]);
      assert.deepEqual(pressed('Home', { focused, ctrlKey: true }), [-1000]);
      assert.deepEqual(pressed('ArrowDown', { focused, metaKey: true }), [1000]);
      assert.deepEqual(pressed('ArrowUp', { focused, metaKey: true }), [-1000]);
    }
    assert.deepEqual(pressed('End', { focused: control, ctrlKey: true }), []);
    assert.deepEqual(pressed('ArrowUp', { focused: control, metaKey: true }), []);
  });

  it('leaves its keys to a control that is not of the window', () => {
    for (const focused of [element(), element({ tabIndex: -1 })]) {
      for (const key of ['ArrowDown', 'ArrowUp', 'PageDown', 'PageUp', 'End', 'Home', ' ']) {
        assert.deepEqual(pressed(key, { focused }), [], key);
      }
      assert.deepEqual(pressed('Home', { focused, ctrlKey: true }), []);
    }
  });

  it('leaves the other keys and the other shortcuts alone', () => {
    for (const key of ['a', 'Tab', 'Enter', 'Escape', 'ArrowLeft']) {
      assert.deepEqual(pressed(key), [], key);
    }
    for (const modifier of ['ctrlKey', 'altKey', 'shiftKey']) {
      assert.deepEqual(pressed('ArrowDown', { [modifier]: true }), [], modifier);
    }
    for (const modifier of ['altKey', 'metaKey', 'shiftKey']) {
      assert.deepEqual(pressed('End', { [modifier]: true }), [], modifier);
      assert.deepEqual(pressed('End', { ctrlKey: true, [modifier]: true }), [], `ctrlKey and ${modifier}`);
    }
    // The keys of VoiceOver
    assert.deepEqual(pressed('ArrowDown', { ctrlKey: true, altKey: true, metaKey: true }), []);
  });

  it('does nothing when it all fits, as from `sm` up, or while the window closes', () => {
    assert.deepEqual(pressed('PageDown', { height: 400 }), []);
    assert.deepEqual(pressed('PageDown', { isInert: true }), []);
  });
});

describe('watchScroll', () => {
  afterEach(() => mock.reset());

  it('tells whether it scrolls each time that it, or what it holds, changes its size', () => {
    const sizes = observeSizes();
    const part = content({ holds: [control], clientHeight: 400, scrollHeight: 400 });
    const told: boolean[] = [];
    focusOn(null);

    watchScroll(part, (scrolls) => told.push(scrolls));
    assert.deepEqual(sizes.observed, [part, control]);

    sizes.change();
    Object.assign(part, { scrollHeight: 401 });
    sizes.change();
    Object.assign(part, { scrollHeight: 400 });
    sizes.change();
    assert.deepEqual(told, [false, true, false]);
  });

  it('scrolls with the keys of the page until it is told to stop', () => {
    const sizes = observeSizes();
    const part = content({ holds: [], clientHeight: 400, scrollHeight: 1000 });
    const page = focusOn(null);

    const stop = watchScroll(part, () => {});
    const event = { key: 'End', preventDefault: () => {} };
    page.press(event);
    assert.equal(part.scrollBy.mock.callCount(), 1);

    stop();
    page.press(event);
    assert.equal(part.scrollBy.mock.callCount(), 1);
    assert.deepEqual(sizes.observed, []);
  });
});
