import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import type { ReactNode } from 'react';
import { returnedBy } from '../../lib/testing/pages.ts';
import { SECTIONS } from '../../lib/sections.ts';
import { attribute, buttonsOf, disclosures, draw, elementsOf, press, textIn, withId } from '../../lib/testing/components.ts';

const { default: Navbar } = await import('./Navbar.tsx');
const { default: { nav } } = await import('../../messages/en.json');

// The mobile menu, taken from the bar: it is not exported, and the rest of the bar needs a router
const bar = elementsOf(returnedBy(Navbar, { contactEmail: 'me@example.com' }, 'en'));
const { type } = bar.find((element) => typeof element.type === 'function' && element.type.name === 'MobileMenu')!;
const MobileMenu = type as (props: object) => ReactNode;

// Every section but the first, where the page starts
const linked = SECTIONS.filter((id) => id !== SECTIONS[0]);
const anchors = linked.map((id) => `#${id}`);

describe('the links of the bar', () => {
  it('are the sections of the page, by their name and in their order', () => {
    const links = bar.filter((element) => element.type === 'a').map(({ props }) => [props.href, props.children]);
    assert.deepEqual(links, linked.map((id) => [`#${id}`, nav[id]]));
  });
});

describe('the mobile menu', () => {
  // One name for both states, so without a verb: open, the button closes the menu
  const button = 'Main menu';
  const closed = [{ expanded: 'false', controls: null }];
  const menu = (presses: number) => draw(
    MobileMenu,
    { toggleRef: { current: null }, onContact: () => {} },
    Array.from({ length: presses }, () => press(button)),
  );

  it('tells a screen reader whether it is open, and where it is only while it is in the page', () => {
    assert.deepEqual(disclosures(menu(0), button), closed);

    const open = menu(1);
    const [{ expanded, controls }] = disclosures(open, button);
    assert.equal(expanded, 'true');
    // The whole menu, and not the button that opens it
    assert.deepEqual(withId(open, controls).map(textIn), [[...linked, 'contact' as const].map((id) => nav[id]).join('')]);
    assert.deepEqual(buttonsOf(withId(open, controls)[0]).map(({ text }) => text), ['Contact']);

    assert.deepEqual(disclosures(menu(2), button), closed);
  });

  it('links to the sections of the page, in their order', () => {
    const links = menu(1).match(/<a[^>]*>/g) ?? [];
    assert.deepEqual(links.map((tag) => attribute(tag, 'href')), anchors);
  });

  it('has the same id each time, so that the server and the browser agree', () => {
    assert.equal(menu(1), menu(1));
  });
});
