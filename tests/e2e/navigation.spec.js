import { expect, test } from '@playwright/test';
import { phases } from '../../src/data/roadmap.mjs';

const internalPages = [
  ['首页','/','星程计划'],['关于星程','/about/','项目介绍'],['学习路线','/learn/','路线概览'],
  ['活动记录','/events/','全部活动'],['项目实践','/practice/','项目实践'],['团队生活','/team/','团队生活'],['成员资料','/members/','资料入口'],
];

test('every primary section has its own document and navigation destination', async ({ page }) => {
  await page.setViewportSize({width:1440,height:1000});
  await page.goto('/');
  const links=page.locator('.eagle-nav-list > li > a.eagle-nav-link');
  const hrefs=await links.evaluateAll(items=>items.map(a=>a.getAttribute('href')));
  expect(new Set(hrefs).size).toBe(8);
  expect(hrefs.every(href=>!href.includes('#'))).toBe(true);
  const children=await page.locator('.eagle-submenu a').evaluateAll(items=>items.map(a=>a.getAttribute('href')));
  expect(children.every(href=>href.startsWith('/')&&!href.includes('#'))).toBe(true);
  for(const [label,path,heading] of internalPages){
    const link=page.locator('.eagle-nav-list > li > a.eagle-nav-link').filter({hasText:label});
    await link.click();
    await expect(page).toHaveURL(new RegExp(path==='/'?'/$':path+'$'));
    await expect(page.locator('main h1')).toHaveText(heading);
    await expect(page.locator('.eagle-nav-list > li > a[aria-current="page"]')).toHaveText(label);
    if(path!=='/'){
      await expect(page.locator('.eagle-listing-sidebar')).toBeVisible();
      await expect(page.locator('.eagle-listing-breadcrumb')).toBeVisible();
      if(path!=='/events/')await expect(page.locator('.eagle-column-copy')).toHaveCSS('font-size','20px');
    }
  }
  await expect(page.locator('.eagle-nav-list > li > a').filter({hasText:'实验室主页'})).toHaveAttribute('href','https://eagle.zju.edu.cn/');
});

test('learning phases are separate pages with correct scope and adjacent links', async ({ page }) => {
  await page.setViewportSize({width:1440,height:1000});
  await page.goto('/learn/');
  for(const [index,phase]of phases.entries()){
    await page.locator('.eagle-listing-sidebar').getByRole('link',{name:phase.title,exact:true}).click();
    await expect(page).toHaveURL(new RegExp(`/learn/${phase.number}/$`));
    await expect(page.locator('main h1')).toHaveText(phase.title);
    await expect(page.locator('.eagle-column-copy')).toContainText(`Stage ${phase.stages[0]}–${phase.stages.at(-1)}`);
    await expect(page.locator('.eagle-listing-sidebar a[aria-current="page"]')).toHaveText(phase.title);
    for(const focus of phase.focus)await expect(page.locator('.eagle-column-copy')).toContainText(focus);
    if(index<phases.length-1)await expect(page.getByRole('navigation',{name:'学习阶段导航'}).getByRole('link',{name:/下一阶段/})).toHaveAttribute('href',`/learn/${phases[index+1].number}/`);
  }
});

test('mobile primary links and legacy bookmarks reach independent documents', async ({ page }) => {
  await page.setViewportSize({width:390,height:844});
  for(const [label,path,heading]of internalPages.filter(item=>['项目实践','团队生活','成员资料'].includes(item[0]))){
    await page.goto('/');await page.locator('[data-nav-toggle]').click();
    await page.getByRole('navigation',{name:'主导航',exact:true}).getByRole('link',{name:label,exact:true}).click();
    await expect(page).toHaveURL(new RegExp(path+'$'));await expect(page.locator('main h1')).toHaveText(heading);
  }
  for(const [legacy,destination]of [['/about/#practice','/practice/'],['/about/#team','/team/'],['/learn/#phase-03','/learn/03/']]){
    await page.goto(legacy);await expect(page).toHaveURL(new RegExp(destination+'$'));
  }
});

test('standalone recordings page keeps both players usable', async ({ page }) => {
  await page.goto('/events/recordings/');
  await expect(page.locator('main h1')).toHaveText('现场录像');
  await expect(page.locator('video')).toHaveCount(2);
  await page.getByRole('button',{name:'播放见面会录像 · 第一段'}).click();
  const video=page.locator('video[aria-label="见面会录像 · 第一段"]');
  await expect(video).toBeVisible();
  await expect.poll(()=>video.evaluate(e=>e.readyState),{timeout:20_000}).toBeGreaterThan(1);
});
