import { captureLogs, failuresQuoting, fakeServices, type ServiceAnswers } from '../../../lib/testing/services.ts';
import assert from 'node:assert/strict';
import { beforeEach, describe, it, mock } from 'node:test';

const { POST } = await import('./route.ts');

const message = { name: 'Ada Lovelace', email: 'ada@example.com', subject: 'A question', message: 'Hi there' };
const form = { ...message, recaptchaToken: 'visitor-token' };

const INSERT = 'POST /rest/v1/contact_messages?select=id';
const UPDATE = 'PATCH /rest/v1/contact_messages?id=eq.new-id';
const EMAIL = 'POST /emails';
const VERIFY = 'POST /recaptcha/api/siteverify';

async function post(body: unknown, answers?: Partial<ServiceAnswers>) {
  const calls = fakeServices(answers);
  const logs = captureLogs();
  const response = await POST(new Request('https://site.test/api/contact', {
    method: 'POST',
    body: typeof body === 'string' ? body : JSON.stringify(body),
  }));
  // Whatever happens, what the visitor wrote and the token stay out of the logs
  for (const { line } of logs) {
    for (const value of Object.values(form)) {
      assert.ok(!line.includes(value), `"${value}" is in the logs: ${line}`);
    }
  }
  return {
    status: response.status,
    answer: await response.json(),
    logs: logs.map(({ title }) => title),
    lines: logs.map(({ line }) => line),
    requests: calls.map(({ request }) => request),
    bodyOf: (request: string) => calls.find((call) => call.request === request)?.body,
  };
}

describe('POST /api/contact', () => {
  beforeEach(() => mock.restoreAll());

  it('rejects a body that is not a JSON object', async () => {
    for (const body of ['not json', 'null', '"text"']) {
      const { status, answer, requests } = await post(body);

      assert.equal(status, 400);
      assert.deepEqual(answer, { error: 'invalid_request' });
      assert.deepEqual(requests, []);
    }
  });

  // The error of JSON.parse repeats the text it cannot read; post() checks each line of the log
  it('writes nothing in the logs about a body that is not JSON', async () => {
    for (const value of Object.values(form)) {
      const { status, lines } = await post(value);

      assert.equal(status, 400);
      assert.deepEqual(lines, []);
    }
  });

  it('answers a bot that fills the honeypot as if it worked, and does nothing', async () => {
    const { status, answer, requests, logs } = await post({ ...form, contact_reference: 'spam' });

    assert.equal(status, 200);
    assert.deepEqual(answer, { success: true });
    assert.deepEqual(requests, []);
    assert.deepEqual(logs, ['Contact form honeypot filled, message discarded']);
  });

  it('says which fields are wrong', async () => {
    const { status, answer, requests } = await post({ ...form, name: '', email: 'ada' });

    assert.equal(status, 400);
    assert.deepEqual(answer, { error: 'validation', fields: { name: 'required', email: 'invalidEmail' } });
    assert.deepEqual(requests, []);
  });

  it('asks for the reCAPTCHA token', async () => {
    for (const recaptchaToken of [undefined, '', 7]) {
      const { status, answer, requests } = await post({ ...form, recaptchaToken });

      assert.equal(status, 400);
      assert.deepEqual(answer, { error: 'recaptcha_required' });
      assert.deepEqual(requests, []);
    }
  });

  it('stores nothing when reCAPTCHA does not accept the visitor', async () => {
    const verdicts = [
      { body: { 'success': false, 'error-codes': ['bad'] }, log: 'reCAPTCHA verification failed:' },
      { body: { success: true, action: 'login', score: 0.9 }, log: 'reCAPTCHA rejected:' },
      { body: { success: true, action: 'contact', score: 0.4 }, log: 'reCAPTCHA rejected:' },
      { body: { success: true, action: 'contact' }, log: 'reCAPTCHA rejected:' },
    ];
    for (const { body, log } of verdicts) {
      const { status, answer, requests, logs } = await post(form, { verify: { body } });

      assert.equal(status, 400);
      assert.deepEqual(answer, { error: 'recaptcha_failed' });
      assert.deepEqual(requests, [VERIFY]);
      assert.deepEqual(logs, [log]);
    }
  });

  it('accepts a score of exactly 0.5', async () => {
    const { status } = await post(form, { verify: { body: { success: true, action: 'contact', score: 0.5 } } });

    assert.equal(status, 200);
  });

  it('asks Google about the token of the visitor', async () => {
    const { bodyOf } = await post(form);

    assert.deepEqual(bodyOf(VERIFY), { secret: 'placeholder', response: 'visitor-token' });
  });

  it('stores the message as pending, sends the email and records it as sent', async () => {
    const { status, answer, requests, logs, bodyOf } = await post(form);

    assert.equal(status, 200);
    assert.deepEqual(answer, { success: true });
    assert.deepEqual(requests, [VERIFY, INSERT, EMAIL, UPDATE]);
    assert.deepEqual(bodyOf(INSERT), { ...message, status: 'pending' });
    // Without attempts: only the cron raises them
    assert.deepEqual(bodyOf(UPDATE), { status: 'sent' });
    assert.deepEqual(logs, []);
  });

  it('sends in the email what the visitor wrote', async () => {
    const { bodyOf } = await post(form);
    const { subject, text } = bodyOf(EMAIL) as { subject: string; text: string };

    assert.equal(subject, 'New Contact Message: A question');
    assert.equal(text, 'New Contact Message\n\nName: Ada Lovelace\nEmail: ada@example.com\n'
    + 'Subject: A question\n\nHi there\n');
  });

  it('records the email that fails, without counting an attempt, and still answers 200', async () => {
    for (const email of [{ status: 422, body: { message: 'Invalid' } }, new Error('Unreachable')]) {
      const { status, answer, requests, logs, bodyOf } = await post(form, { email });

      assert.equal(status, 200);
      assert.deepEqual(answer, { success: true });
      assert.deepEqual(requests, [VERIFY, INSERT, EMAIL, UPDATE]);
      assert.deepEqual(bodyOf(UPDATE), { status: 'failed' });
      assert.deepEqual(logs, ['Email error:']);
    }
  });

  it('sends no email when the message could not be stored', async () => {
    const insert = { status: 400, body: { message: 'No' } };
    const { status, answer, requests, logs } = await post(form, { insert });

    assert.equal(status, 500);
    assert.deepEqual(answer, { error: 'store_failed' });
    assert.deepEqual(requests, [VERIFY, INSERT]);
    assert.deepEqual(logs, ['Supabase error:']);
  });

  // Not expected from the table of today: its id is never null
  it('sends no email when the save succeeds without a row or without its id', async () => {
    for (const body of [null, { id: null }]) {
      const { status, answer, requests, logs } = await post(form, { insert: { status: 201, body } });

      assert.equal(status, 500);
      assert.deepEqual(answer, { error: 'store_failed' });
      assert.deepEqual(requests, [VERIFY, INSERT]);
      assert.deepEqual(logs, ['Supabase error:']);
    }
  });

  it('answers 200 when only recording the delivery fails', async () => {
    const { status, answer, logs } = await post(form, { update: { status: 400, body: { message: 'No' } } });

    assert.equal(status, 200);
    assert.deepEqual(answer, { success: true });
    assert.deepEqual(logs, ['Supabase status update error:']);
  });

  it('answers a generic error when Google cannot be reached', async () => {
    const { status, answer, requests, logs } = await post(form, { verify: new Error('Unreachable') });

    assert.equal(status, 500);
    assert.deepEqual(answer, { error: 'internal' });
    assert.deepEqual(requests, [VERIFY]);
    assert.deepEqual(logs, ['Contact form error:']);
  });

  it('waits 5 seconds for Google, and then gives up', async () => {
    // A time that is over at once, so the test does not wait
    const timeout = mock.method(AbortSignal, 'timeout', () => AbortSignal.abort());

    const { status, answer, requests } = await post(form);

    assert.deepEqual(timeout.mock.calls.map((call) => call.arguments), [[5000]]);
    assert.equal(status, 500);
    assert.deepEqual(answer, { error: 'internal' });
    assert.deepEqual(requests, [VERIFY]);
  });

  // post() checks each line of the log
  it('keeps the visitor out of the logs when the error of a service quotes them', async () => {
    const quote = Object.values(form).join(', ');

    for (const service of ['verify', 'insert', 'email', 'update'] as const) {
      for (const failure of failuresQuoting(quote)) {
        const { logs } = await post(form, { [service]: failure });

        // An update is not read when it succeeds
        if (service !== 'update' || failure instanceof Error || failure.status !== 200) {
          assert.equal(logs.length, 1, `${service}: ${logs}`);
        }
      }
    }
  });

  it('keeps the token and the visitor out of the logs when Google repeats them in its verdict', async () => {
    for (const value of Object.values(form)) {
      for (const success of [true, false]) {
        const body = { success, 'action': value, 'score': value, 'error-codes': [value] };
        const { status, logs } = await post(form, { verify: { body } });

        assert.equal(status, 400);
        assert.equal(logs.length, 1);
      }
    }
  });

  it('logs what identifies each failure', async () => {
    const [refusedRow, refusedEmail] = failuresQuoting('');
    const unreachable = failuresQuoting('').at(-1);
    const cases: [Partial<ServiceAnswers>, string[]][] = [
      [{ insert: refusedRow }, ['23514', '400']],
      [{ insert: unreachable }, ['status: 0']],
      [{ update: refusedRow }, ['new-id', '23514', '400']],
      [{ email: refusedEmail }, ['validation_error', '422']],
      [{ verify: unreachable }, ['TypeError', 'ECONNRESET']],
    ];

    for (const [answers, details] of cases) {
      const { lines } = await post(form, answers);

      for (const detail of details) {
        assert.ok(lines[0].includes(detail), `${detail} is not in the log: ${lines[0]}`);
      }
    }
  });

  it('refuses an email address that would reach more than one, and calls no service', async () => {
    const { status, answer, requests } = await post({ ...form, email: 'a,b@evil.test' });

    assert.equal(status, 400);
    assert.deepEqual(answer, { error: 'validation', fields: { email: 'invalidEmail' } });
    assert.deepEqual(requests, []);
  });
});
