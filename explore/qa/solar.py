"""Solar geometry, pump energy, time-dependent storage and connected views."""
from playwright.sync_api import expect


def solar_math(page):
    return page.evaluate("""async()=>{
      const {light,profile}=await import('./studio/sunlight.js');
      const {station,laminate}=await import('./studio/array.js');
      const {supply}=await import('./studio/supply.js');
      const near=(a,b)=>{if(!Number.isFinite(a)||Math.abs(a-b)>1e-7)throw Error(a+' != '+b)};
      const flat={latitude:0,tilt:0,declination:0,area:30};
      near(light(flat,12).kw,4.8);
      near(light(flat,12).rate,4.8*3600*.65/294.3);
      near(light({...flat,latitude:90,declination:-23.44},12).rate,0);
      near(light({...flat,latitude:90,declination:23.44},0).altitude,23.44);
      for(let i=0;i<5;i++)if(!laminate(i).every(Number.isFinite))throw Error('Invalid module');
      let count=0;
      for(const area of [10,20,30,40])for(const tilt of [0,25,75]){
        if(!station({area,tilt,latitude:-45}).every(Number.isFinite))throw Error('Invalid rack');
        for(const latitude of [-90,-66,-35,0,35,66,90])for(const declination of [-23.44,0,23.44]){
          const site={latitude,declination,area,tilt},rates=profile(site);
          for(let i=0;i<=96;i++){
            const t=i/4,p=light(site,t);
            near(Math.hypot(...p.sun),1);
            near(p.rate,light(site,24-t).rate);
            if(latitude)near(p.rate,light({...site,latitude:-latitude,declination:-declination},t).rate);
            if(p.altitude<=0)near(p.rate,0);
            if(p.kw<0||p.kw>area*.16+1e-8||p.rate>60)throw Error('Outside physical bounds');
          }
          for(let hour=0;hour<=6;hour+=.25)for(let outage=0;outage<=6;outage+=.5){
            const {stored,delivered,accepted,unmet}=supply(hour,outage,rates);
            near(stored+delivered,100+accepted);
            near(delivered+unmet,40*hour);
            if(stored<0||stored>200||unmet<0)throw Error('Storage bounds');
            count++;
          }
        }
      }
      return count;
    }""")


def solar(page,origin,label,screenshot):
    page.goto(origin+'/explore/')
    page.click('#launch-earth')
    page.wait_for_selector('#coordinates')
    page.evaluate("async()=> (await import('./orientation.js')).apply(12,55)")
    page.wait_for_function("()=>document.querySelector('[data-earth-globe]').dataset.earthLatitude==='55'")
    page.click('#sun-door')
    expect(page.locator('#sun-lat')).to_have_value('55')
    expect(page.locator('#model')).to_be_visible()
    expect(page.locator('#animate')).to_have_text('Play day')

    def shot(name,target='#leave'):
        page.locator('#study').evaluate("e=>e.scrollTop=0")
        page.evaluate('()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))')
        assert page.locator('#study').evaluate("e=>e.scrollWidth<=e.clientWidth+1")
        screenshot(page,label+'-'+name,target)

    page.select_option('#season','23.44')
    shot('solar')
    page.locator('#sun-hour').press('Home')
    expect(page.locator('#solar-flow')).to_have_text('0.0 m³/h')
    shot('night')
    page.click('#animate')
    expect(page.locator('#sun-time')).not_to_have_text('00:00')
    page.click('#animate')
    page.locator('#sun-hour').evaluate("e=>{e.value=5;e.dispatchEvent(new Event('input'))}")
    shot('dawn')
    page.locator('#sun-hour').evaluate("e=>{e.value=12;e.dispatchEvent(new Event('input'))}")
    page.click('#module-view')
    shot('laminate')
    page.click('#peel button:nth-child(4)')
    expect(page.locator('#layer-name')).to_have_text('Cells and conductors')
    shot('contacts')
    page.click('#forward')
    expect(page.locator('#module-notes')).to_be_hidden()
    expect(page.locator('#study-title')).to_have_text('Diamond cubic')
    shot('pv-silicon')
    page.click('#return-context')
    expect(page.locator('#peel button:nth-child(4)')).to_have_attribute('aria-pressed','true')
    page.click('#array-view')
    expect(page.locator('#sun-hour')).to_have_value('12')
    shot('solar-controls','#solar-meter')
    page.click('#apply-sun')
    expect(page.locator('#stored')).to_have_text('69.38 m³')
    shot('solar-backup')
    page.click('#to-tank')
    expect(page.locator('#linked-value')).to_contain_text('69.38 m³ stored')
    shot('solar-storage')
    page.click('#edit-grid')
    page.click('#power-solar')
    page.select_option('#season','-23.44')
    page.locator('#sun-lat').press('End')
    expect(page.locator('#solar-yield')).to_contain_text('0.0 m³ available')
    page.click('#study-nav [data-scale-view=power]')
    expect(page.locator('#stored')).to_have_text('69.38 m³')
    page.click('#power-solar')
    page.click('#apply-sun')
    expect(page.locator('#missed')).to_have_text('140 m³')
