"""Verify the orbit, local clock and solar-to-storage handoff."""
from playwright.sync_api import expect


def daylight_math(page):
    return page.evaluate("""async()=>{
      const {duration,meridian,overhead,clock,evaluate}=await import('./studio/daylight.js');
      const {light}=await import('./studio/sunlight.js');
      const rad=Math.PI/180;
      const near=(a,b,epsilon=1e-7)=>{
        if(!Number.isFinite(a)||Math.abs(a-b)>epsilon)throw Error(a+' != '+b);
      };
      near(duration(90,0),0);
      near(duration(69.6,23.44),24);
      near(duration(-69.6,23.44),0);
      near(meridian(181),-179);
      if(clock(23.999)!=='00:00'||clock(-.25)!=='23:45')throw Error('Invalid time wrap');
      let count=0;
      for(const declination of [-23.44,0,23.44]){
        const config={area:30,tilt:25,declination};
        for(const latitude of [-90,-69.6,-55,-23.4,0,23.4,55,69.6,90]){
          const day=duration(latitude,declination);
          if(day>0&&day<24){
            const noon=light({...config,latitude},12);
            near(noon.altitude,90-Math.abs(latitude-declination),.00001);
            near(light({...config,latitude},12-day/2).altitude,0);
            near(light({...config,latitude},12+day/2).altitude,0);
          }
          for(const longitude of [-180,-170.2,-9.1,0,36.8,151.2,180]){
            const site={longitude,latitude};
            for(let h=0;h<24;h+=.25){
              const v=evaluate(site,h,config);
              const xyz=overhead(site,h,declination);
              near(Math.hypot(...xyz),1);
              near(xyz[2],Math.sin(v.altitude*rad),.0022);
              near(v.stored+v.delivered,v.accepted+100);
              near(v.unmet+v.delivered,240);
              near(v.rates.length,24);
              // Independently integrate using the incidence of a plane at
              // effective latitude (latitude minus signed panel tilt).
              let tank=100,missed=0;
              for(let i=0;i<24;i++){
                const t=(v.hour+(i+.5)/4-12)*15*rad;
                const dot=p=>Math.sin(p*rad)*Math.sin(declination*rad)+Math.cos(p*rad)*Math.cos(declination*rad)*Math.cos(t);
                const incidence=dot(latitude)>1e-8?Math.max(0,dot(latitude+(latitude<0?25:-25))):0;
                const flow=incidence*4.8*.65*3600/(9.81*30);
                near(v.rates[i],flow);
                tank+=flow/4-10;
                if(tank<0){missed-=tank;tank=0}
                tank=Math.min(tank,200);
              }
              near(v.unmet,missed);near(v.stored,tank);
              count++;
            }
          }
        }
      }
      return count;
    }""")


def daylight(page,origin,label,screenshot):
    page.goto(origin+'/explore/')
    page.click('#day-launch')
    globe=page.locator('#sun-earth')
    page.wait_for_function("()=>+document.getElementById('sun-earth').dataset.draws>0")
    expect(page.locator('#day-local')).to_have_text('14:24')
    expect(page.locator('#day-length')).to_have_text('12.0 h')

    def shot(name,target='#day-close'):
        dialog='#study' if page.locator('#study').is_visible() else '#day-world'
        page.locator(dialog).evaluate("e=>e.scrollTop=0")
        page.evaluate('()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))')
        assert page.locator(dialog).evaluate("e=>e.scrollWidth<=e.clientWidth+1")
        screenshot(page,label+'-'+name,target)

    shot('daylight')
    globe.press('Shift+ArrowRight')
    expect(page.locator('#day-coords')).to_contain_text('8.1° W')
    globe.click(position={'x':globe.bounding_box()['width']*.6,'y':globe.bounding_box()['height']*.5})
    expect(page.locator('#day-coords')).not_to_contain_text('8.1° W')
    page.click('#day-sites button:nth-child(1)')
    page.click('#day-pin')
    page.click('#day-sites button:nth-child(4)')
    expect(page.locator('#day-local')).to_have_text('01:05')
    expect(page.locator('#day-active')).to_contain_text('105.7 m³')
    expect(page.locator('#day-saved')).to_contain_text('158.3 m³')
    shot('night-side')
    shot('day-comparison','#day-sites')
    page.click('#day-swap')
    expect(page.locator('#day-name')).to_have_text('Lisbon')
    page.click('#day-sites button:nth-child(2)')
    page.select_option('#day-season','23.44')
    expect(page.locator('#day-length')).to_have_text('24.0 h')
    shot('midnight-sun')
    page.select_option('#day-season','-23.44')
    expect(page.locator('#day-length')).to_have_text('0.0 h')
    expect(page.locator('#day-active')).to_contain_text('100.0 m³')
    page.click('#day-play')
    expect(page.locator('#day-time')).not_to_have_text('15:00')
    page.click('#day-play')
    page.click('#day-grid')
    page.click('#day-coords')
    page.fill('#day-lat','0')
    page.fill('#day-lon','90')
    page.click('#set-site button')
    page.locator('#day-hour').evaluate("e=>{e.value=900;e.dispatchEvent(new Event('input'))}")
    expect(page.locator('#day-local')).to_have_text('21:00')
    page.click('#day-transfer')
    expect(page.locator('#sun-time')).to_have_text('21:00')
    expect(page.locator('#pv-wrap')).to_have_attribute('width','45')
    expect(page.locator('#solar-yield')).to_contain_text('03:00 next day')
    page.click('#day-back')
    page.click('#day-sites button:nth-child(3)')
    page.select_option('#day-season','0')
    page.locator('#day-hour').evaluate("e=>{e.value=360;e.dispatchEvent(new Event('input'))}")
    expect(page.locator('#day-local')).to_have_text('08:27')
    shot('morning')
    page.click('#day-transfer')
    expect(page.locator('#study-nav')).to_contain_text('Nairobi')
    expect(page.locator('#sun-time')).to_have_text('08:27')
    expect(page.locator('#solar-yield')).to_contain_text('08:27–14:27')
    shot('local-station','#leave')
    page.click('#module-view')
    shot('local-module','#leave')
    page.click('#forward')
    expect(page.locator('#study-title')).to_have_text('Diamond cubic')
    shot('local-silicon','#leave')
    page.click('#return-context')
    page.click('#array-view')
    page.click('#apply-sun')
    expect(page.locator('#pv-snapshot')).to_contain_text('08:27 start')
    stored=page.locator('#stored').inner_text()
    shot('local-grid','#leave')
    page.click('#to-tank')
    expect(page.locator('#linked-value')).to_contain_text(stored)
    shot('local-tank','#leave')
    page.click('#study-nav [data-scale-view=earth]')
    expect(page.locator('#day-name')).to_have_text('Nairobi')
    expect(page.locator('#day-transfer')).to_be_focused()
    page.keyboard.press('Escape')
    expect(page.locator('#day-launch')).to_be_focused()
    page.click('#launch-earth')
    page.wait_for_selector('#coordinates')
    page.evaluate("async()=> (await import('./orientation.js')).apply(20,45)")
    page.wait_for_function("()=>document.querySelector('[data-earth-globe]').dataset.earthLatitude==='45'")
    page.click('#day-center')
    expect(page.locator('#day-coords')).to_contain_text('45.0° N')
    page.keyboard.press('Escape')
    expect(page.locator('#day-center')).to_be_focused()
