import '../../lib/testing/modules.ts';
import assert from 'node:assert/strict';
import { readdirSync } from 'node:fs';
import { describe, it } from 'node:test';
import { createElement, type FunctionComponent } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';

const folders = readdirSync(new URL('./', import.meta.url), { withFileTypes: true })
  .filter((entry) => entry.isDirectory())
  .map(({ name }) => name);

describe('icons', () => {
  it('has each drawing once', async () => {
    const drawings = new Map<string, string>();
    for (const folder of folders) {
      const icons: Record<string, FunctionComponent> = await import(`./${folder}/index.ts`);
      for (const [name, Icon] of Object.entries(icons)) {
        const drawing = renderToStaticMarkup(createElement(Icon));
        assert.equal(drawings.get(drawing), undefined, `${folder}/${name} repeats another icon`);
        drawings.set(drawing, `${folder}/${name}`);
      }
    }
    assert.ok(drawings.size > 0);
  });
});
