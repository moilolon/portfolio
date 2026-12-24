import './testing/services.ts';
import assert from 'node:assert/strict';
import { beforeEach, describe, it, mock } from 'node:test';
import type { RetryServices } from './contact-delivery.ts';

const { deliverMessage, retryUnsentMessages } = await import('./contact-delivery.ts');

const message = { name: 'Ada', email: 'ada@example.com', subject: 'Hello', message: 'Hi there' };

// Stand-ins that write down what they are called with, in order
function fakeDelivery({ unsent = [], results = [] }: {
  unsent?: Awaited<ReturnType<RetryServices['findUnsent']>>;
  results?: boolean[];
}) {
  const calls: unknown[][] = [];
  const pending = [...results];
  const services: RetryServices = {
    findUnsent: async (filter) => {
      calls.push(['find', filter]);
      return unsent;
    },
    send: async (sent) => {
      calls.push(['send', sent]);
      return pending.shift() ?? true;
    },
    record: async (...delivery) => {
      calls.push(['record', ...delivery]);
    },
  };
  return { calls, services };
}

describe('deliverMessage', () => {
  it('sends first, then records the result, leaving the attempts alone', async () => {
    for (const sent of [true, false]) {
      const { calls, services } = fakeDelivery({ results: [sent] });

      assert.equal(await deliverMessage('a', message, services), sent);
      assert.deepEqual(calls, [['send', message], ['record', 'a', sent, undefined]]);
    }
  });
});

describe('retryUnsentMessages', () => {
  beforeEach(() => {
    mock.timers.reset();
    mock.timers.enable({ apis: ['Date'], now: new Date('2026-01-02T12:00:00Z') });
  });

  it('looks for 20 messages at most, 10 minutes old, tried fewer than 5 times', async () => {
    const { calls, services } = fakeDelivery({});

    assert.deepEqual(await retryUnsentMessages(services), { retried: 0, sent: 0 });
    assert.deepEqual(calls, [
      ['find', { maxAttempts: 5, createdBefore: new Date('2026-01-02T11:50:00Z'), limit: 20 }],
    ]);
  });

  it('counts one attempt more for each message, sent or not, and only the sent ones as sent', async () => {
    const { calls, services } = fakeDelivery({
      unsent: [{ id: 'a', attempts: 0, ...message }, { id: 'b', attempts: 4, ...message }],
      results: [false, true],
    });

    assert.deepEqual(await retryUnsentMessages(services), { retried: 2, sent: 1 });
    assert.deepEqual(calls.slice(1), [
      ['send', message],
      ['record', 'a', false, 1],
      ['send', message],
      ['record', 'b', true, 5],
    ]);
  });
});
