import { captureLogs, fakeServices } from '../testing/services.ts';
import assert from 'node:assert/strict';
import { beforeEach, describe, it, mock } from 'node:test';

const { resend } = await import('./client.ts');
const { sendContactNotification } = await import('./contact.ts');
const { buildContactEmail } = await import('./contact-email.ts');

const message = { name: 'Ada', email: 'ada@example.com', subject: 'Hello', message: '<b>Hi</b>' };

describe('sendContactNotification', () => {
  beforeEach(() => mock.restoreAll());

  it('sends me the email, and a reply to it answers the visitor', async () => {
    const calls = fakeServices();

    assert.equal(await sendContactNotification(message), true);
    assert.deepEqual(calls, [{
      request: 'POST /emails',
      body: {
        from: 'My Portfolio <portfolio@moilolon.com>',
        to: 'owner@example.com',
        reply_to: 'ada@example.com',
        ...buildContactEmail(message),
      },
    }]);
  });

  it('says it was not sent when Resend refuses it or cannot be reached', async () => {
    for (const email of [{ status: 422, body: { message: 'Invalid' } }, new Error('Unreachable')]) {
      fakeServices({ email });
      const logs = captureLogs();

      assert.equal(await sendContactNotification(message), false);
      assert.deepEqual(logs.map(({ title }) => title), ['Email error:']);
    }
  });

  it('logs only the summary when the client throws an error that quotes the visitor', async () => {
    mock.method(resend.emails, 'send', async () => {
      throw new TypeError(Object.values(message).join(', '));
    });
    const logs = captureLogs();

    assert.equal(await sendContactNotification(message), false);
    assert.deepEqual(logs.map(({ line }) => line), ['[ \'Email error:\', { name: \'TypeError\' } ]']);
  });

  it('leaves out a reply address that is not a single one', async () => {
    const addresses = [
      'a,b@evil.test',
      'a;b@evil.test',
      'Ada <ada@example.com>',
      '"a,b"@evil.test',
      'a b@evil.test',
      'ada@example.com\r\nBcc: b@evil.test',
      'ada@example.com, b@evil.test',
      '',
    ];

    for (const email of addresses) {
      const calls = fakeServices();

      assert.equal(await sendContactNotification({ ...message, email }), true);
      assert.ok(!('reply_to' in (calls[0].body as object)), email);
    }
  });
});
