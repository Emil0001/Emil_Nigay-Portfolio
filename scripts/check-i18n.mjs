import { launchBrowser, baseUrl } from './browser-test-utils.mjs';
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';

await mkdir('test-results', { recursive: true });
const browser = await launchBrowser();
const errors = [];
const context = await browser.newContext({
  viewport: { width: 1440, height: 1000 },
  locale: 'en-US',
});
const page = await context.newPage();
page.setDefaultTimeout(90000);
page.on('pageerror', (error) => errors.push(error.message));
let countryRequests = 0;
await page.route('**/api/locale', (route) => {
  countryRequests++;
  return route.fulfill({ json: { country: 'KR' } });
});
async function language(value) {
  await page.waitForFunction((value) => document.documentElement.lang === value, value);
}
async function switchHeader(value) {
  await page
    .locator('.bp-header-actions .language-switch')
    .getByRole('button', {
      name: value === 'en' ? 'View in English' : '한국어로 보기',
      exact: true,
    })
    .click();
  await language(value);
}
try {
  await page.goto(`${baseUrl}/?view=portfolio`, { waitUntil: 'networkidle' });
  await language('ko');
  await page.getByRole('heading', { name: '더 나은 경험을 만듭니다.', exact: true }).waitFor();
  assert.equal(await page.locator('.world-canvas-wrap').count(), 0);
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: 'test-results/korean-portfolio-desktop.png' });
  await page.locator('.bp-map-tools').getByRole('button', { name: 'GraphQL', exact: true }).click();
  assert.equal(await page.locator('.bp-project').count(), 1);
  await switchHeader('en');
  assert.equal(
    await page.locator('.bp-project').count(),
    1,
    'Switching language preserves the skill filter',
  );
  assert.match(await page.locator('#bp-title').getAttribute('aria-label'), /I make good things/);
  const lookupsBeforeReload = countryRequests;
  await page.reload({ waitUntil: 'networkidle' });
  await language('en');
  assert.equal(countryRequests, lookupsBeforeReload, 'Saved choices do not repeat country lookup');
  console.log(
    'Korean IP default, manual override, persistence, and preserved portfolio state passed.',
  );

  await page.goto(`${baseUrl}/?view=portfolio&lang=ko#fineteacher`, { waitUntil: 'networkidle' });
  await language('ko');
  await page.locator('.detail-dialog[open]').waitFor();
  await page.getByRole('button', { name: '화면 2 보기', exact: true }).click();
  const image = await page.locator('.browser-frame > img').getAttribute('src');
  await page
    .locator('.detail-dialog .language-switch')
    .getByRole('button', { name: 'View in English', exact: true })
    .click();
  await language('en');
  assert.equal(await page.locator('.detail-dialog').evaluate((el) => el.open), true);
  assert.equal(await page.locator('.browser-frame > img').getAttribute('src'), image);
  await page
    .locator('.detail-dialog .language-switch')
    .getByRole('button', { name: '한국어로 보기', exact: true })
    .click();
  await page.keyboard.press('Escape');
  for (const id of ['rinae', 'fineteacher', 'wiki', 'glotr']) {
    await page.locator(`.bp-node-${id}`).click();
    await page.locator('.detail-dialog[open]').waitFor();
    assert.equal(
      await page.locator('.close-button').evaluate((button) => {
        const icon = button.querySelector('svg');
        if (!icon) return false;
        const b = button.getBoundingClientRect(),
          i = icon.getBoundingClientRect();
        return (
          Math.abs(b.left + b.width / 2 - i.left - i.width / 2) < 0.5 &&
          Math.abs(b.top + b.height / 2 - i.top - i.height / 2) < 0.5
        );
      }),
      true,
      'The close icon stays centered independently of the text font',
    );
    assert.match(await page.locator('.project-intro').innerText(), /[가-힣]/);
    assert.match(await page.locator('.contributions').innerText(), /[가-힣]/);
    if (id === 'glotr')
      assert.match(await page.locator('.project-meta').innerText(), /2021.03.*2022.04/);
    await page.keyboard.press('Escape');
  }
  await page
    .locator('.bp-header nav')
    .getByRole('button', { name: '이력서', exact: false })
    .click();
  await page.getByRole('heading', { name: '에밀 니가이', exact: true }).waitFor();
  assert.match(await page.locator('.resume-content').innerText(), /2021.03.*2022.04/);
  await page.screenshot({ path: 'test-results/korean-resume.png' });
  await page.emulateMedia({ media: 'print' });
  assert.equal(await page.locator('.resume-content').isVisible(), true);
  assert.equal(await page.locator('.resume-actions').isVisible(), false);
  await page.emulateMedia({ media: 'screen' });
  await page.keyboard.press('Escape');
  console.log(
    'Korean case studies, gallery continuity, corrected employment dates, and printable résumé passed.',
  );

  for (const width of [390, 320]) {
    await page.setViewportSize({ width, height: 844 });
    await page.getByRole('button', { name: '포트폴리오 처음으로', exact: true }).click();
    await page.waitForFunction(() => document.querySelector('.portfolio').scrollTop < 5);
    await page.screenshot({ path: `test-results/korean-portfolio-${width}.png` });
    assert.equal(
      await page.locator('.portfolio').evaluate((el) => el.scrollWidth <= el.clientWidth + 1),
      true,
      `Korean portfolio must fit ${width}px`,
    );
    assert.equal(
      await page
        .locator('.bp-header-actions')
        .evaluate((el) => el.getBoundingClientRect().right <= innerWidth),
      true,
    );
  }

  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.getByRole('button', { name: '월드로 돌아가기', exact: true }).click();
  await page.locator('.world-canvas-wrap[data-ready="true"]').waitFor();
  await page.locator('.world-canvas-wrap > canvas').evaluate((el) => {
    el.dataset.languageIdentity = 'same-scene';
  });
  await page
    .locator('.game-header-right .language-switch')
    .getByRole('button', { name: 'View in English', exact: true })
    .click();
  await language('en');
  assert.equal(
    await page.locator('.world-canvas-wrap > canvas').getAttribute('data-language-identity'),
    'same-scene',
  );
  await page.getByRole('button', { name: 'Enter Rinae Korean', exact: true }).waitFor();
  await page
    .locator('.game-header-right .language-switch')
    .getByRole('button', { name: '한국어로 보기', exact: true })
    .click();
  await language('ko');
  await page.screenshot({ path: 'test-results/korean-world.png' });
  await page.getByRole('button', { name: '목적지 메뉴 열기', exact: true }).click();
  await page.locator('.destination-card').filter({ hasText: 'Glotr.uz' }).click();
  await page.getByRole('heading', { name: 'Glotr.uz.', exact: true }).waitFor();
  assert.equal(await page.locator('.world-canvas-wrap').getAttribute('data-room'), null);
  assert.equal(await page.locator('.world-canvas-wrap').getAttribute('data-traveling'), null);
  await page.locator('.next-project').click();
  await page.getByRole('heading', { name: 'Rinae Korean.', exact: true }).waitFor();
  await page.keyboard.press('Escape');
  console.log('Korean project-list and next-project quick browsing passed.');
  await page.getByRole('button', { name: 'Rinae Korean 입장', exact: true }).click();
  await page.locator('.world-canvas-wrap[data-room="rinae"]').waitFor();
  await page.locator('.detail-dialog[open]').waitFor();
  assert.match(await page.locator('.project-intro').innerText(), /[가-힣]/);
  await page.keyboard.press('Escape');
  await page.locator('.exit-label').click();
  await page.setViewportSize({ width: 390, height: 844 });
  await page.screenshot({ path: 'test-results/korean-world-mobile.png' });
  assert.equal(
    await page.locator('.game-header-right .language-switch').evaluate((el) => {
      const r = el.getBoundingClientRect();
      return r.left >= 0 && r.right <= innerWidth;
    }),
    true,
  );
  console.log(
    'Korean mobile layouts, 3D interface, room entry, and switching without scene recreation passed.',
  );

  for (const [country, locale, expected] of [
    ['US', 'ko-KR', 'en'],
    [null, 'ko-KR', 'ko'],
  ]) {
    const fallbackContext = await browser.newContext({ locale });
    const fallback = await fallbackContext.newPage();
    await fallback.route('**/api/locale', (route) => route.fulfill({ json: { country } }));
    await fallback.goto(`${baseUrl}/?view=portfolio`, { waitUntil: 'networkidle' });
    await fallback.waitForFunction(
      (expected) => document.documentElement.lang === expected,
      expected,
    );
    await fallbackContext.close();
  }

  const delayed = await browser.newContext({ locale: 'en-US' });
  const slow = await delayed.newPage();
  let release;
  const countryReady = new Promise((resolve) => {
    release = resolve;
  });
  await slow.route('**/api/locale', async (route) => {
    await countryReady;
    await route.fulfill({ json: { country: 'KR' } }).catch(() => {});
  });
  await slow.goto(`${baseUrl}/?view=portfolio`, { waitUntil: 'domcontentloaded' });
  await slow
    .locator('.bp-header-actions .language-switch')
    .getByRole('button', { name: 'View in English', exact: true })
    .click();
  release();
  await slow.waitForLoadState('networkidle');
  assert.equal(
    await slow.locator('html').getAttribute('lang'),
    'en',
    'Late country detection cannot override manual choice',
  );
  await delayed.close();
  assert.deepEqual(errors, []);
  console.log('Country/browser fallback, detection races, and zero browser errors passed.');
} catch (error) {
  console.error('Language test failed:', error);
  await page.screenshot({ path: 'test-results/i18n-failure.png' }).catch(() => {});
  throw error;
} finally {
  await browser.close();
}
