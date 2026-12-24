import '../testing/modules.ts';
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

const { getExperiences } = await import('./experience.ts');
const { getProjects } = await import('./projects.ts');

describe('the technologies of a job or a project', () => {
  // The cards are client components: what is here goes to the browser
  it('carry their name and color, and nothing else', () => {
    const technologies = [...getExperiences('en'), ...getProjects('en')].flatMap((entry) => entry.technologies);
    assert.ok(technologies.length > 0);
    for (const technology of technologies) {
      assert.deepEqual(Object.keys(technology).sort(), ['color', 'name']);
    }
  });
});
