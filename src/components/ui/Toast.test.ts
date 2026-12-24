import { draw, elementsOf } from '../../lib/testing/components.ts';
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

const { default: Toast } = await import('./Toast.tsx');
const { default: ToastMessage } = await import('./ToastMessage.tsx');

describe('Toast', () => {
  it('shows what it is given, an error as an error and a confirmation as a confirmation', () => {
    for (const type of ['error', 'success'] as const) {
      const shown: unknown[] = [];
      draw(Toast, { message: 'Hello', type, onClose: () => {} }, [
        (drawn) => shown.push(...elementsOf(drawn).filter((element) => element.type === ToastMessage).map(({ props }) => props)),
      ]);

      assert.deepEqual(shown, [{ message: 'Hello', type, isVisible: true }]);
    }
  });
});
