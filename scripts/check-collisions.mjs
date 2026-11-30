import { launchBrowser, baseUrl } from './browser-test-utils.mjs';
import * as THREE from 'three';
import assert from 'node:assert/strict';
import { walkable, surfaceHeight } from '../src/navigation.ts';

const browser = await launchBrowser();
const page = await browser.newPage({ locale: 'en-US', viewport: { width: 1440, height: 1000 } });
page.setDefaultTimeout(45000);
const camera = new THREE.OrthographicCamera(
  (-15.8 * 1.44) / 2,
  (15.8 * 1.44) / 2,
  7.9,
  -7.9,
  0.1,
  100,
);
camera.position.set(10, 11, 17);
camera.lookAt(0, 0.35, 0);
camera.updateMatrixWorld();
function screen(x, z, y = 0) {
  const p = new THREE.Vector3(x, y, z).project(camera);
  return { x: (p.x * 0.5 + 0.5) * 1440, y: (-p.y * 0.5 + 0.5) * 1000 };
}
async function clickGround(x, z) {
  const p = screen(x, z);
  await page.mouse.click(p.x, p.y);
}
async function arrive(x, z) {
  await page.waitForFunction(
    ({ x, z }) => {
      const el = document.querySelector('.world-canvas-wrap');
      return (
        el?.dataset.walking === 'false' &&
        Math.hypot(Number(el.dataset.guideX) - x, Number(el.dataset.guideZ) - z) < 0.1
      );
    },
    { x, z },
  );
}
try {
  await page.goto(baseUrl, { waitUntil: 'networkidle' });
  await page.locator('.world-canvas-wrap[data-ready=true]').waitFor();
  await page.getByRole('button', { name: 'Dismiss walking hint' }).click();
  await page.screenshot({ path: 'test-results/desktop-readable.png' });
  assert.ok(
    await page.evaluate(() => {
      const title = document.querySelector('.world-title').getBoundingClientRect();
      const right = Math.max(
        title.right,
        document.querySelector('.world-title em').getBoundingClientRect().right,
      );
      return [...document.querySelectorAll('.landmark-label')]
        .filter((el) => getComputedStyle(el).visibility === 'visible' && el.offsetWidth)
        .every((el) => {
          const r = el.getBoundingClientRect();
          return (
            r.left >= right ||
            r.right <= title.left ||
            r.bottom <= title.top ||
            r.top >= title.bottom
          );
        });
    }),
    'Building labels must not overlap the page title',
  );
  await page.evaluate(() => {
    window.movementSamples = [];
    window.recordMovement = true;
    function sample() {
      const el = document.querySelector('.world-canvas-wrap');
      if (!window.recordMovement) return;
      window.movementSamples.push({
        x: Number(el.dataset.guideX),
        z: Number(el.dataset.guideZ),
        y: Number(el.dataset.guideY),
      });
      requestAnimationFrame(sample);
    }
    requestAnimationFrame(sample);
  });
  await clickGround(0.27, 4.4);
  await page.waitForFunction(
    () => Number(document.querySelector('.world-canvas-wrap').dataset.guideY) > 0.25,
  );
  await page.screenshot({ path: 'test-results/bridge-crossing.png' });
  await arrive(0.27, 4.4);
  const samples = await page.evaluate(() => {
    window.recordMovement = false;
    return window.movementSamples;
  });
  assert.ok(samples.some((p) => p.y > 0.27));
  assert.ok(
    samples.every((p) => walkable(p)),
    'The actual character must stay on walkable surfaces',
  );
  assert.ok(
    samples.every((p) => Math.abs(p.y - (surfaceHeight(p) - 0.025)) < 0.02),
    'Feet must follow the deck and ground',
  );
  console.log('Bridge: character stays above the planks and descends onto dry land.');

  // Clicking the center of the pond must not start a route into water.
  // Restore the known overview after the camera followed the bridge crossing.
  await page.getByRole('button', { name: 'District overview', exact: true }).click();
  await clickGround(1.2, 3);
  await page.waitForTimeout(500);
  await arrive(0.27, 4.4);
  console.log('Pond: clicking water does not move the character into it.');

  // A real click-to-walk path is cancelled by keyboard control before its arrival action.
  await page.getByRole('button', { name: 'Enter FineTeacher', exact: true }).click();
  await page.locator('.world-canvas-wrap[data-traveling=fineteacher]').waitFor();
  assert.equal(await page.locator('.detail-dialog').evaluate((el) => el.open), false);
  await page.keyboard.press('a');
  await page.waitForFunction(() => !document.querySelector('.world-canvas-wrap').dataset.traveling);
  await page.waitForTimeout(500);
  assert.equal(await page.locator('.detail-dialog').evaluate((el) => el.open), false);
  console.log('Interrupted journeys do not unexpectedly open project information.');

  await page.getByRole('button', { name: 'Enter Rinae Korean', exact: true }).click();
  await page.getByRole('heading', { name: 'Rinae Korean.', exact: true }).waitFor();
  console.log('A new destination still opens its information automatically on arrival.');
} finally {
  await browser.close();
}
