"""Chromium studies, timings and reduced-motion checks. No external requests."""
from playwright.sync_api import expect


def studies(page, origin, label, screenshot, perf):
    page.goto(origin + '/explore/')
    page.set_default_timeout(10000)
    assert not page.evaluate("performance.getEntriesByType('resource').some(e=>e.name.endsWith('renderer.js'))")
    page.locator('.hero-actions [data-study=water]').evaluate("""b=>{
      window.started=performance.now(); b.click();
    }""")
    page.wait_for_selector('#model[data-frame]')
    canvas=page.locator('#model')
    perf[label]=page.evaluate("""async()=>{
      await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
      const nav=performance.getEntriesByType('navigation')[0];
      return {load_ms:Math.round(nav.loadEventEnd),
        open_to_two_frames_ms:Math.round(performance.now()-started),
        resource_transfer_bytes:performance.getEntriesByType('resource').reduce((s,r)=>s+r.transferSize,0)};
    }""")
    expect(page.locator('#pins button')).to_have_count(6)
    expect(page.locator('#animate')).to_have_text('Play flow')
    screenshot(page,label+'-district','#leave')
    before=canvas.screenshot()
    canvas.press('ArrowRight')
    assert canvas.screenshot()!=before, 'rotation did not change model pixels'
    page.click('#home-view')
    page.click('#pins [data-step="2"]')
    expect(page.locator('#balance-result')).to_contain_text('85 m³')
    page.locator('#inlet').press('End')
    page.locator('#outlet').press('Home')
    expect(page.locator('#balance-result')).to_contain_text('200 m³')
    page.locator('#inlet').press('Home')
    page.locator('#outlet').press('End')
    expect(page.locator('#balance-result')).to_contain_text('0 m³ remaining · 100 m³ delivered')
    page.locator('#inlet').press('End')
    expect(page.locator('#balance-result')).to_contain_text('100 m³ remaining')
    screenshot(page,label+'-balance','#balance')
    for i in range(6):
        page.click(f'#stages [data-step="{i}"]')
        expect(page.locator('#study-type')).to_contain_text(f'0{i+1}')
    page.click('#stages [data-step="4"]')
    screenshot(page,label+'-wastewater','#leave')
    if label=='1440x900':
        page.click('#animate')
        page.wait_for_timeout(350)
        perf[label]['flow_submissions_per_second']=page.evaluate("""async()=>{
          const c=document.querySelector('#model'),n=Number(c.dataset.frame),t=performance.now();
          await new Promise(r=>setTimeout(r,2500));
          return +((Number(c.dataset.frame)-n)*1000/(performance.now()-t)).toFixed(1)
        }""")
        assert perf[label]['flow_submissions_per_second']>0
        page.click('#animate')
        page.wait_for_timeout(350)
        frame=canvas.get_attribute('data-frame')
        page.wait_for_timeout(350)
        assert frame==canvas.get_attribute('data-frame'), 'paused model still painting'
    for symbol in ('H2O','Fe','Ca','Si','Cu'):
        page.click(f'[data-mode="{symbol}"]')
        screenshot(page,label+'-study-'+symbol,'#leave')
        if symbol=='H2O':
            expect(page.locator('#concept')).to_contain_text('104.5')
            continue
        crystal=canvas.screenshot()
        page.click('#part')
        assert canvas.screenshot()!=crystal
        screenshot(page,label+'-part-'+symbol,'#leave')
        assert page.locator('#study').evaluate('e=>e.scrollWidth<=e.clientWidth+1')
    page.click('#element-link')
    expect(page.locator('#matter-title')).to_contain_text('Copper')
    page.click('[data-study=current]')
    expect(page.locator('#study-type')).to_contain_text('Copper')
    page.click('#forward')
    page.click('#realm-link')
    expect(page.locator('#realm-selection')).to_have_text('Energy')
    page.click('#launch-earth')
    page.wait_for_selector('#coordinates')
    page.click('#more')
    expect(page.locator('#magnification')).to_have_text('1.25×')
    page.click('#less')
    page.click('#totals')
    page.select_option('#place',label='India')
    page.select_option('#epoch','2010')
    expect(page.locator('#place-value')).to_contain_text('India · 2010')
    expect(page.locator('#ocean-layer-status')).to_contain_text('2010',timeout=20000)
    screenshot(page,label+'-country-instrument','#collapse')
    page.click('#instrument [data-study=use]')
    expect(page.locator('#study-geography')).to_contain_text('India · 2010')
    page.click('#map-link')
    expect(page.locator('#place-value')).to_contain_text('India · 2010')
    page.keyboard.press('Escape')
    expect(page.locator('#orbit')).not_to_be_visible()
    screenshot(page,label+'-fieldwork','#fieldwork')
    screenshot(page,label+'-research','.research')


def fallback_model(page, origin):
    page.add_init_script("""const original=HTMLCanvasElement.prototype.getContext;
        HTMLCanvasElement.prototype.getContext=function(t,...args){
          return t==='webgl2'?null:original.call(this,t,...args)
        }""")
    page.goto(origin+'/explore/')
    page.click('#day-launch')
    expect(page.locator('#day-fallback')).to_be_visible()
    page.click('#day-sites button:nth-child(2)')
    page.select_option('#day-season','-23.44')
    expect(page.locator('#day-active')).to_contain_text('100.0 m³')
    page.select_option('#day-pack','10')
    page.click('#day-storage')
    expect(page.locator('#unavailable')).to_be_visible()
    expect(page.locator('#reserve-water')).to_have_text('160.4 m³')
    page.click('#cell-view')
    page.click('#store-charge')
    expect(page.locator('#half-reaction')).to_contain_text('LiFePO₄ →')
    page.keyboard.press('Escape')
    expect(page.locator('#day-storage')).to_be_focused()
    page.keyboard.press('Escape')
    page.click('.hero-actions [data-study=water]')
    expect(page.locator('#unavailable')).to_be_visible()
    page.click('#stages [data-step="2"]')
    expect(page.locator('#balance-result')).to_contain_text('85 m³')
    page.click('[data-mode=Si]')
    expect(page.locator('#study-title')).to_have_text('Diamond cubic')
    page.click("#study-nav [data-scale-view=rain]")
    page.locator("#sealed").press("Home")
    expect(page.locator("#spilled")).to_have_text("0 m³")
    page.click("#section-view")
    expect(page.locator("#feature-text")).to_contain_text("Calcium")
    page.click("#study-nav [data-scale-view=water]")
    page.click("#waste-door")
    page.click('#works-stops [data-stop="4"]')
    expect(page.locator('#works-result')).to_have_text('10 kg/day')
    expect(page.locator('#works-pins')).to_be_hidden()
    page.click("#study-nav [data-scale-view=bridge]")
    page.locator("#truck-x").press("End")
    expect(page.locator("#reaction-b")).to_have_text("200 kN")
    page.click("#joint-view")
    expect(page.locator("#gross-area")).to_have_text("13,920 mm²")
    page.click('#study-nav [data-scale-view=power]')
    page.click('#power-solar')
    page.locator('#sun-hour').press('Home')
    expect(page.locator('#solar-flow')).to_have_text('0.0 m³/h')
    page.click('#module-view')
    page.click('#peel button:nth-child(4)')
    expect(page.locator('#layer-name')).to_have_text('Cells and conductors')


def motion_and_keyboard(page, origin):
    page.goto(origin+'/explore/')
    page.click('#launch-earth')
    earth=page.locator('canvas[data-earth-globe]')
    expect(earth).to_have_attribute('data-earth-state','running',timeout=15000)
    page.click('#instrument [data-study=use]')
    expect(earth).to_have_attribute('data-earth-state','paused')
    expect(page.locator('#animate')).to_have_text('Pause flow')
    page.click('#stages [data-step="4"]')
    page.emulate_media(reduced_motion='reduce')
    expect(page.locator('#animate')).to_have_text('Play flow')
    page.wait_for_timeout(500)
    frame=page.locator('#model').get_attribute('data-frame')
    page.wait_for_timeout(500)
    assert page.locator('#model').get_attribute('data-frame')==frame
    page.keyboard.press('Escape')
    expect(page.locator('#instrument [data-study=use]')).to_be_focused()
    page.keyboard.press('Escape')
    expect(page.locator('#launch-earth')).to_be_focused()
    page.keyboard.press('/')
    page.fill('#term','Tank storage')
    page.keyboard.press('Enter')
    expect(page.locator('#balance')).to_be_visible()
    page.locator('#model').evaluate("c=>c.getContext('webgl2').getExtension('WEBGL_lose_context').loseContext()")
    expect(page.locator('#unavailable')).to_be_visible()
    page.click('#stages [data-step="5"]')
    expect(page.locator('#concept')).to_contain_text('permit')
