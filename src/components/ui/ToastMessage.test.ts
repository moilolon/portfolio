import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { draw } from '../../lib/testing/components.ts';

const { default: ToastMessage } = await import('./ToastMessage.tsx');

// Its role, and the classes that can take it off the screen or place it
function look(type: 'success' | 'error') {
  const html = draw(ToastMessage, { message: 'Hello', type, isVisible: true });
  const [, role, classes] = html.match(/^<div role="(\w+)" class="([^"]*)">Hello<\/div>$/) ?? [];
  const having = (pattern: RegExp) => classes.split(' ').filter((name) => pattern.test(name));
  return { role, hiding: having(/hidden|invisible|sr-only|opacity-0/), place: having(/(top|bottom|left|right)-/) };
}

describe('ToastMessage', () => {
  it('shows an error from `sm` up, at the bottom right, and nothing of it below', () => {
    assert.deepEqual(look('error'), { role: 'alert', hiding: ['max-sm:hidden'], place: ['bottom-4', 'right-4'] });
  });

  it('shows a confirmation in every width, at the bottom right', () => {
    assert.deepEqual(look('success'), { role: 'status', hiding: [], place: ['bottom-4', 'right-4'] });
  });
});
