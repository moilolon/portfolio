import { captureLogs, fakeServices, type ServiceAnswers } from '../../../../lib/testing/services.ts';
import assert from 'node:assert/strict';
import { beforeEach, describe, it, mock } from 'node:test';

const { GET } = await import('./route.ts');

const message = { name: 'Ada Lovelace', email: 'ada@example.com', subject: 'A question', message: 'Hi there' };
const refused = { status: 422, body: { message: 'Invalid' } };
const accepted = { body: { id: 'email-id' } };

async function run(answers?: Partial<ServiceAnswers>, authorization = 'Bearer secret') {
  const calls = fakeServices(answers);
  const logs = captureLogs();
  const response = await GET(new Request('https://site.test/api/cron/contact', { headers: { authorization } }));
  // Whatever happens, what the visitors wrote stays out of the logs
  for (const { line } of logs) {
    for (const value of Object.values(message)) {
      assert.ok(!line.includes(value), `"${value}" is in the logs: ${line}`);
    }
  }
  return {
    status: response.status,
    answer: await response.json(),
    calls,
    logs: logs.map(({ title }) => title),
  };
}

describe('GET /api/cron/contact', () => {
  beforeEach(() => {
    process.env.CRON_SECRET = 'secret';
    mock.restoreAll();
    mock.timers.reset();
    mock.timers.enable({ apis: ['Date'], now: new Date('2026-01-02T12:00:00Z') });
  });

  it('turns away whoever does not bring the secret', async () => {
    for (const authorization of ['', 'secret', 'Bearer other']) {
      const { status, answer, calls } = await run({}, authorization);

      assert.equal(status, 401);
      assert.deepEqual(answer, { error: 'Unauthorized' });
      assert.deepEqual(calls, []);
    }
  });

  it('turns everyone away when no secret is set', async () => {
    delete process.env.CRON_SECRET;

    const { status, calls } = await run({}, 'Bearer undefined');

    assert.equal(status, 401);
    assert.deepEqual(calls, []);
  });

  it('asks for the 20 oldest unsent messages, older than 10 minutes and with fewer than 5 attempts', async () => {
    const { status, answer, calls } = await run();

    assert.equal(status, 200);
    assert.deepEqual(answer, { retried: 0, sent: 0 });
    assert.deepEqual(calls, [{
      request: 'GET /rest/v1/contact_messages?select=id,name,email,subject,message,attempts'
        + '&status=in.(pending,failed)&attempts=lt.5&created_at=lt.2026-01-02T11:50:00.000Z'
        + '&order=created_at.asc&limit=20',
      body: null,
    }]);
  });

  it('sends each message again, then records the result with one attempt more', async () => {
    const { status, answer, calls, logs } = await run({
      select: { body: [{ id: 'a', attempts: 0, ...message }, { id: 'b', attempts: 4, ...message }] },
      email: [refused, accepted],
    });

    assert.equal(status, 200);
    assert.deepEqual(answer, { retried: 2, sent: 1 });
    assert.deepEqual(calls.slice(1).map(({ request }) => request), [
      'POST /emails',
      'PATCH /rest/v1/contact_messages?id=eq.a',
      'POST /emails',
      'PATCH /rest/v1/contact_messages?id=eq.b',
    ]);
    assert.deepEqual(calls[2].body, { status: 'failed', attempts: 1 });
    assert.deepEqual(calls[4].body, { status: 'sent', attempts: 5 });
    assert.deepEqual(logs, ['Email error:']);
  });

  it('goes on with the next message when a result cannot be recorded', async () => {
    const { status, answer, calls, logs } = await run({
      select: { body: [{ id: 'a', attempts: 0, ...message }, { id: 'b', attempts: 0, ...message }] },
      update: { status: 400, body: { message: 'No' } },
    });

    assert.equal(status, 200);
    assert.deepEqual(answer, { retried: 2, sent: 2 });
    assert.equal(calls.length, 5);
    assert.deepEqual(logs, ['Supabase status update error:', 'Supabase status update error:']);
  });

  it('answers a generic error when the messages cannot be read', async () => {
    const { status, answer, calls, logs } = await run({ select: { status: 400, body: { message: 'No' } } });

    assert.equal(status, 500);
    assert.deepEqual(answer, { error: 'Internal server error' });
    assert.equal(calls.length, 1);
    assert.deepEqual(logs, ['Contact cron error:']);
  });
});
