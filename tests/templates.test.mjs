import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { templates, groups } from '../demo/templates.mjs';
import { templates as legacy } from '../demo/staff.mjs';

const page = readFileSync(new URL('../blueprints/ROLES.md', import.meta.url), 'utf8');

test('The published templates and the app say the same thing', () => {
  for (const [id, t] of Object.entries(templates)) {
    const block = '**' + t.name + '** (`' + id + '`)\n\n' + t.questions.map(q => '- ' + q).join('\n') + (t.limit ? '\n\nAlways: ' + t.limit : '');
    assert(page.includes(block), id);
    if (id === 'custom') continue;
    assert(page.includes('| ' + id + ' |'), id + ' is missing from the catalog');
    assert(Object.hasOwn(groups, t.group) && t.about && t.limit, id);
  }
});

test('Questions still line up with answers saved by the earlier version', () => {
  for (const [name, id] of [['Chief of staff', 'chief-of-staff'], ['Trainer', 'fitness-coach'], ['Calendar assistant', 'calendar-assistant'], ['Custom role', 'custom']])
    assert.deepEqual(templates[id].questions, legacy[name]);
});
