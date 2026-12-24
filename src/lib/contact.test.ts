import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { CONTACT_LIMITS, readContactErrors, validateContact } from './contact.ts';

const valid = {
  name: 'Ada Lovelace',
  email: 'ada@example.com',
  subject: 'Hello',
  message: 'A message',
};

describe('validateContact', () => {
  it('accepts a complete message', () => {
    const result = validateContact(valid);

    assert.equal(result.valid, true);
    assert.deepEqual(result.errors, {});
    assert.deepEqual(result.data, valid);
  });

  it('requires every field', () => {
    const result = validateContact({});

    assert.equal(result.valid, false);
    assert.deepEqual(result.errors, {
      name: 'required',
      email: 'required',
      subject: 'required',
      message: 'required',
    });
  });

  it('treats values that are not text as missing', () => {
    const result = validateContact({ ...valid, name: { first: 'Ada' }, message: 42 });

    assert.deepEqual(result.errors, { name: 'required', message: 'required' });
  });

  it('does not fail on input that is not an object', () => {
    for (const input of [null, undefined, 'text', 7]) {
      assert.equal(validateContact(input).valid, false);
    }
  });

  it('rejects a field over its limit and accepts it at the limit', () => {
    const atLimit = 'a'.repeat(CONTACT_LIMITS.subject);

    assert.equal(validateContact({ ...valid, subject: atLimit }).valid, true);
    assert.deepEqual(validateContact({ ...valid, subject: `${atLimit}a` }).errors, { subject: 'tooLong' });
  });

  it('rejects an address that is not an email', () => {
    for (const email of ['ada', 'ada@', '@example.com', 'ada@example', 'ada lovelace@example.com']) {
      assert.deepEqual(validateContact({ ...valid, email }).errors, { email: 'invalidEmail' }, email);
    }
  });

  it('accepts the addresses people have', () => {
    const addresses = [
      'ada+portfolio@example.com',
      'ada.lovelace@mail.example.co.uk',
      'o\'neil@example.ie',
      'ada_l-1@my-site.dev',
      'ada@example.photography',
      'ada@xn--espaa-rta.example',
      'ñandú@españa.es',
      '用户@例子.公司',
      'πελάτης@παράδειγμα.ελ',
      'josé@example.com',
      'o´neil@example.com',
      'a@نامه\u200cای.com',
      'क्\u200dष@example.com',
      'jose\u0301@example.com',
      '1234@example.com',
      'a/b=c!#$%&*?^`{|}~@example.com',
      'a..b@example.com',
      `${'a'.repeat(242)}@example.com`,
    ];

    for (const email of addresses) {
      const { data, errors } = validateContact({ ...valid, email });

      assert.deepEqual(errors, {}, email);
      assert.equal(data.email, email);
    }
  });

  it('rejects what a mail program could read as another address, a name or a header', () => {
    const addresses = [
      // Several addresses
      'a,b@evil.test',
      'a;b@evil.test',
      'a@evil.test,b.test',
      'a@evil.test;b.test',
      'a:b@evil.test',
      'ada@example.com,b@evil.test',
      'ada@example.com b@evil.test',
      'ada@example.com\nb@evil.test',
      // A display name, a quoted name, a comment, an escape, an address between brackets
      'x<v@evil.test',
      'x>v@evil.test',
      '<ada@example.com>',
      'Ada <ada@example.com>',
      '"ada"@example.com',
      '"a,b"@evil.test',
      'ada(b)@example.com',
      'a(b@evil.test',
      'a)b@evil.test',
      'a[b@evil.test',
      'a]b@evil.test',
      'a\\b@evil.test',
      'ada@[127.0.0.1]',
      'mailto:ada@example.com',
      // A header, encoded text, characters nobody sees
      'ada@example.com\r\nBcc: b@evil.test',
      '=?utf-8?q?a=2cb?=@evil.test',
      'a\0b@evil.test',
      'a\u0085b@evil.test',
      'a\u200bb@evil.test',
      'a\u202eb@evil.test',
      'a\ud800b@evil.test',
      // The same signs in their wide and small forms, which some programs turn into the plain ones
      'a，b@evil.test',
      'a；b@evil.test',
      'a＜b@evil.test',
      'a<\u0338b@evil.test',
      'a﹐b@evil.test',
      'a＠b@evil.test',
    ];

    for (const email of addresses) {
      assert.deepEqual(validateContact({ ...valid, email }).errors, { email: 'invalidEmail' }, email);
    }
  });

  it('trims the fields and lowercases the email', () => {
    const { data } = validateContact({ ...valid, name: '  Ada  ', email: ' ADA@Example.COM ' });

    assert.equal(data.name, 'Ada');
    assert.equal(data.email, 'ada@example.com');
  });

  it('removes what cannot be seen at the ends of the email, and refuses it inside', () => {
    for (const hidden of ['\u200b', '\ufeff', '\u2060', '\u00ad', '\u200d', '\u202a', '\0', ' \u200b \u200e']) {
      const { data, errors } = validateContact({ ...valid, email: `${hidden}ada@example.com${hidden}` });

      assert.deepEqual(errors, {}, JSON.stringify(hidden));
      assert.equal(data.email, 'ada@example.com');
    }

    assert.deepEqual(validateContact({ ...valid, email: 'ada\u200b@example.com' }).errors, { email: 'invalidEmail' });
    assert.deepEqual(validateContact({ ...valid, email: ' \u200b ' }).errors, { email: 'required' });
  });

  it('keeps the single-line fields on one line', () => {
    const { data } = validateContact({ ...valid, subject: 'Hello\r\nBcc: someone@example.com' });

    assert.equal(data.subject, 'Hello Bcc: someone@example.com');
  });

  it('keeps the line breaks of the message, normalised', () => {
    const { data } = validateContact({ ...valid, message: 'One\r\nTwo\rThree\n' });

    assert.equal(data.message, 'One\nTwo\nThree');
  });
});

describe('readContactErrors', () => {
  it('keeps the known codes of the known fields', () => {
    assert.deepEqual(
      readContactErrors({ name: 'required', email: 'invalidEmail', subject: 'tooLong' }),
      { name: 'required', email: 'invalidEmail', subject: 'tooLong' },
    );
  });

  it('drops unknown fields and unknown codes', () => {
    assert.deepEqual(readContactErrors({ name: 'whatever', phone: 'required', message: 3 }), {});
  });

  it('does not fail on input that is not an object', () => {
    assert.deepEqual(readContactErrors(null), {});
    assert.deepEqual(readContactErrors('validation'), {});
  });
});
