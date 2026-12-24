import '../testing/services.ts';
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

const { isAcceptedVisitor } = await import('./verify.ts');

const verdict = { success: true, action: 'contact', score: 0.9 };

describe('isAcceptedVisitor', () => {
  it('accepts a score of 0.5 or more', () => {
    for (const score of [0.5, 0.51, 1]) {
      assert.equal(isAcceptedVisitor({ ...verdict, score }), true, `score ${score}`);
    }
  });

  it('turns away a lower score', () => {
    for (const score of [0.49, 0.1, 0]) {
      assert.equal(isAcceptedVisitor({ ...verdict, score }), false, `score ${score}`);
    }
  });

  it('turns away a token of another action', () => {
    for (const action of ['login', 'Contact', '']) {
      assert.equal(isAcceptedVisitor({ ...verdict, action }), false, `action "${action}"`);
    }
  });

  it('turns away a token Google does not validate, whatever else it says', () => {
    assert.equal(isAcceptedVisitor({ ...verdict, success: false }), false);
  });

  it('turns away a verdict without its action or its score', () => {
    assert.equal(isAcceptedVisitor({ success: true, score: 0.9 }), false);
    assert.equal(isAcceptedVisitor({ success: true, action: 'contact' }), false);
  });
});
