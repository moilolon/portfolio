import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import type { ReactNode } from 'react';
import { returnedBy } from '../../lib/testing/pages.ts';
import { buttonsOf, disclosures, draw, elementsOf, press, textIn, withId } from '../../lib/testing/components.ts';

const { default: Navbar } = await import('./Navbar.tsx');

// The mobile menu, taken from the bar: it is not exported, and the rest of the bar needs a router
const { type } = elementsOf(returnedBy(Navbar, { contactEmail: 'me@example.com' }, 'en'))
  .find((element) => typeof element.type === 'function' && element.type.name === 'MobileMenu')!;
const MobileMenu = type as (props: object) => ReactNode;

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
    assert.deepEqual(withId(open, controls).map(textIn), ['TechnologiesExperienceProjectsTrainingAbout MeContact']);
    assert.deepEqual(buttonsOf(withId(open, controls)[0]).map(({ text }) => text), ['Contact']);

    assert.deepEqual(disclosures(menu(2), button), closed);
  });

  it('has the same id each time, so that the server and the browser agree', () => {
    assert.equal(menu(1), menu(1));
  });
});
