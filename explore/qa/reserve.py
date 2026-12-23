"""Cross-check terminal energy, stored energy, hydraulic work and continuity."""
from playwright.sync_api import expect


def reserve_math(page):
    return page.evaluate("""async()=>{
      const {dispatch,profile,light}=await import('./studio/sunlight.js');
      const {supply}=await import('./studio/supply.js');
      const {cell,cabinet}=await import('./studio/reserve-model.js');
      const check=(c,m)=>{if(!c)throw Error(m)};
      const near=(x,y)=>check(Number.isFinite(x)&&Math.abs(x-y)<1e-7,x+' != '+y);
      for(const reverse of [true,false]){
        const mesh=cell(reverse);
        check(mesh.length%33===0&&mesh.every(Number.isFinite),'Cell mesh');
        for(const capacity of [0,5,10,15,20]){
          const rack=cabinet(capacity,reverse);
          check(rack.length%33===0&&rack.every(Number.isFinite),'Rack mesh');
        }
      }
      let cases=0,charged=false,spent=false;
      for(const capacity of [0,5,10,15,20])for(let initial=0;initial<=100;initial+=10)
      for(const area of [10,20,30,40])for(const latitude of [-90,-34,0,55,90])
      for(const start of [0,8.45,12,21.25])for(const declination of [-23.44,0,23.44]){
        const config={capacity,initial,area,latitude,start,declination,tilt:25};
        const steps=dispatch(config),rates=profile(config);
        near(steps.length,24);
        let energy=capacity*initial/100,water=100,missed=0;
        for(const [i,s] of steps.entries()){
          near(energy,s.before);
          near(s.pv,light(config,start+(i+.5)/4).kw/4);
          check(s.energy>=0&&s.energy<=capacity,'Storage range');
          check(s.discharge>=0&&s.charge>=0&&s.discharge<=1&&s.charge<=1,'Power limit');
          near(s.discharge*s.charge,0);
          check(s.loss>=0&&s.unused>=0&&s.rate>=0&&s.rate<=60+1e-7,'Negative loss or invalid flow');
          near(s.pv+energy,s.energy+s.pump+s.loss+s.unused);
          near(s.rate,rates[i]);
          near(s.rate*1000*9.81*30/3600000,s.pump*4*.65);
          energy+=s.charge*.95-s.discharge/.95;
          near(s.energy,energy);
          if(!capacity)near(s.rate,light(config,s.hour).rate);
          if(s.charge>0){charged=true;check(s.rate>=40-1e-7,'Premature charging')}
          if(s.discharge>0){spent=true;check(s.rate<=40+1e-7,'Excess discharge')}
          water+=s.rate/4-10;
          missed+=Math.max(0,-water);
          water=Math.min(200,Math.max(0,water));
        }
        const result=supply(6,6,rates);
        near(result.stored,water);near(result.unmet,missed);
        near(result.stored+result.delivered,100+result.accepted);
        cases++;
      }
      check(charged&&spent,'Both directions required');
      return cases;
    }""")


def reserve(page,origin,label,screenshot):
    page.goto(origin+'/explore/')
    page.click('#day-launch')
    page.wait_for_selector('#sun-earth[data-draws]')
    page.click('#day-pin')
    page.click('#day-sites button:nth-child(4)')
    expect(page.locator('#day-active')).to_contain_text('105.7 m³')
    page.select_option('#day-pack','10')
    expect(page.locator('#day-active')).to_contain_text('166.1 m³')

    def shot(name,target='#leave'):
        dialog='#study' if page.locator('#study').is_visible() else '#day-world'
        page.locator(dialog).evaluate("e=>e.scrollTop=0")
        page.evaluate('()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))')
        assert page.locator(dialog).evaluate("e=>e.scrollWidth<=e.clientWidth+1")
        screenshot(page,label+'-reserve-'+name,target)

    shot('earth','#day-sites')
    page.click('#day-transfer')
    expect(page.locator('#sun-time')).to_have_text('01:05')
    page.click('#reserve-door')
    expect(page.locator('#model')).to_be_visible()
    expect(page.locator('#direct-water')).to_have_text('105.7 m³')
    expect(page.locator('#reserve-water')).to_have_text('166.1 m³')
    page.locator('#pack-hour').press('Home')
    expect(page.locator('#energy-left')).to_have_text('8.00 kWh')
    shot('rack')
    page.click('#animate')
    expect(page.locator('#energy-left')).not_to_have_text('8.00 kWh')
    page.click('#animate')
    page.click('#drawer-view')
    shot('drawer')
    page.click('#cell-view')
    expect(page.locator('#element-link')).to_have_text('Catalog · Li')
    shot('cell')
    page.click('#animate')
    expect(page.locator('#animate')).to_have_text('Pause paths')
    page.click('#store-charge')
    expect(page.locator('#half-reaction')).to_contain_text('LiFePO₄ →')
    for symbol in ['Li','C','Cu','P','Al','Fe']:
        page.locator('#cell-parts').get_by_role('button',name=symbol,exact=True).click()
        expect(page.locator('#element-link')).to_have_text('Catalog · '+symbol)
    shot('phosphate')
    page.click('#forward')
    expect(page.locator('#study-title')).to_have_text('Body-centered cubic')
    shot('iron')
    page.click('#return-context')
    expect(page.locator('#store-charge')).to_have_attribute('aria-pressed','true')
    page.click('#rack-view')
    page.locator('#pack-hour').press('End')
    expect(page.locator('#energy-left')).to_have_text('0.00 kWh')
    page.click('#size-options summary')
    expect(page.locator('#minimum-pack')).to_contain_text('None')
    page.locator('#pack-start').press('End')
    expect(page.locator('#minimum-pack')).to_contain_text('20 kWh')
    page.click('#capacity-compare button:last-child')
    expect(page.locator('#reserve-water')).to_have_text('240.0 m³')
    shot('sizing','#size-options')
    page.locator('#pack-start').press('ArrowLeft')
    page.locator('#pack-start').press('ArrowLeft')
    page.click('#capacity-compare button:nth-child(3)')
    page.click('#use-reserve')
    expect(page.locator('#pv-snapshot')).to_contain_text('10 kWh at 80%')
    expect(page.locator('#missed')).to_have_text('73.85 m³')
    shot('grid')
    page.click('#to-tank')
    expect(page.locator('#linked-value')).to_contain_text('73.85 m³ unmet')
    shot('district')
    page.click('#day-back')
    expect(page.locator('#day-pack')).to_have_value('10')
    page.click('#day-sites button:nth-child(1)')
    page.click('#day-storage')
    expect(page.locator('#pack-size')).to_be_visible()
    page.locator('#pack-size').press('Home')
    expect(page.locator('#drawer-view')).to_be_disabled()
    page.click('#day-back')
    expect(page.locator('#day-storage')).to_be_focused()
    expect(page.locator('#day-pack')).to_have_value('0')
    expect(page.locator('#day-active')).to_contain_text('158.3 m³')
