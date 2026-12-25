import { appendScript } from './testing/recaptcha.ts';
import assert from 'node:assert/strict';
import { it } from 'node:test';
import { loadRecaptcha } from './recaptcha.ts';

it('asks for the script again after one that fails, or that loads without reCAPTCHA', async () => {
  const { grecaptcha } = window;

  // What a content blocker leaves: an error, or an empty script
  appendScript.mock.mockImplementationOnce((script) => queueMicrotask(script.onerror), 0);
  appendScript.mock.mockImplementationOnce((script) => queueMicrotask(script.onload), 1);
  window.grecaptcha = undefined;
  await assert.rejects(loadRecaptcha('site-key'), /failed to load/);
  await assert.rejects(loadRecaptcha('site-key'), /failed to initialise/);

  window.grecaptcha = grecaptcha;
  assert.equal(await loadRecaptcha('site-key'), grecaptcha);
  await loadRecaptcha('site-key');
  assert.equal(appendScript.mock.callCount(), 3);
});
