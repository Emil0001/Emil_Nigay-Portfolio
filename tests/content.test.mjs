import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { projects, projectSkills, projectNotes, isPanelId } from '../src/data.ts';

test('every project has a unique destination and its screenshots exist', () => {
  assert.equal(new Set(projects.map((project) => project.id)).size, projects.length);
  for (const project of projects) {
    assert.ok(isPanelId(project.id));
    assert.ok(project.images.length > 0, `${project.name} needs a cover image`);
    assert.ok(projectNotes[project.id], `${project.name} needs portfolio copy`);
    for (const image of project.images) {
      assert.ok(
        existsSync(new URL(`../public${image.src}`, import.meta.url)),
        `Missing screenshot: ${image.src}`,
      );
      assert.ok(image.alt.trim(), `${image.src} needs alternative text`);
    }
  }
  assert.equal(isPanelId('unknown-project'), false);
});

test('every skill filter resolves to real project destinations', () => {
  for (const skill of projectSkills) {
    assert.ok(skill.projects.length > 0, `${skill.name} must have matching work`);
    for (const id of skill.projects)
      assert.ok(
        projects.some((project) => project.id === id),
        `${skill.name} references missing ${id}`,
      );
  }
});
