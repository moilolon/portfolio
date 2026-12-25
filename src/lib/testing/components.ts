import { NextIntlClientProvider } from 'next-intl';
import { Children, createElement, isValidElement, useState, type ReactElement, type ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import './modules.ts';

const { default: messages } = await import('@/messages/en.json');

// Only for the tests: draws a component to HTML, in English, without a browser.
// Load the component with `await import()`, after importing this module.

type Element = ReactElement<Record<string, unknown> & { children?: ReactNode }>;

// Something a visitor does, given what the component has just returned
type Step = (drawn: ReactNode) => void;

// The HTML after some steps. There is no page to click on: each step calls a handler of what the
// component returned while it is still being drawn, and React draws it again with the new state,
// as with any state set while rendering. It reaches the state of the component itself, not that
// of the components inside it, and it does not run effects.
export function draw<Props>(component: (props: Props) => ReactNode, props: Props, steps: Step[] = []): string {
  function Visited() {
    const [done, setDone] = useState(0);
    const drawn = component(props);
    if (done < steps.length) {
      steps[done](drawn);
      setDone(done + 1);
    }
    return drawn;
  }
  const page = { locale: 'en' as const, messages, timeZone: 'UTC', children: createElement(Visited) };
  return renderToStaticMarkup(createElement(NextIntlClientProvider, page));
}

const isElement = (node: ReactNode): node is Element => isValidElement(node);

// Every element returned, at any depth, without entering the components among them
export const elementsOf = (node: ReactNode): Element[] => Children.toArray(node).filter(isElement)
  .flatMap((element) => [element, ...elementsOf(element.props.children)]);

// The classes that an element has at every width, and those that it has below `sm` only
export function classesOf(className: unknown) {
  const [prefix, all] = ['max-sm:', String(className).split(' ')];
  return {
    always: all.filter((name) => !name.startsWith(prefix)),
    small: all.filter((name) => name.startsWith(prefix)).map((name) => name.slice(prefix.length)),
  };
}

const textOf = (node: ReactNode): string => Children.toArray(node)
  .map((child) => (isElement(child) ? textOf(child.props.children) : String(child)))
  .join('');

// Calls a prop of the only element that matches, with what it expects to receive: none, or more
// than one, is an error
export function call(prop: string, matches: (element: Element) => boolean, ...received: unknown[]): Step {
  return (drawn) => {
    const found = elementsOf(drawn).filter(matches);
    if (found.length !== 1) {
      throw new Error(`Expected one element to call ${prop} on, found ${found.length}`);
    }
    (found[0].props[prop] as (...values: unknown[]) => void)(...received);
  };
}

// Presses the button with that text
export const press = (text: string): Step =>
  call('onClick', ({ type, props }) => type === 'button' && textOf(props.children) === text);

// The value of an attribute in an opening tag, or null when the tag does not have it
export const attribute = (tag: string, name: string) => tag.match(new RegExp(` ${name}="([^"]*)"`))?.[1] ?? null;

// What a piece of HTML says, without its tags
export const textIn = (html: string) => html.replace(/<[^>]*>/g, '');

// Every button of the HTML: its opening tag and its text
export const buttonsOf = (html: string) =>
  [...html.matchAll(/(<button[^>]*>)(.*?)<\/button>/g)].map(([, tag, inside]) => ({ tag, text: textIn(inside) }));

// What each button with that text tells a screen reader of what it opens
export const disclosures = (html: string, text: string) => buttonsOf(html)
  .filter((button) => button.text === text)
  .map(({ tag }) => ({ expanded: attribute(tag, 'aria-expanded'), controls: attribute(tag, 'aria-controls') }));

// The HTML of the element that starts there, up to its own closing tag
function elementAt(html: string, start: number, name: string): string {
  let depth = 0;
  for (const { 0: tag, index } of html.slice(start).matchAll(new RegExp(`</?${name}(?=[ >])[^>]*>`, 'g'))) {
    depth += tag.startsWith('</') ? -1 : 1;
    if (depth === 0) {
      return html.slice(start, start + index + tag.length);
    }
  }
  throw new Error(`The <${name}> is not closed`);
}

// The HTML of each element with that id
export const withId = (html: string, id: string | null) =>
  [...html.matchAll(/<([a-z][a-z0-9]*)[^>]* id="([^"]*)"[^>]*>/g)]
    .filter(([, , found]) => found === id)
    .map(({ 1: name, index }) => elementAt(html, index, name));
