"""Validate branch energy, rationing and the six-hour reservoir ledger."""
from playwright.sync_api import expect


def service_math(page):
    return page.evaluate("""async()=>{
      const {branches,distribution,service}=await import('./studio/gravity.js');
      const {districtModel}=await import('./studio/district-model.js');
      const near=(x,y)=>{if(!(Math.abs(x-y)<1e-7))throw Error(x+' vs '+y)};
      for(const cut of [true,false]){
        const mesh=districtModel(cut);
        if(mesh.length%33||!mesh.every(Number.isFinite))throw Error('District geometry');
      }
      let count=0;
      for(const diameter of [65,80,100,125,150]){
        const lines=branches(diameter);
        for(let stored=0;stored<=200;stored++){
          for(const inlet of [0,10,25,40,60]){
            const s=service(stored,inlet,lines);
            // Independent root search for flow consistent with pressure.
            const expected=lines.map(({demand,length,elevation})=>{
              let lo=0,hi=demand;
              const d=diameter/1000,area=Math.PI*d*d/4;
              for(let j=0;j<42;j++){
                const q=(lo+hi)/2;
                const pressure=24+stored/25-elevation-(.02*length/d+3)*(q/3600/area)**2/19.62;
                if(pressure>=10*(q/demand)**2)lo=q;
                else hi=q;
              }
              return lo;
            });
            const sum=expected.reduce((a,b)=>a+b);
            near(s.rate,Math.min(sum,inlet+60*stored));
            s.outlets.forEach((o,i)=>{
              near(o.rate,expected[i]*Math.min(1,(inlet+60*stored)/sum));
              if(o.residual!==null)near(o.fraction,Math.min(1,Math.sqrt(o.residual/10)));
              else if(inlet+60*stored>=sum)throw Error('False rationing');
              count++;
            });
          }
        }
        for(let duration=0;duration<=24;duration++)for(let value=0;value<=60;value+=5){
          const rates=Array.from({length:24},(_,i)=>i<duration?value:60);
          const frames=distribution(rates,diameter);
          frames.forEach((s,i)=>{
            near(s.accepted+s.curtailed,rates.slice(0,i).reduce((a,b)=>a+b,0)/4);
            near(100+s.accepted,s.stored+s.delivered);
            near(s.delivered+s.unmet,i*10);
            if(s.stored<0||s.stored>200||s.rate>40||s.unmet<0)throw Error('Limits');
            if(i&&s.unmet+1e-7<frames[i-1].unmet)throw Error('Recovered missed demand');
            count++;
          });
        }
      }
      return count;
    }""")


def service(page,origin,label,screenshot):
    page.goto(origin+'/explore/')
    page.click('#day-launch')
    page.wait_for_selector('#sun-earth[data-draws]')
    page.click('#day-pin')
    page.click('#day-sites button:nth-child(4)')
    page.select_option('#day-pack','10')
    page.click('#day-service')
    expect(page.locator('#service-total')).to_contain_text('166.1 m³')
    expect(page.locator('#service-source')).to_contain_text('01:05')
    expect(page.locator('#service-stored')).to_have_text('100.0 m³')

    def shot(name,target='#leave'):
        page.locator('#study').evaluate('e=>e.scrollTop=0')
        page.evaluate('()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))')
        assert page.locator('#study').evaluate("e=>e.scrollWidth<=e.clientWidth+1")
        screenshot(page,label+'-service-'+name,target)

    shot('district')
    page.click('#service-pins button:first-child')
    expect(page.locator('#service-reading')).to_contain_text('39.2 kPa')
    shot('tank')
    page.click('#animate')
    expect(page.locator('#animate')).to_have_text('Pause time')
    page.wait_for_timeout(690)
    page.click('#animate')
    assert int(page.input_value('#service-clock'))>0
    page.locator('#service-clock').press('Home')
    page.click('#service-list button:nth-child(2)')
    expect(page.locator('#service-reading')).to_contain_text('69.3 kPa')
    shot('homes')
    page.click('#forward')
    expect(page.locator('#study-type')).to_contain_text('Cu')
    page.click('#return-context')
    expect(page.locator('#study-title')).to_have_text('Hillside homes')
    page.click('#service-all')
    page.click('#service-pins button:nth-child(2)')
    expect(page.locator('#study-title')).to_have_text('Ridge clinic')
    page.click('#service-compare')
    expect(page.locator('#service-options button')).to_have_count(5)
    page.click('#service-options button:first-of-type')
    expect(page.locator('#service-bore')).to_have_value('65')
    shot('sizes','#service-compare')
    page.select_option('#service-bore','125')
    page.click('#service-list button:last-child')
    expect(page.locator('#service-list button:last-child')).to_have_attribute('data-state','full')
    shot('harbour')
    page.click('#day-back')
    expect(page.locator('#day-service')).to_be_focused()
    expect(page.locator('#day-active')).to_contain_text('166.1 m³')
    page.click('#day-transfer')
    page.click('#array-service')
    expect(page.locator('#service-source')).to_contain_text('10 kWh')
    page.click('#service-power')
    expect(page.locator('#pv-snapshot')).to_contain_text('10 kWh')
    expect(page.locator('#elapsed')).to_have_value('0')
    page.select_option('#backup','0')
    page.locator('#duration').press('End')
    page.locator('#elapsed').press('End')
    page.click('#grid-service')
    expect(page.locator('#service-sent')).to_have_text('100.0 m³')
    expect(page.locator('#service-list button:first-child')).to_have_attribute('data-state','dry')
    shot('empty')
    page.click('#service-power')
    page.click('#to-tank')
    page.locator('#linked-hour').press('Home')
    page.click('#tank-service')
    expect(page.locator('#service-clock')).to_have_value('0')
    expect(page.locator('#service-stored')).to_have_text('100.0 m³')
    page.click('#day-back')
