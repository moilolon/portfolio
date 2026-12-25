import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { disclosures, draw, press, textIn, withId } from '../../lib/testing/components.ts';
import type { Experience } from '@/types/experience';

const { default: ExperienceCards } = await import('./ExperienceCards.tsx');

const job = (title: string): Experience => ({
  title,
  company: 'Acme',
  location: '',
  period: '2020',
  description: `Description of ${title}.`,
  highlights: [`Highlight of ${title}.`],
  technologies: [{ name: `Technology of ${title}`, color: '#000000' }],
});

describe('ExperienceCards', () => {
  const props = { experiences: [job('Analyst'), job('Engineer')] };
  const [analyst, engineer] = ['AnalystAcme2020', 'EngineerAcme2020'];
  const closed = [{ expanded: 'false', controls: null }];

  it('tells a screen reader which job is open, and where it is only while it is in the page', () => {
    const start = draw(ExperienceCards, props);
    assert.deepEqual(disclosures(start, analyst), closed);
    assert.deepEqual(disclosures(start, engineer), closed);

    const open = draw(ExperienceCards, props, [press(analyst), press(engineer)]);
    assert.deepEqual(disclosures(open, analyst), closed);
    const [{ expanded, controls }] = disclosures(open, engineer);
    assert.equal(expanded, 'true');
    // The whole job, and nothing else: not the button
    assert.deepEqual(
      withId(open, controls).map(textIn),
      ['Description of Engineer.Highlight of Engineer.Technology of Engineer'],
    );

    const again = draw(ExperienceCards, props, [press(engineer), press(engineer)]);
    assert.deepEqual(disclosures(again, engineer), closed);
  });
});
