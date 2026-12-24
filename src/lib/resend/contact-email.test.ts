import '../testing/services.ts';
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

const { buildContactEmail, escapeHtml } = await import('./contact-email.ts');

const message = {
  name: 'Ada Lovelace',
  email: 'ada@example.com',
  subject: 'A question',
  message: 'Hi there\n\nBye',
};

describe('escapeHtml', () => {
  it('escapes each character that means something in HTML, everywhere it appears', () => {
    const cases = [['&', '&amp;'], ['<', '&lt;'], ['>', '&gt;'], ['"', '&quot;'], ['\'', '&#39;']];

    for (const [character, escaped] of cases) {
      assert.equal(escapeHtml(`a${character}b${character}`), `a${escaped}b${escaped}`);
    }
  });

  it('escapes once: what was already escaped is shown as it was written', () => {
    assert.equal(escapeHtml('&lt;b&gt; <b>'), '&amp;lt;b&amp;gt; &lt;b&gt;');
  });

  it('leaves the rest alone', () => {
    assert.equal(escapeHtml('Añado: 50 € (100 %)\n😀'), 'Añado: 50 € (100 %)\n😀');
  });
});

describe('buildContactEmail', () => {
  it('writes the subject, the text and the HTML', () => {
    assert.deepEqual(buildContactEmail(message), {
      subject: 'New Contact Message: A question',
      text: 'New Contact Message\n\nName: Ada Lovelace\nEmail: ada@example.com\nSubject: A question\n\n'
        + 'Hi there\n\nBye\n',
      html: `
        <h2>New Contact Message</h2>
        <p><strong>Name:</strong> Ada Lovelace</p>
        <p><strong>Email:</strong> ada@example.com</p>
        <p><strong>Subject:</strong> A question</p>
        <p><strong>Message:</strong></p>
        <p style="white-space: pre-wrap;">Hi there

Bye</p>
      `,
    });
  });

  it('escapes every field in the HTML, and leaves the subject and the text as written', () => {
    const attack = '<img src="x" onerror=\'alert(1)\'> & co';
    const escaped = '&lt;img src=&quot;x&quot; onerror=&#39;alert(1)&#39;&gt; &amp; co';

    for (const field of ['name', 'email', 'subject', 'message'] as const) {
      const { subject, text, html } = buildContactEmail({ ...message, [field]: attack });

      assert.ok(html.includes(escaped), `${field} is not in the HTML`);
      assert.ok(!html.includes('<img'), `${field} is not escaped`);
      assert.ok(text.includes(attack), `${field} is not in the text`);
      assert.equal(subject, `New Contact Message: ${field === 'subject' ? attack : message.subject}`);
    }
  });

  it('keeps a long message whole', () => {
    const { text, html } = buildContactEmail({ ...message, message: '<'.repeat(5000) });

    assert.ok(html.includes(`>${'&lt;'.repeat(5000)}</p>`));
    assert.ok(text.endsWith(`\n\n${'<'.repeat(5000)}\n`));
  });
});
