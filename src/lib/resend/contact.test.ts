import { captureLogs, fakeServices } from '../testing/services.ts';
import assert from 'node:assert/strict';
import { beforeEach, describe, it, mock } from 'node:test';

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
});
