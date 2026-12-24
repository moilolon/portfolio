import { fakeServices, type ServiceAnswers } from '../../../lib/testing/services.ts';
import assert from 'node:assert/strict';
import { beforeEach, describe, it, mock } from 'node:test';

const { POST } = await import('./route.ts');

const message = { name: 'Ada', email: 'ada@example.com', subject: 'Hello', message: 'Hi there' };
const form = { ...message, recaptchaToken: 'token' };

const INSERT = 'POST /rest/v1/contact_messages?select=id';
const UPDATE = 'PATCH /rest/v1/contact_messages?id=eq.new-id';
const EMAIL = 'POST /emails';
const VERIFY = 'POST /recaptcha/api/siteverify';

async function post(body: unknown, answers?: Partial<ServiceAnswers>) {
  const calls = fakeServices(answers);
  const response = await POST(new Request('https://site.test/api/contact', {
    method: 'POST',
    body: typeof body === 'string' ? body : JSON.stringify(body),
  }));
  return {
    status: response.status,
    answer: await response.json(),
    requests: calls.map(({ request }) => request),
    bodyOf: (request: string) => calls.find((call) => call.request === request)?.body,
  };
}

describe('POST /api/contact', () => {
  beforeEach(() => {
    mock.method(console, 'error', () => {});
    mock.method(console, 'warn', () => {});
  });

  it('rejects a body that is not a JSON object', async () => {
    for (const body of ['not json', 'null', '"text"']) {
      const { status, answer, requests } = await post(body);

      assert.equal(status, 400);
      assert.deepEqual(answer, { error: 'invalid_request' });
      assert.deepEqual(requests, []);
    }
  });

  it('answers a bot that fills the honeypot as if it worked, and does nothing', async () => {
    const { status, answer, requests } = await post({ ...form, contact_reference: 'spam' });

    assert.equal(status, 200);
    assert.deepEqual(answer, { success: true });
    assert.deepEqual(requests, []);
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
      { 'success': false, 'error-codes': ['timeout-or-duplicate'] },
      { success: true, action: 'login', score: 0.9 },
      { success: true, action: 'contact', score: 0.4 },
    ];
    for (const body of verdicts) {
      const { status, answer, requests } = await post(form, { verify: { body } });

      assert.equal(status, 400);
      assert.deepEqual(answer, { error: 'recaptcha_failed' });
      assert.deepEqual(requests, [VERIFY]);
    }
  });

  it('accepts a score of exactly 0.5', async () => {
    const { status } = await post(form, { verify: { body: { success: true, action: 'contact', score: 0.5 } } });

    assert.equal(status, 200);
  });

  it('stores the message as pending, sends the email and records it as sent', async () => {
    const { status, answer, requests, bodyOf } = await post(form);

    assert.equal(status, 200);
    assert.deepEqual(answer, { success: true });
    assert.deepEqual(requests, [VERIFY, INSERT, EMAIL, UPDATE]);
    assert.deepEqual(bodyOf(INSERT), { ...message, status: 'pending' });
    // Without attempts: only the cron raises them
    assert.deepEqual(bodyOf(UPDATE), { status: 'sent' });
  });

  it('records the email that fails, without counting an attempt, and still answers 200', async () => {
    for (const email of [{ status: 422, body: { message: 'Invalid' } }, new Error('Unreachable')]) {
      const { status, answer, requests, bodyOf } = await post(form, { email });

      assert.equal(status, 200);
      assert.deepEqual(answer, { success: true });
      assert.deepEqual(requests, [VERIFY, INSERT, EMAIL, UPDATE]);
      assert.deepEqual(bodyOf(UPDATE), { status: 'failed' });
    }
  });

  it('sends no email when the message could not be stored', async () => {
    const { status, answer, requests } = await post(form, { insert: { status: 400, body: { message: 'No' } } });

    assert.equal(status, 500);
    assert.deepEqual(answer, { error: 'store_failed' });
    assert.deepEqual(requests, [VERIFY, INSERT]);
  });

  it('answers 200 when only recording the delivery fails', async () => {
    const { status, answer } = await post(form, { update: { status: 400, body: { message: 'No' } } });

    assert.equal(status, 200);
    assert.deepEqual(answer, { success: true });
  });

  it('answers a generic error when Google cannot be reached', async () => {
    const { status, answer, requests } = await post(form, { verify: new Error('Unreachable') });

    assert.equal(status, 500);
    assert.deepEqual(answer, { error: 'internal' });
    assert.deepEqual(requests, [VERIFY]);
  });
});
