import { existsSync } from 'node:fs';
import { chromium } from '@playwright/test';

export const baseUrl = (process.env.PORTFOLIO_BASE_URL ?? 'http://127.0.0.1:5173').replace(
  /\/$/,
  '',
);

export function launchBrowser() {
  const executablePath = process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH;
  // Prefer Playwright's portable installation; Chrome is a convenient local fallback.
  const browser = executablePath
    ? { executablePath }
    : existsSync(chromium.executablePath())
      ? {}
      : { channel: 'chrome' };
  return chromium.launch({
    ...browser,
    headless: true,
    args: ['--enable-unsafe-swiftshader', '--use-angle=swiftshader'],
  });
}
