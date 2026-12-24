import { captureLogs, fakeServices } from '../testing/services.ts';
import assert from 'node:assert/strict';
import { beforeEach, describe, it, mock } from 'node:test';
import type { RecaptchaVerdict } from './verify.ts';

const { isAcceptedVisitor, verifyRecaptcha } = await import('./verify.ts');

const verdict = { success: true, action: 'contact', score: 0.9 };

describe('isAcceptedVisitor', () => {
  it('accepts a score of 0.5 or more', () => {
    for (const score of [0.5, 0.51, 1]) {
      assert.equal(isAcceptedVisitor({ ...verdict, score }), true, `score ${score}`);
    }
  });

  it('turns away a lower score', () => {
    for (const score of [0.499, 0.1, 0]) {
      assert.equal(isAcceptedVisitor({ ...verdict, score }), false, `score ${score}`);
    }
  });

  it('turns away a token of another action', () => {
    for (const action of ['login', 'Contact', '']) {
      assert.equal(isAcceptedVisitor({ ...verdict, action }), false, `action "${action}"`);
    }
  });

  it('turns away a token Google does not validate, whatever else it says', () => {
    assert.equal(isAcceptedVisitor({ ...verdict, success: false }), false);
  });

  it('turns away a verdict without its action or its score', () => {
    assert.equal(isAcceptedVisitor({ success: true, score: 0.9 }), false);
    assert.equal(isAcceptedVisitor({ success: true, action: 'contact' }), false);
  });

  it('turns away a score that is not a finite number', () => {
    for (const score of ['0.9', 'abc', '', null, undefined, true, [0.9], {}, NaN, Infinity]) {
      const odd = { ...verdict, score } as unknown as RecaptchaVerdict;

      assert.equal(isAcceptedVisitor(odd), false, `score ${JSON.stringify(score)} (${typeof score})`);
    }
  });

  it('turns away a success that is not exactly true', () => {
    for (const success of ['true', 'false', 1, {}, [], null, undefined]) {
      const odd = { ...verdict, success } as unknown as RecaptchaVerdict;

      assert.equal(isAcceptedVisitor(odd), false, `success ${JSON.stringify(success)}`);
    }
  });
});

describe('verifyRecaptcha', () => {
  beforeEach(() => mock.restoreAll());

  it('sends the secret and the token to Google as a form, over HTTPS', async () => {
    const fetchMock = mock.method(globalThis, 'fetch', async () => Response.json(verdict));

    assert.equal(await verifyRecaptcha('a&b=c'), true);
    assert.equal(fetchMock.mock.callCount(), 1);

    const [input, init] = fetchMock.mock.calls[0].arguments as unknown as Parameters<typeof fetch>;
    const request = new Request(input, init);

    assert.equal(request.url, 'https://www.google.com/recaptcha/api/siteverify');
    assert.equal(request.method, 'POST');
    assert.match(request.headers.get('content-type') ?? '', /^application\/x-www-form-urlencoded\b/);
    assert.equal(await request.text(), 'secret=placeholder&response=a%26b%3Dc');
  });

  it('logs nothing of the error codes when they are not a list', async () => {
    for (const codes of ['visitor-token', { code: 'visitor-token' }, 7, null]) {
      fakeServices({ verify: { body: { 'success': false, 'error-codes': codes } } });
      const logs = captureLogs();

      assert.equal(await verifyRecaptcha('visitor-token'), false);
      assert.deepEqual(logs.map(({ line }) => line), ['[ \'reCAPTCHA verification failed:\', \'no error codes\' ]']);
    }
  });

  it('logs why a visitor was turned away, and never the token', async () => {
    const cases = [
      { body: { 'success': false, 'error-codes': ['bad-request'] }, reasons: ['bad-request'] },
      { body: { ...verdict, action: 'login' }, reasons: ['isContactAction: false', 'score: 0.9'] },
      { body: { ...verdict, score: '0.9' }, reasons: ['isContactAction: true', 'score: \'string\''] },
      { body: { 'success': false, 'error-codes': ['new-code'] }, reasons: ['unlisted'] },
      { body: { ...verdict, score: 0.4 }, reasons: ['isContactAction: true', 'score: 0.4'] },
    ];

    for (const { body, reasons } of cases) {
      fakeServices({ verify: { body } });
      const logs = captureLogs();

      assert.equal(await verifyRecaptcha('visitor-token'), false);
      assert.equal(logs.length, 1);
      for (const reason of reasons) {
        assert.ok(logs[0].line.includes(reason), `${reason} is not in the log: ${logs[0].line}`);
      }
      assert.ok(!logs[0].line.includes('visitor-token'), logs[0].line);
    }
  });
});
