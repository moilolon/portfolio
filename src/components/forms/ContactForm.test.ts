import '../../lib/testing/recaptcha.ts';
import assert from 'node:assert/strict';
import { afterEach, beforeEach, describe, it, mock } from 'node:test';
import { setImmediate } from 'node:timers/promises';
import { call, classesOf, draw, elementsOf } from '../../lib/testing/components.ts';
import { CONTACT_LIMITS, type ContactField } from '../../lib/contact.ts';

const { default: ContactForm } = await import('./ContactForm.tsx');
const { default: Field } = await import('./Field.tsx');
const { default: FormFooter } = await import('./FormFooter.tsx');
const { default: Toast } = await import('../ui/Toast.tsx');
const { INITIAL_STATE, receiveOutcome, startSending } = await import('../../lib/contact-form-state.ts');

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
// only the request can be seen. The rest is in the tests of
// contact-form-state, contact-form-focus and contact-form-close
describe('ContactForm', () => {
  const request = mock.fn<typeof fetch>();
  const answer = (status: number, body: unknown) =>
    request.mock.mockImplementation(async () => ({ status, json: async () => body }) as Response);

  beforeEach(() => {
    request.mock.resetCalls();
    answer(200, { success: true });
    mock.method(globalThis, 'fetch', request);
  });
  afterEach(() => mock.restoreAll());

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

  it('lets its parts touch the edge of what scrolls below `sm`, and only there', () => {
    const { always, small } = classesOf(draw(ContactForm, props).match(/^<form [^>]*class="([^"]*)"/)?.[1]);

    assert.deepEqual(small, ['*:-scroll-my-2']);
    assert.deepEqual(always, ['space-y-6', 'max-w-md', 'mx-auto']);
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
});

// The answer itself does not reach the HTML, so the form starts here with the state it leaves
describe('ContactForm after an answer', () => {
  const start = { ...INITIAL_STATE };
  const tooMany = { sent: false, message: 'tooMany', errors: {}, offerEmail: true } as const;
  const wrongEmail = { sent: false, message: 'checkFields', errors: { email: 'invalidEmail' }, offerEmail: false } as const;

  type Drawn = Parameters<typeof elementsOf>[0];
  const partsIn = (drawn: Drawn, type: unknown) => elementsOf(drawn).filter((element) => element.type === type);
  const answered = (outcome: Parameters<typeof receiveOutcome>[1]) =>
    Object.assign(INITIAL_STATE, receiveOutcome(startSending(start), outcome));

  afterEach(() => Object.assign(INITIAL_STATE, start));

  it('hands the box its reason and the address, or asks to check the fields', () => {
    answered(tooMany);
    assert.match(draw(ContactForm, props), /Too many messages\..*mailto:owner@example\.com/);

    answered(wrongEmail);
    const html = draw(ContactForm, props);
    assert.match(html, /Please check the highlighted fields/);
    assert.doesNotMatch(html, /mailto:/);
  });

  it('says nothing of it below `sm` once the form refuses the next message', () => {
    for (const outcome of [tooMany, wrongEmail]) {
      answered(outcome);
      const html = draw(ContactForm, props, [send]);

      assert.match(html, /Name is required/);
      assert.doesNotMatch(html, /Too many messages|Please check the highlighted fields/);
      assert.equal((html.match(/role="alert"/g) ?? []).length, (html.match(/role="alert" class="max-sm:hidden /g) ?? []).length);
    }
  });

  it('draws one notice, new for each answer, until its time is over', () => {
    for (const [outcome, id, expected] of [
      [tooMany, 4, { message: 'Too many messages. Please try again in a minute.', type: 'error' }],
      [{ sent: true, message: 'success' }, 9, { message: 'Thank you for your message! I will get back to you soon.', type: 'success' }],
    ] as const) {
      answered(outcome);
      INITIAL_STATE.notice = { ...INITIAL_STATE.notice, id };
      const seen: Drawn[] = [];
      const look = (drawn: Drawn) => void seen.push(drawn);
      draw(ContactForm, props, [look, call('onClose', (element) => element.type === Toast), look]);

      const [first] = partsIn(seen[0], Toast);
      const { onClose, ...said } = first.props;
      assert.equal(typeof onClose, 'function');
      assert.deepEqual(said, expected);
      assert.match(String(first.key), new RegExp(`${id}$`));
      assert.deepEqual([partsIn(seen[1], Toast).length, partsIn(seen[1], FormFooter).length], [0, 1]);
    }
  });
});
