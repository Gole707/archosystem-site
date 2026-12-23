"""One cohort, many projections. Verify continuity independently of playback speed."""
from playwright.sync_api import expect


def ready(page):
    page.locator('#model').evaluate("""async c=>{
      const frame=()=>new Promise(resolve=>requestAnimationFrame(resolve));
      await frame();await frame();
      const gl=c.getContext('webgl2');
      gl.finish();
      await frame();
      if(gl.getError())throw Error('Model WebGL error');
    }""")


def conservation(page):
    return page.evaluate("""async()=>{
      const {flowline,blend}=await import('./studio/flowline.js');
      const {clarifier}=await import('./studio/clarifier.js');
      const mesh=clarifier();
      if(!mesh.length||mesh.length%33||!mesh.every(Number.isFinite))throw Error('Bad clarifier geometry');
      const check=(a,b)=>{if(!Number.isFinite(a+b)||Math.abs(a-b)>1e-7)throw Error(a+' != '+b)};
      let cases=0;
      for(const latitude of [-90,-33.9,38.7,90])for(const start of [1,9,22])
      for(const capacity of [0,20])for(const diameter of [65,150])
      for(const limit of [0,18,40])for(const buffer of [0,80])for(const capture of [0,60,100]){
        const settings={latitude,start,capacity,diameter,limit,buffer,capture,
          share:80,concentration:220,area:30,tilt:25,initial:80,declination:23.44};
        const series=flowline(settings);
        check(series.length,28);
        for(const {tick,row,solids,supply,streams,charge,generated,pumping} of series){
          check(100+supply.accepted,supply.stored+supply.delivered);
          check(supply.delivered+supply.unmet,Math.min(tick,24)*10);
          check(supply.delivered,streams.reduce((a,b)=>a+b,0));
          check(row.arrived,row.sent+row.stored+row.excess);
          check(row.delivered*.8,row.arrived+row.transit);
          check(solids.settled+solids.remaining,row.sent*.22);
          check(solids.settled,row.sent*.22*capture/100);
          for(const removal of [0,75,100])for(const rate of [0,100,500]){
            const result=blend({row,solids,tick},removal,rate);
            check(result.released+result.captured,solids.remaining);
            check(result.captured,solids.remaining*removal/100);
            const upstream=rate*tick/4,volume=upstream+row.sent;
            check(result.upstream,upstream);
            if(volume)check(result.concentration*volume,result.released*1000+5*upstream);
            else if(result.concentration!==null)throw Error("Dry mixture has no concentration");
          }
          if(streams.some(v=>v< -1e-7)||charge<0||charge>capacity||pumping>generated+capacity*.8+1e-7)
            throw Error('Water or energy bound');
          if(tick===27)check(row.transit,0);
          cases++;
        }
      }
      return cases;
    }""")


def trace(page,origin,label,screenshot):
    page.goto(origin+'/explore/')
    page.click('#day-launch')
    page.click('#trace-launch')
    expect(page.locator('#study-title')).to_have_text('Harvesting daylight')
    def shot(name):
        page.locator('#study').evaluate('s=>s.scrollTop=0')
        ready(page)
        assert page.locator('#study').evaluate('s=>s.scrollWidth<=s.clientWidth+1')
        screenshot(page,label+'-trace-'+name,'#leave')
    def visit(n):
        page.click(f'#trace-nav button:nth-child({n})')
    expect(page.locator('#trace-time')).to_be_in_viewport()
    shot('solar')
    page.click('#trace-pin')
    page.locator('#trace-time').press('End')
    expect(page.locator('#trace-solar')).to_have_text('21:09 solar')
    page.locator('#trace-input').press('End')
    expect(page.locator('#trace-delta')).not_to_contain_text('· 0.0 m³ delivered')
    visit(3)
    shot('supply')
    delivered=page.locator('#trace-sent').text_content()
    visit(4)
    shot('sewer')
    page.locator('#trace-input').press('Home')
    expect(page.locator('#trace-in')).to_have_text('0.0 m³')
    expect(page.locator('#trace-kg')).to_have_text('0.00 kg')
    page.locator('#trace-input').press('End')
    visit(5)
    expect(page.locator('#trace-sent')).to_have_text(delivered)
    page.locator('#trace-input').press('End')
    solids=page.locator('#trace-kg').text_content()
    assert float(solids.split()[0])>0
    shot('settling')
    page.click('#plate')
    shot('section')
    page.click('#plate')
    page.click('#trace-open')
    expect(page.locator('#batch-mass')).to_contain_text(solids+' to solids')
    expect(page.locator('#day-back')).to_have_text('Journey')
    shot('plant')
    page.click('#day-back')
    expect(page.locator('#trace-kg')).to_have_text(solids)
    visit(6)
    page.click('#trace-picks button:nth-child(2)')
    expect(page.locator('#study-title')).to_have_text('Silicon lattice')
    shot('crystal')
    page.click('#trace-earth')
    expect(page.locator('#trace-launch')).to_be_focused()
    page.click('#trace-launch')
    expect(page.locator('#trace-kg')).to_have_text(solids)
    expect(page.locator('#study-title')).to_have_text('Silicon lattice')
    expect(page.locator('#trace-time')).to_have_value('27')
    page.click('#trace-play')
    expect(page.locator('#trace-time')).not_to_have_value('27')
    page.click('#trace-play')
    page.click('#leave')
    page.click('#day-close')


def world(page,origin,label,screenshot):
    page.goto(origin+'/explore/')
    page.click('#day-launch')
    page.click('#region')
    page.wait_for_selector('#region-lines[data-eye]')
    expect(page.locator('#world-launch')).to_be_visible()
    screenshot(page,label+'-regional','#day-close')
    globe=page.locator('#sun-earth')
    rect=globe.bounding_box()
    globe.click(position={'x':.6*rect['width'],'y':.5*rect['height']})
    expect(page.locator('#day-coords')).to_contain_text('5.1° W')
    page.click('#day-sites button:first-child')
    page.click('#world-launch')
    def shot(name):
        ready(page)
        assert page.locator('#study').evaluate('s=>s.scrollWidth<=s.clientWidth+1')
        screenshot(page,label+'-world-'+name,'#leave')
    expect(page.locator('#world-pins button')).to_have_count(5)
    shot('district')
    page.click('#world-pins button:last-child')
    quick=page.locator('#river-quick')
    expect(quick).to_contain_text('7.04 mg/L')
    expect(quick).to_be_in_viewport()
    shot('river')
    page.select_option('#trace-var','riverRate')
    page.locator('#trace-input').press('Home')
    expect(quick).to_contain_text('22.00 mg/L')
    page.locator('#trace-time').press('Home')
    expect(quick).to_contain_text('No water')
    page.locator('#trace-time').press('End')
    page.click('#trace-picks button:last-child')
    page.locator('#study').evaluate('s=>s.scrollTop=0')
    shot('ports')
    page.click('#trace-open')
    expect(page.locator('#study-title')).to_have_text('Separating solids')
    page.click('#trace-nav button:nth-child(7)')
    page.click('#world-pins button:nth-child(2)')
    expect(page.locator('#study-title')).to_have_text('Gravity to the tap')
    expect(page.locator('#trace-time')).to_have_value('27')
    page.click('#trace-earth')
    expect(page.locator('#world-launch')).to_be_focused()
    page.click('#day-close')
