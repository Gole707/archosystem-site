"""Verify static equilibrium, section calculations and the Earth to steel route."""
from playwright.sync_api import expect


def equilibrium(page):
    return page.evaluate("""async()=>{
      const {truss,members,section}=await import('./studio/truss.js');
      const {crossing,splice}=await import('./studio/crossing.js');
      let count=0;
      const near=(a,b)=>{if(!Number.isFinite(a)||Math.abs(a-b)>1e-7)throw Error(a+' != '+b)};
      for(const h of [6,8,10,12]){
        const system=truss(h);
        if(!crossing(system.nodes).every(Number.isFinite))throw Error('Invalid crossing mesh');
        for(let x=0;x<=48;x+=.5)for(let load=0;load<=400;load+=25){
          const {forces,left,right}=system.solve(x,load);
          near(left+right,load);
          near(48*right,x*load);
          const net=system.nodes.map(()=>[0,0]);
          net[0][1]=left/2;
          net[8][1]=right/2;
          for(let i=0;i<=8;i++)net[i][1]-=load*.5*Math.max(0,1-Math.abs(x-i*6)/6);
          members.forEach(({i,j},k)=>{
            const [a,b]=system.nodes[i], [c,d]=system.nodes[j];
            const factor=forces[k]/Math.hypot(c-a,d-b);
            net[i][0]+=factor*(c-a); net[j][0]-=factor*(c-a);
            net[i][1]+=factor*(d-b); net[j][1]-=factor*(d-b);
          });
          for(const [u,v] of net){near(u,0);near(v,0)}
          if(x===24)near(forces[10],-load*48/(8*h));
          count++;
        }
      }
      for(let t=12;t<=32;t+=2){
        const {area,mass,stress}=section(-150,6,t);
        near(area,400*240-(400-2*t)*(240-12));
        near(stress*area,-150000);
        near(mass/7850,area*6e-6);
        for(const exploded of [false,true])if(!splice(t,exploded).every(Number.isFinite))throw Error('Invalid splice');
      }
      return count;
    }""")


def crossing(page,origin,label,screenshot):
    page.goto(origin+'/explore/')
    page.click('#launch-earth')
    page.wait_for_selector('#coordinates')
    page.click('#totals')
    page.select_option('#place',label='Brazil')
    page.click('#series [data-year="2010"]')
    page.click('#earth-nav [data-scale-view=bridge]')
    expect(page.locator('#study-nav')).to_contain_text('Brazil · 2010')
    expect(page.locator('#model')).to_be_visible()
    expect(page.locator('#reaction-a')).to_have_text('100 kN')
    expect(page.locator('#member-force')).to_have_text('150 kN · compression per side')

    def shot(name,target='#leave'):
        page.locator('#study').evaluate("el=>el.scrollTop=0")
        page.evaluate('()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))')
        assert page.locator('#study').evaluate("e=>e.scrollWidth<=e.clientWidth+1")
        screenshot(page,label+'-'+name,target)
    shot('bridge')
    page.locator('#truck-x').press('Home')
    expect(page.locator('#reaction-b')).to_have_text('0 kN')
    page.click('#animate')
    expect(page.locator('#reaction-b')).not_to_have_text('0 kN')
    expect(page.locator('#reaction-b')).not_to_contain_text('NaN')
    page.wait_for_timeout(450)
    page.click('#animate')
    expect(page.locator('#animate')).to_have_text('Drive truck')
    page.click('#reset-span')
    page.click('#force-view')
    shot('forces')
    page.select_option('#member','3')
    expect(page.locator('#member-force')).to_contain_text('tension')
    page.locator('#truck-x').press('End')
    page.click('#peak')
    expect(page.locator('#truck-x')).to_have_value('18')
    expect(page.locator('#reaction-a')).to_have_text('125 kN')
    page.locator('#truss-rise').press('End')
    expect(page.locator('#member-force')).to_have_text('93.75 kN · tension per side')
    shot('member-path')
    shot('force-chart','#truss-panel')
    page.click('#joint-view')
    page.click('#explode')
    page.locator('#flange').press('End')
    expect(page.locator('#gross-area')).to_have_text('19,392 mm²')
    shot('splice')
    page.click('#crystal-link')
    expect(page.locator('#study-type')).to_contain_text('Fe')
    shot('bridge-iron')
    page.click('#return-context')
    expect(page.locator('#explode')).to_have_text('Assemble parts')
    page.click('#force-view')
    expect(page.locator('#truck-x')).to_have_value('18')
    page.click('#study-nav [data-scale-view=earth]')
    page.click('#earth-nav [data-scale-view=bridge]')
    expect(page.locator('#member')).to_have_value('3')
    assert page.locator('#model').evaluate("c=>c.getContext('webgl2').getError()")==0
    page.click('#realm-link')
    expect(page.locator('#realm-selection')).to_have_text('Bridges')
    page.click('[data-study=realm]')
    expect(page.locator('#study')).to_have_attribute('data-view','bridge')
    page.click('#leave')
    page.click('#launch-earth')
    page.wait_for_selector('#coordinates')
    page.click('#crossings')
    globe=page.locator('#globe-frame canvas')
    for i,(lon,lat,name) in enumerate([(-122.478,37.82,'golden'),(-3.388,56,'forth'),(151.211,-33.852,'sydney')]):
        page.locator('#site-choices button').nth(i).click()
        expect(page.locator('#site-pin')).to_be_visible()
        assert abs(float(globe.get_attribute('data-earth-longitude'))-lon)<.06
        assert abs(float(globe.get_attribute('data-earth-latitude'))-lat)<.06
        page.wait_for_timeout(250)
        screenshot(page,label+'-'+name,'#collapse' if label=='1440x900' else '#layers')
    page.click('#field-guide [data-study=bridge]')
    expect(page.locator('#bridge-origin')).to_contain_text('Sydney Harbour Bridge')
    expect(page.locator('#study-nav')).to_contain_text('Sydney Harbour Bridge')
    page.click('#study-nav [data-scale-view=earth]')
    page.click('#bare')
    expect(page.locator('#site-pin')).to_be_hidden()
    page.click('#collapse')
