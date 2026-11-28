import { expect, test } from '@playwright/test';

const activePhoto = page => page.locator('.eagle-carousel .carousel-item.active img');

test('source Bootstrap carousel supports arrows, indicators and keyboard navigation', async ({ page }) => {
  await page.goto('/');
  const carousel = page.getByRole('region', { name: '学生风采轮播' });
  await expect(carousel.locator('.carousel-item')).toHaveCount(4);
  await expect(activePhoto(page)).toHaveAttribute('src', '/images/meeting-group.jpg');
  await carousel.getByRole('button', { name: '下一张照片' }).click();
  await expect(activePhoto(page)).toHaveAttribute('src', '/images/training-room-02.webp');
  await carousel.getByRole('button', { name: '上一张照片' }).click();
  await expect(activePhoto(page)).toHaveAttribute('src', '/images/meeting-group.jpg');
  await carousel.getByRole('button', { name: /查看第 4 张照片/ }).click();
  await expect(activePhoto(page)).toHaveAttribute('src', '/images/technical-public-welfare/technical-award.png');
  await carousel.getByRole('button', { name: '下一张照片' }).focus();
  await page.keyboard.press('ArrowLeft');
  await expect(activePhoto(page)).toHaveAttribute('src', '/images/technical-public-welfare/presentation.png');
  await expect(carousel.getByRole('status')).toContainText('第 3 张，共 4 张');
  await expect(carousel.locator('.carousel-item[aria-hidden="true"]')).toHaveCount(3);
  expect(await carousel.locator('.carousel-item[aria-hidden="true"]').evaluateAll(items => items.every(item => item.inert))).toBe(true);
});

test('five-second rotation pauses on hover and stays paused after keyboard focus', async ({ page }) => {
  await page.clock.install();
  await page.goto('/');
  const carousel = page.getByRole('region', { name: '学生风采轮播' });
  const control = carousel.locator('[data-carousel-pause]');
  await page.mouse.move(0, 0);
  await expect(control).toHaveAccessibleName('暂停自动轮播');
  await page.clock.runFor(5700);
  await expect(activePhoto(page)).toHaveAttribute('src', '/images/training-room-02.webp');
  await page.mouse.move(100, 210);
  await page.clock.runFor(6500);
  await expect(activePhoto(page)).toHaveAttribute('src', '/images/training-room-02.webp');
  await page.mouse.move(0, 0);
  await page.clock.runFor(5700);
  await expect(activePhoto(page)).toHaveAttribute('src', '/images/technical-public-welfare/presentation.png');
  await carousel.getByRole('button', { name: '下一张照片' }).focus();
  await page.locator('.eagle-utility a').first().focus();
  await page.clock.runFor(6500);
  await expect(activePhoto(page)).toHaveAttribute('src', '/images/technical-public-welfare/presentation.png');
  await expect(control).toHaveAccessibleName('开始自动轮播');
  await control.focus();
  await page.keyboard.press('Enter');
  await page.locator('.eagle-utility a').first().focus();
  await page.clock.runFor(5700);
  await expect(activePhoto(page)).toHaveAttribute('src', '/images/technical-public-welfare/technical-award.png');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(control).toBeDisabled();
  await page.clock.runFor(6500);
  await expect(activePhoto(page)).toHaveAttribute('src', '/images/technical-public-welfare/technical-award.png');
});

test('reduced-motion preference disables initial automatic rotation', async ({ page }) => {
  await page.clock.install();
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await page.mouse.move(0, 0);
  await page.clock.runFor(6500);
  await expect(activePhoto(page)).toHaveAttribute('src', '/images/meeting-group.jpg');
  await expect(page.locator('[data-carousel-pause]')).toBeDisabled();
  await page.getByRole('button', { name: '下一张照片' }).click();
  await expect(activePhoto(page)).toHaveAttribute('src', '/images/training-room-02.webp');
});

test('Bootstrap touch pointer handling advances a photo and pauses rotation', async ({ page }) => {
  await page.goto('/');
  await page.locator('.eagle-carousel .carousel-inner').evaluate(element => {
    element.dispatchEvent(new PointerEvent('pointerdown', { pointerType: 'touch', clientX: 300, clientY: 100, bubbles: true }));
    element.dispatchEvent(new PointerEvent('pointerup', { pointerType: 'touch', clientX: 100, clientY: 100, bubbles: true }));
  });
  await expect(activePhoto(page)).toHaveAttribute('src', '/images/training-room-02.webp');
  await expect(page.locator('[data-carousel-pause]')).toHaveAccessibleName('开始自动轮播');
});

test('members can move from the homepage to the learning path', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: /从好奇出发/ })).toBeVisible();
  await page.getByRole('link', { name: '查看学习路线', exact: true }).click();
  await expect(page).toHaveURL(/\/learn\/$/);
  await expect(page.getByText('Stage 26–30')).toBeVisible();
});

test('the meeting has a schedule and playable media', async ({ page }) => {
  await page.goto('/events/2026-09-13-meeting/');
  await expect(page.getByRole('heading', { name: '活动日程' })).toBeVisible();
  await expect(page.getByText('暑期打榜颁奖')).toBeVisible();
  await expect(page.locator('video')).toHaveCount(2);
  await expect(page.getByText('现场短镜头')).toHaveCount(0);
  await expect(page.locator('video[aria-label="见面会录像 · 第一段"]')).toBeHidden();
  await page.getByRole('button', { name: '播放见面会录像 · 第一段' }).click();
  const recording = page.locator('video[aria-label="见面会录像 · 第一段"]');
  await expect(recording).toBeVisible();
  await expect.poll(() => recording.evaluate(video => video.readyState), { timeout: 20_000 }).toBeGreaterThan(1);
  await recording.evaluate(video => { video.currentTime = 600; });
  await expect.poll(() => recording.evaluate(video => video.currentTime), { timeout: 20_000 }).toBeGreaterThan(599);
  await expect.poll(() => recording.evaluate(video => video.readyState), { timeout: 20_000 }).toBeGreaterThan(1);
});

test('activity search filters real records and renders query text safely', async ({ page }) => {
  await page.goto('/events/?search=' + encodeURIComponent('见面会'));
  await expect(page.locator('[data-event-search]:visible')).toHaveCount(1);
  await expect(page.locator('[data-event-count]')).toHaveText('共 1 条记录');
  await expect(page.locator('[data-event-empty]')).toBeHidden();
  const query = '<img src=x onerror="window.injected=true">';
  await page.goto('/events/?search=' + encodeURIComponent(query));
  await expect(page.locator('[data-event-search]')).toBeHidden();
  await expect(page.locator('[data-event-query]')).toHaveText(query);
  await expect(page.locator('[data-event-empty]')).toBeVisible();
  expect(await page.evaluate(() => window.injected)).toBeUndefined();
});
