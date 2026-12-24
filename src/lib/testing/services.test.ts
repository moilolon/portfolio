import assert from 'node:assert/strict';
import { it, mock } from 'node:test';

process.env.RESEND_DEBUG = 'true';
const { captureLogs } = await import('./services.ts');

it('does not let the environment turn on the logs of the Resend client', () => {
  assert.equal(process.env.RESEND_DEBUG, undefined);
});

it('captures what the site writes, and not the warnings of Node', () => {
  const logs = captureLogs();
  console.error('(node:1234) [A_CODE] Warning: something of Node');
  console.error('Email error:', { status: 422 });
  mock.restoreAll();

  assert.deepEqual(logs.map(({ title }) => title), ['Email error:']);
});
