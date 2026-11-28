import { expect, test } from '@playwright/test';

// The column frame must stay identical even when its contents are a list or prose.
test('events and other interior pages share one frame at desktop and phone widths', async ({ page }) => {
  const paths=['/about/','/learn/','/events/','/events/recordings/','/practice/','/members/'];
  for(const width of [1440,390]){
    await page.setViewportSize({width,height:width===390?844:1000});
    let reference;
    for(const path of paths){
      await page.goto(path);await page.evaluate(()=>scrollTo({top:0,behavior:'instant'}));
      const metrics=await page.evaluate(()=>{
        const selectors={banner:'.eagle-listing-banner',inner:'.eagle-listing-inner',sidebar:'.eagle-listing-sidebar',sideTitle:'.eagle-listing-sidebar-title',sideLink:'.eagle-listing-sidebar-links>a',content:'.eagle-listing-content',heading:'.eagle-listing-heading h1',divider:'.eagle-listing-divider',body:'.eagle-column-body'};
        const rootY=document.querySelector('.eagle-listing').getBoundingClientRect().y;
        return Object.fromEntries(Object.entries(selectors).map(([name,selector])=>{const e=document.querySelector(selector),r=e.getBoundingClientRect(),s=getComputedStyle(e);return[name,{x:r.x,width:r.width,y:name==='banner'?r.y:r.height?r.y-rootY:0,...(['banner','sideTitle','sideLink','heading','divider'].includes(name)?{height:r.height}:{}),padding:s.padding,fontSize:s.fontSize,lineHeight:s.lineHeight}];}));
      });
      // Body text and list rows have their own content height, but identical outer gutters.
      if(reference)for(const [name,actual]of Object.entries(metrics)){
        const expected=reference[name];
        for(const property of Object.keys(expected)){
          if(typeof expected[property]==='number')expect(Math.abs(actual[property]-expected[property]),`${width}px ${path} ${name}.${property}`).toBeLessThanOrEqual(.6);
          else expect(actual[property],`${width}px ${path} ${name}.${property}`).toEqual(expected[property]);
        }
      }
      else reference=metrics;
      await expect(page.locator('.eagle-listing-banner')).toHaveAttribute('src','/eagle/campus-banner.jpg');
    }
  }
});
