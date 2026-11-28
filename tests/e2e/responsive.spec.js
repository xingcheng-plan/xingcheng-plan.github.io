import { expect, test } from '@playwright/test';
import fs from 'node:fs';
const baseline = JSON.parse(fs.readFileSync(new URL('../fixtures/eagle-shell.json', import.meta.url), 'utf8'));
const selectors = {utility:'.eagle-utility',header:'.eagle-header',brandOuter:'.eagle-brand-outer',brandRow:'.eagle-brand-row',logo:'.eagle-wordmark',search:'.eagle-search',searchInput:'.eagle-search-input',searchButton:'.eagle-search-submit',navBand:'.eagle-nav-band',navInner:'.eagle-nav-inner',nav:'.eagle-nav',navLink:'.eagle-nav-list > li > .eagle-nav-link',mobileToggle:'.eagle-menu-toggle',carousel:'.eagle-carousel',caption:'.eagle-carousel .carousel-item.active .carousel-caption',prev:'.eagle-carousel .carousel-control-prev',next:'.eagle-carousel .carousel-control-next',indicatorBox:'.eagle-carousel .carousel-indicators'};
const paths = ['/', '/about/', '/learn/', '/events/', '/events/2026-09-13-meeting/', '/events/recordings/', '/about/approach/', '/practice/', '/team/', '/members/', ...['01','02','03','04','05','06'].map(n=>`/learn/${n}/`)];

test('shared shell matches captured source geometry and CSS in four viewports', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'desktop', 'Source measurement uses a desktop Chrome context at DPR 1.');
  for (const width of [1440, 1920, 1024, 390]) {
    await page.setViewportSize({width, height: width === 390 ? 844 : 1000});
    await page.goto('/');
    const measured = await page.evaluate(({selectors, baseline}) => Object.fromEntries(Object.entries(selectors).map(([name, selector]) => {
      const element = document.querySelector(selector);
      const rect = element.getBoundingClientRect(), style = getComputedStyle(element);
      return [name, {rect:{x:rect.x,y:rect.y,width:rect.width,height:rect.height},styles:Object.fromEntries(Object.keys(baseline[name].styles).map(p => [p, style[p]]))}];
    })), {selectors, baseline:baseline.viewports[width]});
    for (const [name, expected] of Object.entries(baseline.viewports[width])) {
      const actual = measured[name];
      for (const property of ['x','y','width','height']) expect(Math.abs(actual.rect[property] - expected.rect[property]), `${width}px ${name}.${property}`).toBeLessThanOrEqual(baseline.toleranceCssPx);
      if (expected.rect.height && actual.rect.height) expect(actual.styles, `${width}px ${name} CSS`).toEqual(expected.styles);
    }
  }
});

test('desktop dropdown preserves source sizing, hover and keyboard destinations', async ({ page }) => {
  await page.setViewportSize({width:1440,height:1000});
  await page.goto('/');
  const nav = page.getByRole('navigation', {name:'主导航',exact:true});
  await expect(nav.locator('.eagle-nav-list > li')).toHaveCount(8);
  const parent = nav.getByRole('link', {name:'关于星程',exact:true});
  await parent.hover();
  const child = nav.getByRole('link', {name:'学习理念',exact:true});
  await expect(child).toBeVisible();
  expect((await child.boundingBox()).width).toBe(175);
  expect((await child.boundingBox()).height).toBe(46);
  await child.hover();
  await expect(child).toHaveCSS('background-color','rgb(0, 63, 136)');
  await parent.focus();
  await page.keyboard.press('Tab');
  await expect(nav.getByRole('link', {name:'项目介绍',exact:true})).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/\/about\/$/);
});

test('mobile menu isolates the background, traps focus and opens real subpages', async ({ page }) => {
  await page.setViewportSize({width:390,height:844});
  await page.goto('/');
  const toggle = page.locator('[data-nav-toggle]');
  const nav = page.getByRole('navigation', {name:'主导航',exact:true});
  await expect(nav).toBeHidden();
  await toggle.click();
  await expect(toggle).toHaveAttribute('aria-expanded','true');
  await expect(nav).toBeVisible();
  expect(await page.locator('main').evaluate(e=>e.inert)).toBe(true);
  await toggle.focus();
  await page.keyboard.press('Shift+Tab');
  await expect(nav.getByRole('link',{name:'实验室主页',exact:true})).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(toggle).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(toggle).toBeFocused();
  await expect(nav).toBeHidden();
  expect(await page.locator('main').evaluate(e=>e.inert)).toBe(false);
  await toggle.click();
  const learning = nav.getByRole('button',{name:'学习路线',exact:true});
  await learning.click();
  await expect(learning).toHaveAttribute('aria-expanded','true');
  await nav.getByRole('link',{name:'路线概览',exact:true}).click();
  await expect(page).toHaveURL(/\/learn\/$/);
  await expect(page.getByRole('heading',{name:'路线概览',exact:true})).toBeVisible();
});

test('mobile banner keeps the reference proportions across all four photos', async ({ page }) => {
  await page.setViewportSize({width:390,height:844});
  await page.goto('/');
  await expect(page.locator('.eagle-header')).toHaveCSS('height','76px');
  await expect(page.locator('.eagle-wordmark')).toBeHidden();
  const carousel = page.getByRole('region',{name:'学生风采轮播'});
  const box = await carousel.boundingBox();
  expect(box.y).toBe(76);
  expect(box.height).toBe(143);
  await expect(carousel.locator('.carousel-item.active img')).toHaveCSS('object-fit','cover');
  for (let i=0;i<4;i++) {
    await carousel.getByRole('button',{name:'下一张照片'}).click();
    await expect(carousel.getByRole('status')).toContainText(`第 ${(i+1)%4+1} 张`);
    expect((await carousel.boundingBox()).height).toBe(box.height);
  }
});

test('all pages share the shell and fit narrow phones without horizontal overflow', async ({ page }) => {
  const errors=[]; page.on('pageerror',error=>errors.push(error.message));
  for (const width of [1440,320]) {
    await page.setViewportSize({width,height:900});
    for (const path of paths) {
      await page.goto(path);
      await expect(page.locator('.eagle-footer')).toHaveCount(1);
      await expect(page.locator('.eagle-nav-band')).toHaveCSS('background-color','rgb(0, 63, 136)');
      expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),`${width}px ${path}`).toBe(true);
    }
  }
  expect(errors).toEqual([]);
});

test('activity detail has a source-style title and breadcrumb within its section', async ({ page }) => {
  await page.setViewportSize({width:1440,height:900});
  await page.goto('/events/2026-09-13-meeting/');
  const link=page.getByRole('navigation',{name:'主导航',exact:true}).getByRole('link',{name:'活动记录',exact:true});
  await expect(link).toHaveAttribute('data-active','true');
  await expect(link).not.toHaveAttribute('aria-current','page');
  await expect(page.locator('.eagle-news-breadcrumb a').first()).toHaveAttribute('href','/');
  await expect(page.locator('.eagle-news-breadcrumb a').nth(1)).toHaveAttribute('href','/events/');
  await expect(page.locator('.eagle-news-title')).toHaveCSS('font-size','32px');
  await expect(page.locator('.eagle-news-title')).toHaveCSS('text-align','center');
  await expect(page.locator('.eagle-news-body')).toHaveCSS('line-height','40px');
  await expect(page.locator('.eagle-news-copy p').first()).toHaveCSS('text-indent','40px');
  await expect(page.locator('.eagle-news-body h2').first()).toHaveCSS('font-size','20px');
  await expect(page.locator('.eagle-news-body h2').first()).toHaveCSS('color','rgb(51, 51, 51)');
  await expect(page.locator('.eagle-news-agenda tbody tr')).toHaveCount(9);
  await expect(page.locator('.agenda-dot,.section-heading,.meeting-gallery,.more-section')).toHaveCount(0);
  await expect(page.locator('.eagle-news-figure')).toHaveCount(4);
  expect(await page.locator('.eagle-news-section').evaluateAll(sections=>sections.every(e=>getComputedStyle(e).backgroundColor==='rgba(0, 0, 0, 0)'))).toBe(true);
});

test('activity listing uses the source column layout and keeps article and video links', async ({ page }) => {
  await page.setViewportSize({width:1440,height:1000});
  await page.goto('/events/');
  await expect(page.getByRole('heading',{name:'全部活动',exact:true})).toBeVisible();
  await expect(page.locator('.eagle-listing-row')).toHaveCount(1);
  await expect(page.locator('.eagle-listing-row img')).toHaveCount(0);
  await expect(page.locator('.eagle-listing-row time')).toHaveText('2026-09-13');
  await expect(page.locator('.eagle-listing-row h2')).toHaveCSS('font-size','20px');
  await expect(page.locator('.eagle-listing-row')).toHaveCSS('border-bottom-color','rgb(237, 237, 237)');
  const sidebar=page.locator('.eagle-listing-sidebar');
  await expect(sidebar).toBeVisible();
  await expect(sidebar.getByRole('link',{name:'全部活动'})).toHaveAttribute('aria-current','page');
  await sidebar.getByRole('link',{name:'现场录像'}).click();
  await expect(page).toHaveURL(/\/events\/recordings\/$/);
  await expect(page.getByRole('heading',{name:'现场录像',exact:true})).toBeVisible();
  await page.goto('/events/');
  await page.setViewportSize({width:390,height:844});
  await expect(sidebar).toBeHidden();
  await expect(page.locator('.eagle-listing-mobile-nav')).toBeVisible();
  const title=await page.locator('.eagle-listing-row h2').boundingBox(),date=await page.locator('.eagle-listing-date').boundingBox();
  expect(date.y).toBeGreaterThan(title.y+title.height);
  await page.locator('.eagle-listing-row a').click();
  await expect(page).toHaveURL(/\/events\/2026-09-13-meeting\/$/);
  await expect(page.getByRole('heading',{name:'活动日程'})).toBeVisible();
});
