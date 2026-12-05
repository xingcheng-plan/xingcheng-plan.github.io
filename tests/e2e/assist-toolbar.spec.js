import { expect, test } from '@playwright/test';
import { mkdir } from 'node:fs/promises';

test('reading tools open, change view settings, persist and reset', async ({page}, testInfo) => {
  await page.goto('/');
  const open=page.getByRole('button',{name:'开启辅助工具',exact:true});
  await open.click();
  const bar=page.getByRole('region',{name:'无障碍辅助工具'});
  await expect(bar).toBeVisible();
  await expect(bar.getByRole('button',{name:'重置',exact:true})).toBeFocused();
  await bar.getByRole('button',{name:'放大',exact:true}).click();
  await expect(page.locator('.site-shell')).toHaveCSS('zoom','1.1');
  await bar.getByRole('button',{name:'缩小',exact:true}).click();
  await expect(page.locator('.site-shell')).toHaveCSS('zoom','1');
  for(const name of ['大鼠标','光标','显示屏']) {
    await bar.getByRole('button',{name,exact:true}).click();
    await expect(bar.getByRole('button',{name,exact:true})).toHaveAttribute('aria-pressed','true');
  }
  await page.getByRole('link',{name:'查看学习路线',exact:true}).focus();
  await expect(page.locator('[data-assist-text]')).toHaveText('查看学习路线');
  await expect(page.locator('[data-assist-guides]')).toBeVisible();
  await page.reload();
  await expect(bar).toBeVisible();
  await expect(bar.getByRole('button',{name:'大鼠标',exact:true})).toHaveAttribute('aria-pressed','true');
  await bar.getByRole('button',{name:'重置',exact:true}).click();
  await expect(page.locator('[data-assist-screen]')).toBeHidden();
  await expect(page.locator('[data-assist-guides]')).toBeHidden();
  await mkdir('artifacts/assist-toolbar',{recursive:true});
  await page.screenshot({path:`artifacts/assist-toolbar/${testInfo.project.name}.png`});
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  for(let i=0;i<10;i++) await bar.getByRole('button',{name:'放大',exact:true}).click();
  await expect(bar.getByRole('button',{name:'放大',exact:true})).toBeDisabled();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  await bar.getByRole('button',{name:'退出',exact:true}).click();
  await expect(bar).toBeHidden();
  await expect(open).toBeFocused();
});

test('speech modes use the browser speech API and exit cancels narration',async({page})=>{
  await page.addInitScript(()=>{
    window.speechCalls=[];
    Object.defineProperty(window,'speechSynthesis',{value:{
      cancel:()=>window.speechCalls.push('cancel'),getVoices:()=>[],
      speak:u=>{ window.speechCalls.push(u.text);queueMicrotask(()=>u.onend?.()); },
    },configurable:true});
    window.SpeechSynthesisUtterance=class {constructor(text){this.text=text;}};
  });
  await page.goto('/');
  await page.getByRole('button',{name:'开启辅助工具',exact:true}).click();
  const bar=page.getByRole('region',{name:'无障碍辅助工具'});
  await bar.getByRole('button',{name:'声音',exact:true}).click();
  await expect(bar.getByRole('button',{name:'声音',exact:true})).toHaveAttribute('aria-pressed','true');
  await expect.poll(()=>page.evaluate(()=>window.speechCalls.some(s=>s.includes('声音已开启')))).toBe(true);
  await bar.getByRole('button',{name:'阅读方式：指读',exact:true}).click();
  await expect(bar.getByRole('button',{name:'阅读方式：连续朗读',exact:true})).toBeVisible();
  await expect.poll(()=>page.evaluate(()=>window.speechCalls.some(s=>s.includes('星程')))).toBe(true);
  await page.keyboard.press('Escape');
  await expect(bar).toBeHidden();
  expect(await page.evaluate(()=>window.speechCalls.at(-1))).toBe('cancel');
});

test('desktop tool strip follows the reference proportions',async({page,isMobile})=>{
  test.skip(isMobile,'Desktop reference screenshot');
  await page.setViewportSize({width:1688,height:900});
  await page.goto('/');
  await page.getByRole('button',{name:'开启辅助工具',exact:true}).click();
  const bar=page.locator('#assist-toolbar');
  const box=await bar.boundingBox();
  expect(box.height).toBe(98);
  expect(box.width).toBe(1688);
  await page.mouse.move(0,600);
  await bar.getByRole('button',{name:'重置',exact:true}).blur();
  await mkdir('artifacts/assist-toolbar',{recursive:true});
  await page.screenshot({path:'artifacts/assist-toolbar/reference-width.png'});
});
