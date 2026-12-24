import './testing/modules.ts';
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import type { ContactApiError } from './contact.ts';

const { readContactAnswer, readContactInterruption } = await import('./contact-outcome.ts');

const generic = { sent: false, message: 'genericError', errors: {}, offerEmail: true };
const captchaFailed = { sent: false, message: 'captchaFailed', errors: {}, offerEmail: true };

// Each code of the API with the status it comes with. A new code does not compile without its line.
const CODES: Record<ContactApiError, { status: number; outcome: object }> = {
  invalid_request: { status: 400, outcome: generic },
  // Without fields, which the API always sends: there is nothing to point at
  validation: { status: 400, outcome: generic },
  recaptcha_required: { status: 400, outcome: captchaFailed },
  recaptcha_failed: { status: 400, outcome: captchaFailed },
  store_failed: { status: 500, outcome: generic },
  internal: { status: 500, outcome: generic },
};

describe('readContactAnswer', () => {
  it('takes any 2xx as sent, whatever the body says', () => {
    for (const [status, body] of [[200, { success: true }], [299, undefined], [200, { error: 'internal' }]] as const) {
      assert.deepEqual(readContactAnswer(status, body), { sent: true, message: 'success' });
    }
    for (const status of [199, 300, 304]) {
      assert.deepEqual(readContactAnswer(status, { success: true }), generic, `status ${status}`);
    }
  });

  for (const [error, { status, outcome }] of Object.entries(CODES)) {
    it(`knows the code ${error}`, () => {
      assert.deepEqual(readContactAnswer(status, { error }), outcome);
    });
  }

  it('points at the fields to correct, and only at the ones it knows', () => {
    const fields = { email: 'invalidEmail', name: 'whatever', phone: 'required' };

    assert.deepEqual(readContactAnswer(400, { error: 'validation', fields }), {
      sent: false,
      message: 'checkFields',
      errors: { email: 'invalidEmail' },
      offerEmail: false,
    });
  });

  it('offers the email when it knows none of the fields to correct', () => {
    assert.deepEqual(readContactAnswer(400, { error: 'validation', fields: { phone: 'required' } }), generic);
  });

  it('points at no field when the answer is about something else', () => {
    assert.deepEqual(readContactAnswer(500, { error: 'internal', fields: { email: 'invalidEmail' } }), generic);
  });

  it('asks to wait when the firewall limits the requests, with or without a body', () => {
    const tooMany = { sent: false, message: 'tooMany', errors: {}, offerEmail: true };

    assert.deepEqual(readContactAnswer(429), tooMany);
    assert.deepEqual(readContactAnswer(429, { error: 'validation' }), tooMany);
  });

  it('answers the generic error when the body is not the expected one', () => {
    const bodies = [undefined, null, 'text', 7, [], {}, { error: null }, { error: 'new_code' }, { error: 'toString' }, { error: ['validation'] }, { error: { code: 'validation' } }];

    for (const body of bodies) {
      assert.deepEqual(readContactAnswer(500, body), generic, JSON.stringify(body));
    }
  });
});

describe('readContactInterruption', () => {
  it('says that the anti-spam check could not load, and offers the email', () => {
    assert.deepEqual(readContactInterruption('captcha'), { ...generic, message: 'captchaUnavailable' });
  });

  it('answers the generic error when the network fails, and offers the email', () => {
    assert.deepEqual(readContactInterruption('network'), generic);
  });
});
