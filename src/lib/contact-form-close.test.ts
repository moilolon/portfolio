import './testing/modules.ts';
import assert from 'node:assert/strict';
import { afterEach, beforeEach, describe, it, mock } from 'node:test';
import type { ContactOutcome } from './contact-outcome.ts';

const { closeAfter } = await import('./contact-form-close.ts');
const { changeField, INITIAL_STATE, receiveOutcome, startSending } = await import('./contact-form-state.ts');

const after = (outcome: ContactOutcome) => receiveOutcome(startSending(INITIAL_STATE), outcome);
const sent = after({ sent: true, message: 'success' });

describe('closeAfter', () => {
  const close = mock.fn();

  beforeEach(() => {
    close.mock.resetCalls();
    mock.timers.enable({ apis: ['setTimeout'] });
  });
  afterEach(() => mock.timers.reset());

  it('closes the window two seconds after the message is sent', () => {
    closeAfter(sent.closesIn, close);

    mock.timers.tick(1999);
    assert.equal(close.mock.callCount(), 0);
    mock.timers.tick(1);
    assert.equal(close.mock.callCount(), 1);
  });

  it('leaves the window open when the message is not sent', () => {
    closeAfter(after({ sent: false, message: 'genericError', errors: {}, offerEmail: true }).closesIn, close);

    mock.timers.tick(10000);
    assert.equal(close.mock.callCount(), 0);
  });

  it('leaves the window open when another message is started before it closes', () => {
    const stop = closeAfter(sent.closesIn, close);
    mock.timers.tick(1000);

    // What React does when the wait changes, or the form goes away
    stop?.();
    closeAfter(changeField(sent, 'name', 'A').closesIn, close);
    mock.timers.tick(10000);
    assert.equal(close.mock.callCount(), 0);
  });
});
