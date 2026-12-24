import './testing/services.ts';
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

const { summarizeError } = await import('./error-summary.ts');

describe('summarizeError', () => {
  it('keeps the name, the code and the status', () => {
    assert.deepEqual(summarizeError({ code: '23514', message: 'No' }, 400), { code: '23514', status: 400 });
    assert.deepEqual(
      summarizeError({ name: 'validation_error', statusCode: 422, message: 'No' }),
      { name: 'validation_error', status: 422 },
    );
    assert.deepEqual(
      summarizeError(new TypeError('fetch failed', { cause: { code: 'ECONNRESET' } })),
      { name: 'TypeError', code: 'ECONNRESET' },
    );
  });

  it('leaves out a field that does not hold an identifier', () => {
    const quote = 'ada@example.com';

    assert.deepEqual(summarizeError({ name: quote, code: 'Hi there', statusCode: quote, cause: { code: quote } }), {});
    assert.deepEqual(summarizeError({ name: 'a'.repeat(41), code: { quote } }), {});
  });

  it('does not fail on what is not an error', () => {
    for (const error of [null, undefined, 'ada@example.com', 7]) {
      assert.deepEqual(summarizeError(error), {});
    }
  });
});
