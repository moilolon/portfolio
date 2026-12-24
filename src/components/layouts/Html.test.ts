import '../../lib/testing/modules.ts';
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

const { default: Html } = await import('./Html.tsx');

// What it writes in <html> is tested with the layout, in src/app/[locale]/page.test.ts
describe('Html', () => {
  it('lets React find a theme that the server did not send', () => {
    assert.equal(Html({ lang: 'en', children: null }).props.suppressHydrationWarning, true);
  });
});
