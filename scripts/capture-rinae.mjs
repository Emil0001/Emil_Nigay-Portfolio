import { launchBrowser } from './browser-test-utils.mjs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const browser = await launchBrowser();
try {
  const page = await browser.newPage({
    viewport: { width: 1440, height: 920 },
    deviceScaleFactor: 1,
  });
  await page.goto('https://www.rinaekorean.com/', { waitUntil: 'networkidle', timeout: 60000 });
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: path.join(root, 'public/projects/rinae-home.png') });
  console.log('Rinae homepage captured:', await page.title());
} finally {
  await browser.close();
}
