import { expect, test } from '@playwright/test';

test('stage switching preserves the document, sidebar and scroll with working history', async ({ page }) => {
  await page.setViewportSize({width:1440,height:900});
  await page.goto('/learn/01/');
  await page.evaluate(()=>{window.learningDocumentMarker='original';document.querySelector('.eagle-listing-sidebar').setAttribute('data-test-marker','original');scrollTo({top:410,behavior:'instant'});});
  const documents=[];page.on('request',r=>{if(r.isNavigationRequest()&&r.frame()===page.mainFrame())documents.push(r.url());});
  const initialOrigin=await page.evaluate(()=>performance.timeOrigin);
  await page.locator('.eagle-listing-sidebar').getByRole('link',{name:'大模型与推理',exact:true}).click();
  await expect(page).toHaveURL(/\/learn\/03\/$/);
  await expect(page.locator('main h1')).toHaveText('大模型与推理');
  expect(await page.evaluate(()=>window.learningDocumentMarker)).toBe('original');
  expect(await page.evaluate(()=>performance.timeOrigin)).toBe(initialOrigin);
  await expect(page.locator('.eagle-listing-sidebar')).toHaveAttribute('data-test-marker','original');
  expect(Math.abs(await page.evaluate(()=>scrollY)-410)).toBeLessThanOrEqual(1);
  await expect(page.locator('.eagle-listing-sidebar a[aria-current="page"]')).toHaveText('大模型与推理');
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href',/\/learn\/03\/$/);
  await expect(page).toHaveTitle(/大模型与推理/);
  const length=await page.evaluate(()=>history.length);
  await page.locator('.eagle-listing-sidebar a[aria-current="page"]').click();
  expect(await page.evaluate(()=>history.length)).toBe(length);
  await page.goBack();
  await expect(page.locator('main h1')).toHaveText('编程与 AI 基础');
  await expect(page).toHaveURL(/\/learn\/01\/$/);
  expect(Math.abs(await page.evaluate(()=>scrollY)-410)).toBeLessThanOrEqual(1);
  await page.goForward();
  await expect(page.locator('main h1')).toHaveText('大模型与推理');
  expect(documents).toEqual([]);
  await page.locator('.eagle-listing-sidebar').getByRole('link',{name:'Agent 核心方法',exact:true}).focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('main h1')).toHaveText('Agent 核心方法');
  await expect(page.locator('main h1')).toBeFocused();
  await expect(page.getByRole('status', { name: '学习阶段切换状态' })).toContainText('Agent 核心方法');
});

test('phone stage links preserve scroll and the URL remains directly reloadable', async ({ page }) => {
  await page.setViewportSize({width:390,height:844});
  await page.goto('/learn/');
  await page.evaluate(()=>{window.learningDocumentMarker='phone';scrollTo({top:120,behavior:'instant'});});
  await page.locator('.eagle-listing-mobile-nav').getByRole('link',{name:'方向探索',exact:true}).click();
  await expect(page).toHaveURL(/\/learn\/06\/$/);
  await expect(page.locator('main h1')).toHaveText('方向探索');
  expect(await page.evaluate(()=>window.learningDocumentMarker)).toBe('phone');
  expect(Math.abs(await page.evaluate(()=>scrollY)-120)).toBeLessThanOrEqual(1);
  await page.reload();
  await expect(page.locator('main h1')).toHaveText('方向探索');
  await expect(page.locator('.eagle-listing-mobile-nav a[aria-current="page"]')).toHaveText('方向探索');
});

test('a failed partial request falls back to the real independent page', async ({ page }) => {
  await page.setViewportSize({width:1440,height:900});
  await page.goto('/learn/01/');
  await page.route('**/learn/04/',route=>route.request().resourceType()==='fetch'?route.abort():route.continue());
  await page.locator('.eagle-listing-sidebar').getByRole('link',{name:'Agent 核心方法',exact:true}).click();
  await expect(page).toHaveURL(/\/learn\/04\/$/);
  await expect(page.locator('main h1')).toHaveText('Agent 核心方法');
});
