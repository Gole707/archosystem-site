"""Continuous session checks and independent mass balance invariants."""
import re
from playwright.sync_api import expect


def math_checks(page, origin):
    page.goto(origin+'/explore/')
    return page.evaluate("""async () => {
      const {supply} = await import('./studio/supply.js');
      const {surfacePoint,countryAt} = await import('./studio/geography.js');
      const {loadPopulation} = await import('./population-layer.js');
      const {features}=await loadPopulation();
      for(const [lon,lat,iso] of [[-48,-12,'BRA'],[77,20,'IND'],[24,56,'LTU'],[28.5,-29.5,'LSO'],[-145,0,undefined]]){
        if(countryAt(features,lon,lat)?.iso!==iso)throw Error('Country mismatch '+iso);
      }
      const rect={height:400,width:600,left:0,top:0};
      const east=surfacePoint(391.5,200,rect,170,0);
      if(Math.abs(east[0]+160)>1e-5||surfacePoint(20,20,rect,0,0)!==null)throw Error('projection mismatch');
      let checks=0;
      for(let outage=0;outage<=6;outage+=.5) for(const rate of [0,20,40]) {
        let previous=0;
        for(let h=0;h<=6;h+=.25) {
          const {stored,unmet,accepted,delivered}=supply(h,outage,rate);
          if(stored<0 || stored>200 || unmet<previous || accepted<0 ||
             100+accepted-delivered!==stored || delivered+unmet!==40*h ||
             unmet!==Math.max(0,(40-rate)*Math.min(outage,h)-100))throw Error('balance mismatch');
          previous=unmet;
          checks++;
        }
      }
      return checks;
    }""")


def wait_for_draw(page):
    # Measurement follows the queued scene update even on busy software GPUs.
    # Keep the exact six-pin comparison below, independent of frame rate.
    page.evaluate("""async()=>{
        const frame=()=>new Promise(resolve=>requestAnimationFrame(resolve));
        await frame();await frame();
    }""")


def journey(page,origin,label,screenshot):
    page.set_default_timeout(12000)
    page.goto(origin+'/explore/')
    page.click('#launch-earth')
    page.click('#totals')
    page.select_option('#place',label='Brazil')
    expect(page.locator('#orientation-status')).to_contain_text('Pinned view')
    page.click('#locate')
    expect(page.locator('#location-result')).to_contain_text('Brazil')
    page.click('#series [data-year="2010"]')
    expect(page.locator('#place-value')).to_contain_text('Brazil · 2010')
    expect(page.locator('#ocean-layer-status')).to_contain_text('2010',timeout=20000)
    page.locator('#orbit').evaluate('e=>e.scrollTop=0')
    # Select the same point by pointer after clearing the menu selection.
    page.select_option('#place',value='')
    page.locator('#orbit').evaluate('e=>e.scrollTop=0')
    page.locator('#orbit canvas').click()
    expect(page.locator('#place-value')).to_contain_text('Brazil · 2010')
    screenshot(page,label+'-journey-earth','#collapse')
    page.click('#earth-nav [data-scale-view=water]')
    page.click('#stages [data-step="4"]')
    page.locator('#model').press('ArrowRight')
    wait_for_draw(page)
    page.locator('#model').blur()
    # Compare the six projected positions. Browser compositing can dither
    # the surrounding radial gradient differently after a layout change.
    def projection():
        return page.locator('#pins button').evaluate_all('buttons=>buttons.map(b=>[b.style.left,b.style.top])')
    start=projection()
    assert len(start)==6 and all(x and y for x,y in start)
    page.click('#crystal-link')
    page.click('#part')
    expect(page.locator('#study-type')).to_contain_text('Concrete pipe')
    expect(page.locator('#study-nav')).to_contain_text('Brazil · 2010')
    screenshot(page,label+'-journey-pipe','#leave')
    page.click('#study-nav [data-scale-view=water]')
    expect(page.locator('#study-type')).to_contain_text('Wastewater')
    page.locator('#model').blur()
    wait_for_draw(page)
    assert projection()==start, 'water camera or stage was lost'
    page.click('#study-nav [data-scale-view=power]')
    expect(page.locator('#stored')).to_have_text('0 m³')
    expect(page.locator('#summary-grid')).to_contain_text('180 of 240')
    screenshot(page,label+'-outage','#leave')
    page.select_option('#backup','20')
    expect(page.locator('#stored')).to_have_text('40 m³')
    expect(page.locator('#summary-grid')).to_contain_text('240 of 240')
    page.click('#equipment [data-unit="1"]')
    screenshot(page,label+'-backup','#leave')
    page.click('#crystal-link')
    page.click('#part')
    expect(page.locator('#study-type')).to_contain_text('Transformer winding')
    screenshot(page,label+'-winding','#leave')
    page.click('#return-context')
    expect(page.locator('#study-type')).to_contain_text('Transformer')
    expect(page.locator('#backup')).to_have_value('20')
    page.click('#to-tank')
    expect(page.locator('#linked-value')).to_contain_text('40 m³ stored')
    screenshot(page,label+'-linked-tank','#leave')
    page.locator('#linked-hour').press('End')
    expect(page.locator('#linked-value')).to_contain_text('60 m³ stored')
    page.click('#edit-grid')
    expect(page.locator('#elapsed')).to_have_value('6')
    page.click('#animate')
    expect(page.locator("#elapsed-value")).to_have_text(re.compile(r"^(0\.|[1-5])"),timeout=4000)
    page.click('#animate')
    expect(page.locator('#animate')).to_have_text('Play timeline')
    assert page.locator('#study').evaluate('el=>el.scrollWidth<=el.clientWidth+1')
    page.click('#study-nav [data-scale-view=earth]')
    expect(page.locator('#place-value')).to_contain_text('Brazil · 2010')
    page.click('#earth-nav [data-scale-view=matter]')
    expect(page.locator('#study-type')).to_contain_text('Transformer winding')
    page.keyboard.press('Escape')
    page.keyboard.press('Escape')
    expect(page.locator('dialog[open]')).to_have_count(0)
