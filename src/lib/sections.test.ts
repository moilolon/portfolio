import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { hasGreyBackground, SECTIONS } from './sections.ts';

describe('hasGreyBackground', () => {
  it('alternates down the page, starting without it', () => {
    assert.deepEqual(SECTIONS.map(hasGreyBackground), SECTIONS.map((_, index) => [false, true][index % 2]));
  });
});

describe('SECTIONS', () => {
  it('names each section once', () => {
    assert.equal(new Set(SECTIONS).size, SECTIONS.length);
  });
});
