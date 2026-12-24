import assert from 'node:assert/strict';
import { afterEach, beforeEach, describe, it, mock } from 'node:test';
import { runAfter } from './run-after.ts';

describe('runAfter', () => {
  beforeEach(() => mock.timers.enable({ apis: ['setTimeout'] }));
  afterEach(() => mock.timers.reset());

  it('runs once, when the time is over', () => {
    const callback = mock.fn();
    runAfter(2000, callback, new AbortController().signal);

    mock.timers.tick(1999);
    assert.equal(callback.mock.callCount(), 0);
    mock.timers.tick(5000);
    assert.equal(callback.mock.callCount(), 1);
  });

  it('does not run when it is cancelled meanwhile', () => {
    const callback = mock.fn();
    const life = new AbortController();
    runAfter(2000, callback, life.signal);

    mock.timers.tick(1000);
    life.abort();
    mock.timers.tick(5000);
    assert.equal(callback.mock.callCount(), 0);
  });

  it('does not run when it was cancelled before', () => {
    const callback = mock.fn();
    runAfter(2000, callback, AbortSignal.abort());

    mock.timers.tick(5000);
    assert.equal(callback.mock.callCount(), 0);
  });
});
