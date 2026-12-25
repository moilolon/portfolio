import '../../../lib/testing/pages.ts';
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { createElement, type ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { blankPageThemeScript } from '../../../lib/theme.ts';

const { ServerInsertedHTMLContext } = await import('next/navigation.js');
const { default: UnknownPage } = await import('./page.tsx');

// Draws the page as the server does: what it asks to put in the empty page Next.js sends instead of
// it, and the error that makes Next.js send that page
function sent() {
  const asked: (() => ReactNode)[] = [];
  let error: unknown;
  try {
    renderToStaticMarkup(createElement(
      ServerInsertedHTMLContext.Provider,
      { value: (html) => asked.push(html) },
      createElement(UnknownPage),
    ));
  } catch (thrown) {
    error = thrown;
  }
  return { html: asked.map((html) => renderToStaticMarkup(html())), error };
}

describe('a path that is not a page', () => {
  it('is a 404', () => {
    assert.equal((sent().error as { digest?: string } | undefined)?.digest, 'NEXT_HTTP_ERROR_FALLBACK;404');
  });

  // The script of the layout does not run there: the layout is drawn in the browser
  it('has the theme in the empty page that is sent', () => {
    assert.deepEqual(sent().html, [`<script>${blankPageThemeScript}</script>`]);
  });
});
