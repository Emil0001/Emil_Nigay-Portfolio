import { launchBrowser, baseUrl } from './browser-test-utils.mjs';
import { mkdir } from 'node:fs/promises';
import assert from 'node:assert/strict';

await mkdir('test-results', { recursive: true });
const browser = await launchBrowser();
const errors = [],
  checks = [];
const page = await browser.newPage({
  locale: 'en-US',
  viewport: { width: 1440, height: 1000 },
  deviceScaleFactor: 1,
});
page.on('pageerror', (e) => errors.push(e.message));
page.setDefaultTimeout(90000);
try {
  await page.goto(baseUrl, { waitUntil: 'networkidle' });
  await page.locator('.world-canvas-wrap[data-ready="true"]').waitFor();
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: 'test-results/desktop.png' });
  assert.equal(await page.locator('canvas').evaluate((el) => el.clientHeight), 1000);
  checks.push('The 3D world fills the entire desktop viewport');
  console.log(checks.at(-1));

  const mouseStart = await page
    .locator('.world-canvas-wrap')
    .evaluate((el) => ({ x: Number(el.dataset.guideX), z: Number(el.dataset.guideZ) }));
  await page.mouse.click(735, 558);
  await page.waitForFunction((start) => {
    const el = document.querySelector('.world-canvas-wrap');
    return (
      Math.hypot(
        Number(el?.getAttribute('data-guide-x')) - start.x,
        Number(el?.getAttribute('data-guide-z')) - start.z,
      ) > 0.2
    );
  }, mouseStart);
  checks.push('Clicking the ground walks the character to a destination');

  const start = Number(await page.locator('.world-canvas-wrap').getAttribute('data-guide-x'));
  await page.keyboard.down('d');
  await page.waitForFunction(
    (start) =>
      Math.abs(
        Number(document.querySelector('.world-canvas-wrap')?.getAttribute('data-guide-x')) - start,
      ) > 0.3,
    start,
  );
  await page.keyboard.up('d');
  checks.push('Keyboard movement changes the character position');

  await page.getByRole('button', { name: 'Enter FineTeacher', exact: true }).click();
  await page.locator('.world-canvas-wrap[data-traveling="fineteacher"]').waitFor();
  await page.getByRole('button', { name: 'Open destinations', exact: true }).click();
  await page.locator('.destination-card').filter({ hasText: 'Wiki Security' }).click();
  await page.getByRole('heading', { name: 'Wiki Security.', exact: true }).waitFor();
  assert.equal(await page.locator('.world-canvas-wrap').getAttribute('data-room'), null);
  assert.equal(await page.locator('.world-canvas-wrap').getAttribute('data-traveling'), null);
  await page.locator('.next-project').click();
  await page.getByRole('heading', { name: 'Glotr.uz.', exact: true }).waitFor();
  await page.keyboard.press('Escape');
  assert.equal(
    await page.locator('.destinations-button').evaluate((el) => el === document.activeElement),
    true,
  );
  checks.push('Project-list and next-project browsing open immediately and cancel pending travel');
  console.log(checks.at(-1));

  await page.getByRole('button', { name: 'Enter Rinae Korean', exact: true }).click();
  await page.locator('.world-canvas-wrap[data-traveling="rinae"]').waitFor();
  assert.equal(await page.locator('.detail-dialog').evaluate((el) => el.open), false);
  await page.locator('.world-canvas-wrap[data-room="rinae"]').waitFor();
  checks.push(
    'Building information stays closed while walking and opens automatically upon arrival',
  );
  console.log(checks.at(-1));
  await page.getByRole('heading', { name: 'Rinae Korean.', exact: true }).waitFor();
  await page.waitForFunction(() => {
    const img = document.querySelector('.browser-frame > img');
    return img && img.complete && img.naturalWidth > 0;
  });
  await page.screenshot({ path: 'test-results/rinae-panel.png' });
  await page.keyboard.press('Escape');
  assert.equal(await page.locator('.detail-dialog').evaluate((el) => el.open), false);
  assert.equal(await page.locator('.world-canvas-wrap').getAttribute('data-room'), 'rinae');
  await page.screenshot({ path: 'test-results/rinae-room.png' });
  checks.push('Exhibit opens a real case study and Escape works');
  await page.locator('.exit-label').click();
  await page.waitForFunction(
    () => !document.querySelector('.world-canvas-wrap')?.hasAttribute('data-room'),
  );
  checks.push('The room exit returns to the district');

  for (const [id, name] of [
    ['fineteacher', 'FineTeacher'],
    ['wiki', 'Wiki Security'],
    ['glotr', 'Glotr.uz'],
  ]) {
    await page.getByRole('button', { name: `Enter ${name}`, exact: true }).click();
    await page.locator(`.world-canvas-wrap[data-room="${id}"]`).waitFor();
    await page.locator('.detail-dialog[open]').waitFor();
    await page.getByRole('button', { name: 'View screenshot 2' }).click();
    await page.waitForFunction(() => {
      const img = document.querySelector('.browser-frame > img');
      return img && img.complete && img.naturalWidth > 0;
    });
    await page.keyboard.press('Escape');
    await page.screenshot({ path: `test-results/${id}-room.png` });
    await page.locator('.exit-label').click();
    console.log('Verified room:', name);
  }
  assert.match(await page.locator('.exploration-status').innerText(), /04/);
  checks.push('All four 3D destinations, galleries, exits, and discovery progress work');

  await page.getByRole('button', { name: 'Who made this place?', exact: false }).click();
  await page.getByRole('heading', { name: 'Hi, I’m Emil.' }).waitFor();
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'Contact Emil', exact: true }).click();
  assert.equal(
    await page.locator('.contact-email').getAttribute('href'),
    'mailto:emil.nigay@gmail.com',
  );
  await page.context().grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.getByRole('button', { name: 'Copy email address' }).click();
  assert.equal(await page.evaluate(() => navigator.clipboard.readText()), 'emil.nigay@gmail.com');
  await page.keyboard.press('Tab');
  assert.equal(await page.evaluate(() => !!document.activeElement.closest('dialog')), true);
  await page.keyboard.press('Escape');
  checks.push('About, contact, clipboard, and keyboard focus work');

  await page.getByRole('button', { name: 'Switch to evening' }).click();
  assert.equal(await page.locator('.experience.evening').count(), 1);
  await page.screenshot({ path: 'test-results/evening.png' });
  await page.getByRole('button', { name: 'Switch to daytime' }).click();
  await page.getByRole('button', { name: 'District overview', exact: true }).click();
  await page.getByRole('button', { name: 'Open destinations', exact: true }).click();
  await page.keyboard.press('Escape');
  assert.equal(await page.locator('.destination-menu').count(), 0);
  checks.push('The destinations menu supports keyboard dismissal');
  checks.push('Evening lighting and camera overview work');

  await page.setViewportSize({ width: 390, height: 844 });
  await page.screenshot({ path: 'test-results/mobile.png' });
  assert.equal(
    await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
    true,
  );
  await page.getByRole('button', { name: 'Open destinations', exact: true }).click();
  await page.screenshot({ path: 'test-results/mobile-destinations.png' });
  await page.locator('.destination-card').filter({ hasText: 'Rinae Korean' }).click();
  await page.locator('.detail-dialog[open]').waitFor();
  assert.equal(await page.locator('.world-canvas-wrap').getAttribute('data-room'), null);
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'Enter Rinae Korean', exact: true }).click();
  await page.locator('.world-canvas-wrap[data-room="rinae"]').waitFor();
  await page.locator('.detail-dialog[open]').waitFor();
  await page.screenshot({ path: 'test-results/mobile-panel.png' });
  await page.keyboard.press('Escape');
  await page.screenshot({ path: 'test-results/mobile-room.png' });
  checks.push('Mobile destinations and 3D room navigation fit the viewport');

  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.reload({ waitUntil: 'networkidle' });
  await page.locator('.world-canvas-wrap[data-ready="true"]').waitFor();
  assert.equal(
    await page.locator('.world-canvas-wrap').evaluate((el) => getComputedStyle(el).opacity),
    '1',
  );
  checks.push('Reduced-motion mode renders successfully');
  const fallback = await browser.newPage({ locale: 'en-US' });
  await fallback.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (type, ...args) {
      if (type === 'webgl' || type === 'webgl2' || type === 'experimental-webgl') return null;
      return original.call(this, type, ...args);
    };
  });
  await fallback.goto(baseUrl, { waitUntil: 'networkidle' });
  await fallback.locator('.fallback-message').waitFor();
  assert.equal(await fallback.locator('.destination-card').count(), 4);
  await fallback.locator('.destination-card').filter({ hasText: 'Rinae Korean' }).click();
  await fallback.getByRole('heading', { name: 'Rinae Korean.', exact: true }).waitFor();
  await fallback.close();
  checks.push('Browsers without WebGL can still read all project stories');
  assert.deepEqual(errors, []);
  console.log(JSON.stringify({ passed: checks, pageErrors: errors }, null, 2));
} catch (error) {
  console.error(
    'World state on failure:',
    await page.locator('.world-canvas-wrap').evaluate((el) => ({ ...el.dataset })),
  );
  await page.screenshot({ path: 'test-results/world-failure.png' }).catch(() => {});
  throw error;
} finally {
  await browser.close();
}
