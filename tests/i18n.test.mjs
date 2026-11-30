import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import ts from 'typescript';
import { GET } from '../api/locale.ts';
import { resolveLanguage } from '../src/i18n/language.ts';
import { localizedContent, localizePeriod } from '../src/i18n/content.ts';
import { koreanMessages } from '../src/i18n/ko.ts';

// Resolve explicit preferences before considering geographic or browser hints.
test('language links and saved choices override IP country', () => {
  assert.equal(resolveLanguage({ urlLanguage: 'en', storedLanguage: 'ko', country: 'KR' }), 'en');
  assert.equal(
    resolveLanguage({ storedLanguage: 'en', country: 'KR', browserLanguage: 'ko-KR' }),
    'en',
  );
  assert.equal(resolveLanguage({ storedLanguage: 'ko', country: 'US' }), 'ko');
});
test('known countries choose Korean only for Korea, independently of browser language', () => {
  assert.equal(resolveLanguage({ country: 'KR', browserLanguage: 'en-US' }), 'ko');
  assert.equal(resolveLanguage({ country: 'US', browserLanguage: 'ko-KR' }), 'en');
});
test('missing or invalid country detection falls back to browser language', () => {
  assert.equal(resolveLanguage({ country: null, browserLanguage: 'ko-KR' }), 'ko');
  assert.equal(resolveLanguage({ country: 'invalid', browserLanguage: 'en-US' }), 'en');
  assert.equal(
    resolveLanguage({ urlLanguage: 'de', storedLanguage: 'invalid', browserLanguage: 'fr-FR' }),
    'en',
  );
});
test('the country endpoint returns coarse country data and prevents shared caching', async () => {
  for (const country of ['KR', 'US', 'invalid', null]) {
    const headers = country
      ? { 'x-vercel-ip-country': country, 'x-forwarded-for': '192.0.2.1' }
      : {};
    const response = GET(new Request('https://portfolio.example/api/locale', { headers }));
    assert.deepEqual(await response.json(), {
      country: country === 'KR' || country === 'US' ? country : null,
    });
    assert.match(response.headers.get('Cache-Control'), /private, no-store/);
  }
});
test('both languages preserve project identities, assets, dates, and filter relationships', () => {
  const en = localizedContent('en'),
    ko = localizedContent('ko');
  assert.deepEqual(
    ko.projects.map((project) => project.id),
    en.projects.map((project) => project.id),
  );
  for (const [index, project] of ko.projects.entries()) {
    const original = en.projects[index];
    assert.deepEqual(project.tags, original.tags);
    assert.equal(project.url, original.url);
    assert.deepEqual(
      project.images.map((image) => image.src),
      original.images.map((image) => image.src),
    );
    assert.notEqual(project.intro, original.intro);
    assert.equal(project.contributions.length, original.contributions.length);
    for (const image of project.images) assert.match(image.alt, /[가-힣]/);
    assert.equal(project.years, localizePeriod(original.years, 'ko'));
  }
  assert.equal(ko.projects.find((project) => project.id === 'glotr').years, '2021.03 — 2022.04');
});
test('every literal UI translation key has a Korean catalog entry', () => {
  const files = [
    'App.tsx',
    'Portfolio.tsx',
    'Panels.tsx',
    'Resume.tsx',
    'World.tsx',
    'components/GoodStamp.tsx',
    'components/ProjectMap.tsx',
    'components/ProjectModule.tsx',
    'i18n/LanguageProvider.tsx',
  ];
  for (const file of files) {
    const source = ts.createSourceFile(
      file,
      readFileSync(new URL(`../src/${file}`, import.meta.url), 'utf8'),
      ts.ScriptTarget.Latest,
      true,
      ts.ScriptKind.TSX,
    );
    function inspect(node) {
      if (
        ts.isCallExpression(node) &&
        ts.isIdentifier(node.expression) &&
        node.expression.text === 't' &&
        node.arguments[0] &&
        ts.isStringLiteral(node.arguments[0])
      ) {
        assert.ok(
          koreanMessages[node.arguments[0].text],
          `${file}: missing Korean copy for ${node.arguments[0].text}`,
        );
      }
      ts.forEachChild(node, inspect);
    }
    inspect(source);
  }
});
