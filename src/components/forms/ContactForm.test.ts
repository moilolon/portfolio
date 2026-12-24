import '../../lib/testing/recaptcha.ts';
import assert from 'node:assert/strict';
import { afterEach, beforeEach, describe, it, mock } from 'node:test';
import { setImmediate } from 'node:timers/promises';
import { call, draw } from '../../lib/testing/components.ts';
import { CONTACT_LIMITS, type ContactField } from '../../lib/contact.ts';

const { default: ContactForm } = await import('./ContactForm.tsx');
const { default: Field } = await import('./Field.tsx');

const type = (field: ContactField, value: string) =>
  call('onChange', (element) => element.type === Field && element.props.field === field, value);
const fillHoneypot = call('onChange', ({ props }) => props.id === 'contact_reference', { target: { value: 'bot' } });
const send = call('onSubmit', (element) => element.type === 'form', { preventDefault: () => {} });

const filled = [
  type('name', '  Ada '),
  type('email', ' ADA@Example.com '),
  type('subject', 'Hello'),
  type('message', ' Hi there '),
];

const props = { contactEmail: 'owner@example.com' };
const errors = (html: string) => [...html.matchAll(/<p id="[^"]*"[^>]*>([^<]*)<\/p>/g)].map(([, text]) => text);
const button = (html: string) => html.match(/<button[^>]*>.*?<\/button>/)?.[0] ?? '';

// What the form does once the answer arrives does not reach the HTML, which is already drawn: here
// only the request and the closing of the window can be seen
describe('ContactForm', () => {
  const request = mock.fn<typeof fetch>();
  const answer = (status: number, body: unknown) =>
    request.mock.mockImplementation(async () => ({ status, json: async () => body }) as Response);

  beforeEach(() => {
    request.mock.resetCalls();
    answer(200, { success: true });
    mock.method(globalThis, 'fetch', request);
    mock.timers.enable({ apis: ['setTimeout'] });
  });
  afterEach(() => {
    mock.timers.reset();
    mock.restoreAll();
  });

  it('asks for the name, the email, the subject and the message', () => {
    const controls = [...draw(ContactForm, props).matchAll(/<(input|textarea) id="(\w+)"[^>]*>/g)];

    assert.deepEqual(controls.map(([, tag, id]) => `${tag} ${id}`), [
      'input name',
      'input email',
      'input subject',
      'textarea message',
      'input contact_reference',
    ]);
    assert.deepEqual(controls.map(([tag]) => tag.match(/ type="(\w+)"/)?.[1]), ['text', 'email', 'text', undefined, 'text']);
    assert.deepEqual(controls.map(([tag]) => tag.match(/ autocomplete="(\w+)"/i)?.[1]), ['name', 'email', 'off', undefined, 'off']);
  });

  it('has its fields in the order in which the first one to correct is looked for', () => {
    const fields = [...draw(ContactForm, props).matchAll(/<label for="(\w+)"/g)].map(([, field]) => field);

    assert.deepEqual(fields.slice(0, 4), Object.keys(CONTACT_LIMITS));
  });

  it('points at what is wrong and sends nothing', async () => {
    const html = draw(ContactForm, props, [type('email', 'ada'), send]);
    await setImmediate();

    assert.deepEqual(errors(html), [
      'Name is required',
      'Enter a valid email address',
      'Subject is required',
      'Message is required',
    ]);
    assert.match(button(html), /Send Message/);
    assert.equal(request.mock.callCount(), 0);
  });

  it('takes away the error of a field when it is corrected, and only that one', () => {
    const html = draw(ContactForm, props, [send, type('name', 'Ada')]);

    assert.deepEqual(errors(html), ['Email is required', 'Subject is required', 'Message is required']);
  });

  it('sends the clean message with the honeypot, and cannot be sent twice', async () => {
    const html = draw(ContactForm, props, [...filled, fillHoneypot, send]);
    await setImmediate();

    assert.match(button(html), /<button[^>]* disabled=""[^>]*>.*Sending\.\.\./);
    assert.deepEqual(request.mock.calls.map((made) => JSON.parse(String(made.arguments[1]?.body))), [{
      name: 'Ada',
      email: 'ada@example.com',
      subject: 'Hello',
      message: 'Hi there',
      contact_reference: 'bot',
      recaptchaToken: 'visitor-token',
    }]);
  });

  it('closes the window two seconds after the message is sent', async () => {
    const onSuccess = mock.fn();
    draw(ContactForm, { ...props, onSuccess }, [...filled, send]);
    await setImmediate();

    mock.timers.tick(1999);
    assert.equal(onSuccess.mock.callCount(), 0);
    mock.timers.tick(1);
    assert.equal(onSuccess.mock.callCount(), 1);
  });

  it('leaves the window open when the message is not sent', async () => {
    const onSuccess = mock.fn();
    answer(500, { error: 'internal' });
    draw(ContactForm, { ...props, onSuccess }, [...filled, send]);
    await setImmediate();

    assert.equal(request.mock.callCount(), 1);
    mock.timers.tick(10000);
    assert.equal(onSuccess.mock.callCount(), 0);
  });
});
