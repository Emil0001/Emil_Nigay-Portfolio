import { launchBrowser, baseUrl } from './browser-test-utils.mjs';
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';

await mkdir('test-results', { recursive: true });
const browser = await launchBrowser();
const page = await browser.newPage({ locale: 'en-US', viewport: { width: 1440, height: 1000 } });
page.setDefaultTimeout(90000);
const errors = [],
  requests = [];
page.on('pageerror', (e) => errors.push(e.message));
page.on('request', (req) => requests.push(req.url()));
try {
  await page.goto(`${baseUrl}/?view=portfolio`, { waitUntil: 'networkidle' });
  await page.getByRole('heading', { name: 'I make good things.' }).waitFor();
  assert.equal(await page.locator('canvas').count(), 0);
  assert.ok(
    !requests.some((url) => /\/src\/World\.tsx|\/deps\/three/.test(url)),
    'Direct portfolio view must not load the 3D engine',
  );
  assert.equal(await page.locator('.bp-project').count(), 4);
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: 'test-results/portfolio-desktop.png' });
  console.log('Direct portfolio view renders without WebGL or a Three.js download.');
  await page.locator('.bp-node-rinae').hover();
  assert.equal(await page.locator('.bp-wires path.active').count(), 1);
  await page.locator('.bp-live-preview strong').filter({ hasText: 'Rinae Korean' }).waitFor();
  await page.getByRole('button', { name: 'Preview Rinae Korean case study', exact: true }).click();
  await page.getByRole('heading', { name: 'Rinae Korean.', exact: true }).waitFor();
  await page.keyboard.press('Escape');
  assert.equal(
    await page.evaluate(() => document.activeElement?.classList.contains('bp-live-preview')),
    true,
    'Closing a preview case study must restore keyboard focus',
  );
  await page.locator('.bp-map-tools').getByRole('button', { name: 'GraphQL', exact: true }).click();
  assert.equal(await page.locator('.bp-wires path.connected').count(), 1);
  assert.equal(await page.locator('.bp-node-fineteacher').getAttribute('data-related'), 'true');
  assert.equal(await page.locator('.bp-project').count(), 1);
  await page.locator('.bp-map-tools').getByRole('button', { name: 'GraphQL', exact: true }).click();
  assert.equal(await page.locator('.bp-project').count(), 4);
  await page.getByRole('button', { name: 'Make something good', exact: true }).click();
  await page.locator('.bp-confetti').waitFor({ state: 'attached' });
  await page.locator('.bp-confetti').evaluate((el) => {
    el.dataset.burstIdentity = 'original';
  });
  await page
    .getByRole('button', { name: 'Make something good', exact: true })
    .evaluate((button) => {
      for (let i = 0; i < 12; i++) button.click();
    });
  assert.equal(await page.locator('.bp-confetti').count(), 1);
  assert.equal(
    await page.locator('.bp-confetti').getAttribute('data-burst-identity'),
    'original',
    'Repeat clicks must preserve the running effect',
  );
  await page.waitForTimeout(180);
  await page.screenshot({ path: 'test-results/portfolio-stamp-burst.png' });
  await page.waitForFunction(() => !document.querySelector('.bp-confetti'));
  await page.getByRole('button', { name: 'Make something good', exact: true }).focus();
  await page.keyboard.press('Enter');
  await page.locator('.bp-confetti').waitFor({ state: 'attached' });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.locator('.bp-confetti').waitFor({ state: 'detached' });
  assert.equal(
    await page.locator('.bp-stamp').evaluate((el) => el.style.getPropertyValue('--stamp-press')),
    '',
  );
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  console.log(
    'Live previews, focus restoration, skill-map connections, rapid stamp clicks, keyboard activation, and live reduced-motion changes work.',
  );

  await page.locator('.bp-node-rinae').focus();
  await page.keyboard.press('Enter');
  await page.getByRole('heading', { name: 'Rinae Korean.', exact: true }).waitFor();
  await page.keyboard.press('Escape');
  console.log('Connected project map, highlighted connections, and keyboard activation work.');

  await page.getByRole('button', { name: 'Follow the work', exact: true }).click();
  await page.waitForTimeout(500);
  await page.screenshot({ path: 'test-results/portfolio-work.png' });
  await page
    .locator('.bp-skill-filters button')
    .filter({ hasText: /^GraphQL/ })
    .click();
  assert.equal(await page.locator('.bp-project').count(), 1);
  assert.match(await page.locator('.bp-project h3').innerText(), /FineTeacher/);
  await page
    .locator('.bp-skill-filters button')
    .filter({ hasText: /^Vue\.js/ })
    .click();
  assert.equal(await page.locator('.bp-project').count(), 1);
  assert.match(await page.locator('.bp-project h3').innerText(), /Wiki Security/);
  await page.getByRole('button', { name: 'Clear filter', exact: false }).click();
  assert.equal(await page.locator('.bp-project').count(), 4);
  for (const [id, name] of [
    ['rinae', 'Rinae Korean'],
    ['fineteacher', 'FineTeacher'],
    ['wiki', 'Wiki Security'],
    ['glotr', 'Glotr.uz'],
  ]) {
    await page.locator(`.bp-project-${id} .bp-project-bottom button`).click();
    await page.getByRole('heading', { name: name + '.', exact: true }).waitFor();
    assert.equal(new URL(page.url()).searchParams.get('view'), 'portfolio');
    if (id !== 'rinae')
      await page.getByRole('button', { name: 'View screenshot 2', exact: true }).click();
    await page.keyboard.press('Escape');
    assert.equal(await page.locator('.detail-dialog').evaluate((el) => el.open), false);
  }
  console.log('Skill filters and all four shared project case studies work.');
  const fineImage = page.locator('.bp-project-fineteacher .bp-project-image img');
  const firstImage = await fineImage.getAttribute('src');
  await page.getByRole('button', { name: 'Next FineTeacher screenshot', exact: true }).click();
  assert.notEqual(await fineImage.getAttribute('src'), firstImage);
  await page.getByRole('button', { name: 'Previous FineTeacher screenshot', exact: true }).click();
  assert.equal(await fineImage.getAttribute('src'), firstImage);
  await page.locator('.bp-project-fineteacher .bp-project-image').focus();
  await page.keyboard.press('ArrowRight');
  assert.notEqual(await fineImage.getAttribute('src'), firstImage);
  assert.equal(await page.locator('.detail-dialog').evaluate((el) => el.open), false);
  await page.locator('.bp-project-fineteacher .bp-project-image').hover();
  assert.equal(await page.locator('.bp-project-fineteacher .bp-floating-cursor').isVisible(), true);
  assert.ok(
    await page
      .locator('.portfolio')
      .evaluate((el) => Number(el.style.getPropertyValue('--read-progress')) > 0),
  );
  console.log(
    'Inline screenshot galleries, keyboard gallery controls, image cursor, and reading progress work.',
  );

  await page.locator('.bp-node-rinae').click();
  await page.getByRole('heading', { name: 'Rinae Korean.', exact: true }).waitFor();
  await page.locator('.next-project').click();
  await page.getByRole('heading', { name: 'FineTeacher.', exact: true }).waitFor();
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'Résumé', exact: false }).first().click();
  await page.getByRole('heading', { name: 'Emil Nigay', exact: true }).waitFor();
  await page.screenshot({ path: 'test-results/portfolio-resume.png' });
  await page.emulateMedia({ media: 'print' });
  assert.equal(
    await page.locator('.portfolio').evaluate((el) => getComputedStyle(el).display),
    'none',
  );
  assert.equal(await page.locator('.resume-content').isVisible(), true);
  assert.equal(await page.locator('.resume-actions').isVisible(), false);
  await page.emulateMedia({ media: 'screen' });
  await page.keyboard.press('Escape');
  await page.context().grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.getByRole('button', { name: 'Copy email address', exact: true }).click();
  assert.equal(await page.evaluate(() => navigator.clipboard.readText()), 'emil.nigay@gmail.com');
  console.log(
    'Project links, next-project navigation, résumé print layout, and email copying work.',
  );
  await page.evaluate(() => {
    Object.defineProperty(navigator.clipboard, 'writeText', {
      configurable: true,
      value: async () => {
        throw new Error('Clipboard denied in regression test');
      },
    });
  });
  await page.locator('.bp-contact-actions button').click();
  await page.waitForFunction(() =>
    document.querySelector('.bp-copy-status')?.textContent.includes('Please select and copy'),
  );
  assert.equal(await page.locator('.bp-contact-actions button').innerText(), 'Copy email address');
  assert.match(await page.locator('.bp-copy-status').innerText(), /Please select and copy/);
  await page.evaluate(() => {
    delete navigator.clipboard.writeText;
  });
  await page
    .locator('#bp-about')
    .evaluate((el) => el.scrollIntoView({ behavior: 'instant', block: 'start' }));
  await page.waitForFunction(
    () =>
      document.querySelector('.bp-header nav button[aria-current="location"]')?.textContent ===
      'about',
  );
  await page
    .locator('#bp-work')
    .evaluate((el) => el.scrollIntoView({ behavior: 'instant', block: 'start' }));
  await page.waitForFunction(
    () =>
      document.querySelector('.bp-header nav button[aria-current="location"]')?.textContent ===
      'Selected work',
  );

  for (const width of [390, 320]) {
    await page.setViewportSize({ width, height: 844 });
    await page.getByRole('button', { name: 'Portfolio overview', exact: true }).click();
    await page.waitForFunction(() => document.querySelector('.portfolio').scrollTop < 5);
    await page.screenshot({ path: `test-results/portfolio-mobile-${width}.png` });
    assert.ok(
      await page.locator('.portfolio').evaluate((el) => el.scrollWidth <= el.clientWidth + 1),
      `No horizontal overflow at ${width}px: ` +
        JSON.stringify(
          await page.evaluate(() =>
            [...document.querySelectorAll('.portfolio *')]
              .filter((el) => el.getBoundingClientRect().right > innerWidth + 2)
              .map((el) => ({
                class: el.className,
                right: Math.round(el.getBoundingClientRect().right),
              }))
              .slice(0, 12),
          ),
        ),
    );
    await page
      .locator('.bp-header nav')
      .getByRole('button', { name: 'Selected work', exact: true })
      .click();
    await page.waitForTimeout(400);
    await page.screenshot({ path: `test-results/portfolio-mobile-work-${width}.png` });
    await page.getByRole('button', { name: 'View Rinae Korean case study', exact: true }).click();
    await page.getByRole('heading', { name: 'Rinae Korean.', exact: true }).waitFor();
    await page.keyboard.press('Escape');
  }
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.getByRole('button', { name: 'Back to world', exact: false }).click();
  await page.locator('.world-canvas-wrap[data-ready=true]').waitFor();
  assert.equal(await page.locator('.portfolio').count(), 0);
  await page.screenshot({ path: 'test-results/world-with-portfolio-link.png' });
  await page.getByRole('link', { name: 'View portfolio', exact: true }).click();
  await page.locator('.portfolio').waitFor();
  assert.equal(await page.locator('.world-view').isVisible(), false);
  await page.goBack();
  await page.locator('.world-view').waitFor();
  await page.goForward();
  await page.locator('.portfolio').waitFor();
  console.log('Mobile layout, world switching, and browser Back/Forward work.');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.reload({ waitUntil: 'networkidle' });
  await page.getByRole('heading', { name: 'I make good things.' }).waitFor();
  assert.equal(await page.locator('canvas').count(), 0);
  await page.getByRole('button', { name: 'Make something good', exact: true }).click();
  assert.equal(await page.locator('.bp-confetti').count(), 0);
  assert.deepEqual(errors, []);
  console.log('Reduced-motion mode and zero browser errors verified.');
} catch (error) {
  await page.screenshot({ path: 'test-results/portfolio-failure.png' }).catch(() => {});
  throw error;
} finally {
  await browser.close();
}
