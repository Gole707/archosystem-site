"""Independent checks of delayed deliveries, storage, pipe geometry and mass."""
from playwright.sync_api import expect


def collection_math(page):
    return page.evaluate("""async()=>{
      const {collect,wettedArea,settling}=await import('./studio/returns.js');
      const {distribution}=await import('./studio/gravity.js');
      const {conduit,street}=await import('./studio/sewer-model.js');
      const near=(x,y)=>{if(!(Math.abs(x-y)<1e-7))throw Error(x+' vs '+y)};
      for(const mesh of [street(),conduit(0),conduit(.25),conduit(.5),conduit(1)])
        if(mesh.length%33||!mesh.every(Number.isFinite))throw Error('Collection mesh');
      let count=0;
      for(const rate of [0,20,60])for(const d of [65,80,125]){
        const frames=distribution(Array(24).fill(rate),d);
        for(const share of [.5,.8,1])for(let limit=0;limit<=40;limit+=2){
          for(const size of [0,5,20,40,80]){
            const rows=collect(frames,share,limit,size);
            rows.forEach((s,i)=>{
              const delivered=frames[Math.min(i,24)].delivered;
              const arrived=[3,2,1].reduce((total,lag,j)=>
                total+frames[Math.max(0,Math.min(24,i-lag))].totals[j]*share,0);
              near(arrived,s.arrived);
              near(delivered,s.outside+s.transit+s.sent+s.stored+s.excess);
              near(arrived,s.stored+s.sent+s.excess);
              near(s.outside,delivered*(1-share));
              if(s.feed>limit/4+1e-8||s.stored>size||s.stored<0||s.excess<0)throw Error('Bounds');
              if(s.spill>0)near(s.stored,size);
              if(s.stored>0)near(s.feed,limit/4);
              count++;
            });
            near(rows[27].transit,0);
          }
        }
      }
      for(let mm=400;mm<=1200;mm+=100)for(let pct=0;pct<=100;pct+=5){
        const d=mm/1000,h=d*pct/100,area=wettedArea(d,h);
        near(area+wettedArea(d,d-h),Math.PI*d*d/4);
        let sum=0;
        for(let k=0;k<20000;k++){
          const y=h*(k+.5)/20000;
          sum+=2*Math.sqrt(y*(d-y))*h/20000;
        }
        if(Math.abs(area-sum)>1e-6)throw Error('Section area');
        count++;
      }
      for(let c=50;c<=400;c+=10)for(let pct=0;pct<=100;pct+=5){
        const m=settling(120,c,pct);
        near(m.incoming,c*.12);
        near(m.incoming,m.settled+m.remaining);
        near(m.remaining,c*.12*(100-pct)/100);
        count++;
      }
      return count;
    }""")


def collection(page,origin,label,screenshot):
    page.goto(origin+'/explore/')
    page.click('#day-launch')
    page.wait_for_selector('#sun-earth[data-draws]')
    page.click('#day-pin')
    page.click('#day-sites button:nth-child(4)')
    page.select_option('#day-pack','10')
    page.click('#day-service')
    page.click('#service-sewer')
    expect(page.locator('#sewer-source')).to_contain_text('01:05')
    expect(page.locator('#sewer-ledger')).to_contain_text('166.1 m³ delivered')
    expect(page.locator('#sewer-ledger')).to_contain_text('132.9 m³ returned')

    def shot(name,target='#leave'):
        page.locator('#study').evaluate('e=>e.scrollTop=0')
        page.evaluate('()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))')
        assert page.locator('#study').evaluate("e=>e.scrollWidth<=e.clientWidth+1")
        screenshot(page,label+'-sewer-'+name,target)

    page.click('#animate')
    expect(page.locator('#animate')).to_have_text('Pause')
    page.wait_for_timeout(750)
    page.click('#animate')
    assert int(page.input_value('#sewer-clock'))>0
    page.click('#sewer-peak')
    peak=page.input_value('#sewer-clock')
    expect(page.locator('#sewer-left')).to_contain_text('20.0 m³')
    shot('buffer')
    page.click('#home-view')
    shot('street')
    page.click('#conduit-view')
    page.locator('#sewer-clock').press('Home')
    expect(page.locator('#sewer-reading')).to_contain_text('0.0%')
    page.locator('#sewer-clock').press('End')
    expect(page.locator('#sewer-reading')).to_contain_text('100.0%')
    page.locator('#sewer-clock').evaluate("el=>{el.value=50;el.dispatchEvent(new Event('input'))}")
    expect(page.locator('#sewer-right')).to_contain_text('0.251 m²')
    shot('pipe')
    page.click('#sewer-stages button:nth-child(2)')
    shot('steel')
    page.click('#forward')
    expect(page.locator('#study-type')).to_contain_text('Fe')
    page.click('#return-context')
    expect(page.locator('#sewer-clock')).to_have_value('50')
    expect(page.locator('#study-title')).to_have_text('Inside the wall')
    page.click('#street-view')
    expect(page.locator('#sewer-clock')).to_have_value(peak)
    page.locator('#buffer-size').press('Home')
    expect(page.locator('#sewer-left')).to_contain_text('0.0 m³')
    page.click('#buffer-test')
    expect(page.locator('#sewer-ledger')).to_contain_text('0.0 m³ exceed capacity')
    page.locator('#sewer-clock').press('End')
    shot('balance','#sewer-ledger')
    sent=page.locator('#sewer-right b').inner_text()
    page.click('#sewer-plant')
    expect(page.locator('#sewer-batch')).to_contain_text(sent+' admitted')
    page.click('#works-stops [data-stop="1"]')
    page.locator('#batch-split').press('End')
    expect(page.locator('#batch-mass')).to_contain_text('0.00 kg in the liquid')
    page.locator('#batch-split').press('Home')
    expect(page.locator('#batch-mass')).to_contain_text('0.00 kg to solids')
    page.locator('#batch-split').evaluate("el=>{el.value=60;el.dispatchEvent(new Event('input'))}")
    shot('treatment','#sewer-batch')
    page.click('#works-sewer')
    expect(page.locator('#sewer-clock')).to_have_value('27')
    page.click('#sewer-back')
    expect(page.locator('#service-clock')).to_have_value('24')
    page.click('#day-back')
    expect(page.locator('#day-active')).to_contain_text('166.1 m³')
