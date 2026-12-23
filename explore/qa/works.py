"""Connected plants, equipment, material balances and cached WebGL playback."""
from playwright.sync_api import expect


def equations(page):
    return page.evaluate("""async()=>{
      const {reading}=await import('./studio/works-data.js');
      const {works,casting}=await import('./studio/works-model.js');
      for(const mesh of [works('waste'),works('supply'),casting()])
        if(mesh.length%33||!mesh.every(Number.isFinite))throw Error('Invalid plant mesh');
      let count=0;
      function check(value,expected) {
        if(!Number.isFinite(value)||Math.abs(value-expected)>1e-7)throw Error(value+' vs '+expected);
        count++;
      }
      for(let flow=250;flow<=5000;flow+=250) {
        for(let c=0;c<=40;c++)check(reading('load',flow,c)*1e6,c*flow*1000);
        for(let a=0;a<=20;a++)check(reading('air',flow,a/20)/flow,a/20);
        for(let v=10;v<=200;v+=10)check(reading('time',flow,v)*flow/1440,v);
        for(let h=5;h<=90;h+=5)check(reading('head',flow,h)*3600*.75/flow,9.81*h);
      }
      for(let e=0;e<=3000;e+=100)check(reading('gas',0,e)+.65*e,e);
      for(let m=0;m<=1000;m+=10)check(reading('stone',0,m)+.56*m,m);
      return count;
    }""")


def facilities(page,origin,label,screenshot):
    page.goto(origin+'/explore/')
    page.click('#launch-earth')
    page.wait_for_selector('#coordinates')
    page.click('#instrument [data-study=waste]')
    expect(page.locator('#study-title')).to_have_text('After the drain')
    canvas=page.locator('#model')
    expect(canvas).to_be_visible()
    expect(page.locator('#works-pins button')).to_have_count(6)
    def shot(name,target='#leave'):
        page.locator('#study').evaluate('el=>el.scrollTop=0')
        page.wait_for_timeout(320)
        assert page.locator('#study').evaluate('e=>e.scrollWidth<=e.clientWidth+1')
        screenshot(page,label+'-'+name,target)
    def stop(i):
        page.click(f'#works-stops [data-stop="{i}"]')
    def result(text):
        expect(page.locator('#works-result')).to_have_text(text)
    shot('recovery-works')
    if label=='1440x900':
        page.click('#animate')
        page.wait_for_timeout(800)
        first=canvas.screenshot()
        page.wait_for_timeout(380)
        assert first!=canvas.screenshot()
        shot('playback')
        canvas.press('ArrowLeft')
        page.wait_for_timeout(550)
        assert canvas.evaluate("c=>c.getContext('webgl2').getError()")==0
        page.click('#animate')
        page.click('#home-view')
    page.click('#works-pins [data-stop="1"]')
    page.click('#works-branch')
    result('420 kWh/day')
    shot('digestion')
    page.click('#works-branch')
    result('300 kWh/day')
    page.locator('#daily').press('ArrowRight')
    result('375 kWh/day')
    expect(page.locator('#air-total')).to_have_text('375')
    expect(page.locator('#gas-total')).to_have_text('420')
    shot('aeration')
    page.click('#works-context')
    expect(page.locator('#study')).to_have_attribute('data-view','power')
    page.click('#return-context')
    result('375 kWh/day')
    page.click('#study-nav [data-scale-view=earth]')
    page.click('#resume-works')
    result('375 kWh/day')
    stop(4)
    result('12.5 kg/day')
    page.locator('#parameter').press('ArrowRight')
    result('13.75 kg/day')
    shot('outfall')
    shot('daily-load','#works-trial')
    page.click('#works-context')
    result('44 kg')
    shot('kiln')
    stop(2)
    page.click('#crystal-link')
    expect(page.locator('#study-type')).to_contain_text('Fe')
    page.click('#return-context')
    expect(page.locator('#study-title')).to_have_text('A cage takes tension')
    page.click('#works-context')
    result('13.75 kg/day')
    page.click('#works-route')
    shot('supply-works')
    stop(3)
    result('72 min')
    stop(5)
    result('109 kWh/day')
    shot('distribution')
    stop(4)
    expect(page.locator('#inspection')).to_contain_text('prototype development')
    shot('covered-storage')
    page.click('#works-context')
    expect(page.locator('#balance')).to_be_visible()
    page.click('#waste-door')
    page.click('#realm-link')
    expect(page.locator('#realm-selection')).to_have_text('Wastewater')
    page.click('[data-study=realm]')
    expect(page.locator('#study-title')).to_have_text('After the drain')
    page.click('#leave')
