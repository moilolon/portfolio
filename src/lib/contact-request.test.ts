import { captureLogs } from './testing/services.ts';
import assert from 'node:assert/strict';
import { beforeEach, describe, it, mock } from 'node:test';
import { setImmediate } from 'node:timers/promises';

process.env.NEXT_PUBLIC_RECAPTCHA_SITE_KEY = 'site-key';
const { prepareContactRequest, sendContactMessage } = await import('./contact-request.ts');

const message = { name: 'Ada', email: 'ada@example.com', subject: 'Hello', message: 'Hi there' };

interface Script {
  src: string;
  onload: () => void;
  onerror: () => void;
}

// The part of the browser that loads the script of reCAPTCHA, which here answers at once
const appendScript = mock.fn((script: Script) => script.onload());
const execute = mock.fn(async (): Promise<string> => 'visitor-token');
Object.assign(globalThis, {
  window: { grecaptcha: { ready: (callback: () => void) => callback(), execute } },
  document: {
    createElement: () => ({}),
    head: { appendChild: appendScript },
  },
});

const answerWith = (answer: () => Promise<Response>) => mock.method(globalThis, 'fetch', answer);

// First, because a script that has loaded is kept for every request after it
describe('prepareContactRequest', () => {
  beforeEach(() => {
    mock.restoreAll();
    appendScript.mock.resetCalls();
  });

  it('logs a script that cannot load, and lets the next request try again', async () => {
    const logs = captureLogs();
    appendScript.mock.mockImplementationOnce((script) => queueMicrotask(script.onerror));

    prepareContactRequest();
    await setImmediate();

    assert.equal(logs.length, 1);
    assert.match(logs[0].line, /reCAPTCHA failed to load/);
  });

  it('loads the script ahead, so that sending does not wait for it', async () => {
    answerWith(async () => Response.json({ success: true }));

    prepareContactRequest();
    assert.deepEqual(appendScript.mock.calls.map((call) => call.arguments[0].src), [
      'https://www.google.com/recaptcha/api.js?render=site-key',
    ]);

    await sendContactMessage(message, '');
    assert.equal(appendScript.mock.callCount(), 1);
  });
});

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
