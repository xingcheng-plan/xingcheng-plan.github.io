import { expect, test } from '@playwright/test';
import { mkdir } from 'node:fs/promises';

test('skip link moves keyboard focus into the main content', async ({ page }) => {
  await page.goto('/');
  await page.keyboard.press('Tab');
  const skip = page.getByRole('link', { name: '跳转到正文', exact: true });
  await expect(skip).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.locator('#main')).toBeFocused();
});

test('rotation can be paused without first using the keyboard', async ({ page }) => {
  await page.goto('/');
  const pause = page.getByRole('button', { name: '暂停自动轮播', exact: true });
  await expect(pause).toBeInViewport();
  const box = await pause.boundingBox();
  expect(box.width).toBeGreaterThanOrEqual(24);
  expect(box.height).toBeGreaterThanOrEqual(44);
  await pause.click();
  await expect(page.getByRole('button', { name: '开始自动轮播', exact: true })).toBeVisible();
});

test('keyboard activation hands focus to the video even if media loading fails', async ({ page }) => {
  await page.route('**/stream/**', route => route.abort());
  await page.goto('/events/2026-09-13-meeting/');
  const play = page.getByRole('button', { name: '播放见面会录像 · 第一段', exact: true });
  await play.focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('video[aria-label="见面会录像 · 第一段"]')).toBeFocused();
});

test('help and recording limitations are reachable from the footer', async ({ page }, testInfo) => {
  await page.goto('/');
  await page.getByRole('link', { name: '使用帮助与无障碍说明', exact: true }).click();
  await expect(page.getByRole('heading', { name: '使用帮助与无障碍说明', exact: true })).toBeVisible();
  await expect(page.getByRole('heading', { name: '问题反馈', exact: true })).toBeVisible();
  await expect(page.locator('#recordings')).toContainText('录像与现有限制');
  await page.setViewportSize({ width: 320, height: 800 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await mkdir('artifacts/accessibility', { recursive: true });
  await page.screenshot({ path: `artifacts/accessibility/help-${testInfo.project.name}.png`, fullPage: true });
});

test('desktop submenu can be dismissed and reopened with the keyboard', async ({ page, isMobile }) => {
  test.skip(isMobile, 'Desktop dropdown only');
  await page.goto('/');
  const parent = page.locator('.eagle-nav .desktop-parent-link').first();
  const item = page.locator('.eagle-nav .has-children').first();
  const submenu = item.locator('.eagle-submenu');
  await parent.focus();
  await page.keyboard.press('ArrowDown');
  await expect(submenu.locator('a').first()).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(parent).toBeFocused();
  await expect(submenu).toBeHidden();
  await page.keyboard.press('ArrowDown');
  await expect(submenu.locator('a').first()).toBeFocused();
});
