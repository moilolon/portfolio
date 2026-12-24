import { captureLogs } from './testing/services.ts';
import assert from 'node:assert/strict';
import { beforeEach, describe, it, mock } from 'node:test';

process.env.NEXT_PUBLIC_RECAPTCHA_SITE_KEY = 'site-key';
const { sendContactMessage } = await import('./contact-request.ts');

const message = { name: 'Ada', email: 'ada@example.com', subject: 'Hello', message: 'Hi there' };

// The part of the browser that loads the script of reCAPTCHA, which here answers at once
const execute = mock.fn(async (): Promise<string> => 'visitor-token');
Object.assign(globalThis, {
  window: { grecaptcha: { ready: (callback: () => void) => callback(), execute } },
  document: {
    createElement: () => ({}),
    head: { appendChild: (script: { onload: () => void }) => script.onload() },
  },
});

const answerWith = (answer: () => Promise<Response>) => mock.method(globalThis, 'fetch', answer);

describe('sendContactMessage', () => {
  beforeEach(() => {
    mock.restoreAll();
    execute.mock.resetCalls();
  });

  it('sends the message, the honeypot and a fresh token to the API', async () => {
    const request = answerWith(async () => Response.json({ success: true }));

    assert.deepEqual(await sendContactMessage(message, 'bot'), { sent: true, message: 'success' });
    assert.deepEqual(execute.mock.calls.map((call) => call.arguments), [['site-key', { action: 'contact' }]]);
    assert.deepEqual(request.mock.calls.map((call) => call.arguments), [['/api/contact', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...message, contact_reference: 'bot', recaptchaToken: 'visitor-token' }),
    }]]);
  });

  it('reads the status and the body of the answer', async () => {
    answerWith(async () => Response.json({ error: 'validation', fields: { name: 'required' } }, { status: 400 }));

    assert.deepEqual(await sendContactMessage(message, ''), {
      sent: false,
      message: 'checkFields',
      errors: { name: 'required' },
      offerEmail: false,
    });
  });

  it('reads an answer that is not JSON, as the one of the firewall', async () => {
    const logs = captureLogs();
    answerWith(async () => new Response('<h1>Too many requests</h1>', { status: 429 }));

    const outcome = await sendContactMessage(message, '');

    assert.equal(outcome.message, 'tooMany');
    assert.deepEqual(logs, []);
  });

  it('turns a network failure into an outcome', async () => {
    const logs = captureLogs();
    answerWith(async () => {
      throw new TypeError('Failed to fetch');
    });

    assert.deepEqual(await sendContactMessage(message, ''), {
      sent: false,
      message: 'genericError',
      errors: {},
      offerEmail: true,
    });
    assert.equal(logs.length, 1);
  });

  it('sends nothing without the token', async () => {
    const logs = captureLogs();
    const request = answerWith(async () => Response.json({ success: true }));
    execute.mock.mockImplementationOnce(async () => {
      throw new Error('Blocked');
    });

    assert.equal((await sendContactMessage(message, '')).message, 'captchaUnavailable');
    assert.equal(request.mock.callCount(), 0);
    assert.equal(logs.length, 1);
  });
});
