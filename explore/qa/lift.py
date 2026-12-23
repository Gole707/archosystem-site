"""Water lift, independent energy checks and cross-scene continuity."""
from playwright.sync_api import expect


def lift_math(page):
    return page.evaluate("""async()=>{
      const {flowAt,duty,powerAt}=await import('./studio/hydraulics.js');
      const {dispatch}=await import('./studio/sunlight.js');
      const {pump,valley}=await import('./studio/lift-model.js');
      const near=(x,y)=>{if(!(Math.abs(x-y)<1e-7))throw Error(x+' vs '+y)};
      for(const m of [pump(),valley({rise:60,diameter:80}),valley({rise:10,diameter:200})])
        if(m.length%33||!m.every(Number.isFinite))throw Error('Invalid geometry');
      let count=0;
      for(let rise=10;rise<=60;rise+=5)for(const length of [250,1000,2000]){
        for(const diameter of [80,100,125,150,200]){
          const route={rise,length,diameter};
          const power=rate=>{
            const d=diameter/1000,q=rate/3600;
            return q*(9.81*rise+(3+.02*length/d)*8*q*q/(Math.PI**2*d**4))/.65;
          };
          for(let rate=0;rate<=60;rate++){
            near(duty(rate,route).kw,power(rate));
            near(flowAt(power(rate),route),rate);
            count++;
          }
          near(flowAt(powerAt(60,route)+1,route),60);
          for(const capacity of [0,10,20])for(const start of [0,9,17]){
            const settings={route,start,capacity,latitude:39,area:50,tilt:25,declination:0};
            for(const s of dispatch(settings)){
              near(s.pv+s.discharge,s.charge+s.unused+power(s.rate)/4);
              near(s.before+s.pv,s.energy+s.loss+s.unused+s.pump);
              if(s.rate<0||s.rate>60||s.unused<0)throw Error('Flow limits');
              count++;
            }
          }
        }
      }
      return count;
    }""")


def lift(page,origin,label,screenshot):
    page.goto(origin+'/explore/')
    page.click('#day-launch')
    page.wait_for_selector('#sun-earth[data-draws]')
    page.click('#day-pin')
    page.click('#day-sites button:nth-child(4)')
    page.select_option('#day-pack','10')
    page.click('#day-lift')
    expect(page.locator('#lift-base')).to_have_text('166.1 m³')
    expect(page.locator('#lift-duty')).to_contain_text('50.71 m head')

    def shot(name,target='#leave'):
        page.locator('#study').evaluate('e=>e.scrollTop=0')
        page.evaluate('()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))')
        assert page.locator('#study').evaluate("e=>e.scrollWidth<=e.clientWidth+1")
        screenshot(page,label+'-lift-'+name,target)

    shot('valley')
    page.click('#animate')
    expect(page.locator('#animate')).to_have_text('Pause flow')
    page.click('#impeller-view')
    expect(page.locator('#animate')).to_have_text('Play rotor')
    shot('pump')
    page.click('#animate')
    page.wait_for_timeout(500)
    page.click('#animate')
    for key,symbol in [('eye','O'),('wheel','Fe'),('coil','Cu')]:
        page.click('#'+key)
        expect(page.locator('#element-link')).to_contain_text(symbol)
    shot('coil')
    page.click('#pump-matter')
    expect(page.locator('#study-type')).to_contain_text('Cu')
    page.click('#return-context')
    expect(page.locator('#coil')).to_have_attribute('aria-pressed','true')
    page.click('#valley-view')
    page.locator('#rise').press('End')
    page.locator('#pipe-run').press('End')
    page.select_option('#bore','80')
    small=page.inner_text('#lift-water')
    page.select_option('#bore','150')
    large=page.inner_text('#lift-water')
    assert float(small.split()[0])<float(large.split()[0])<166.1
    page.locator('#duty-rate').press('Home')
    expect(page.locator('#lift-duty')).to_contain_text('60.00 m head')
    expect(page.locator('#lift-water')).to_have_text(large)
    page.locator('#duty-rate').press('End')
    shot('curve','#head-chart')
    page.click('#use-lift')
    page.click('#day-back')
    expect(page.locator('#day-active')).to_contain_text(large)
    expect(page.locator('#day-summary')).to_contain_text('150 mm bore')
    page.click('#day-storage')
    expect(page.locator('#reserve-water')).to_have_text(large)
    page.click('#battery-lift')
    page.click('#lift-grid')
    expect(page.locator('#pv-snapshot')).to_contain_text('60 m rise · 2000 m pipe · 150 mm bore')
    missed=page.inner_text('#missed')
    assert abs(240-float(large.split()[0])-float(missed.split()[0]))<.06
    shot('grid')
    page.click('#to-tank')
    expect(page.locator('#linked-value')).to_contain_text(missed)
    shot('district')
    page.click('#day-back')
    page.click('#day-transfer')
    expect(page.locator('#station-lift')).to_contain_text('150 mm bore')
    page.click('#station-lift')
    page.click('#lift-reset')
    page.click('#day-back')
    expect(page.locator('#day-active')).to_contain_text('166.1 m³')
