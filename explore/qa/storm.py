"""Validate the hectare balance and the connected stormwater study."""
from playwright.sync_api import expect


def balances(page):
    return page.evaluate("""async () => {
      const {runoff}=await import('./studio/runoff.js');
      let cases=0;
      for(let depth=0;depth<=80;depth+=5)
        for(let sealed=20;sealed<=100;sealed+=10)
          for(let outage=0;outage<=6;outage+=.5) {
            let spill=0, pumped=0;
            for(let t=0;t<=180;t+=5) {
              const r=runoff({depth,sealed,outage},t);
              const rain=depth*Math.min(t,60)/6;
              const held=Math.min(rain,250)*(1-sealed/100);
              if(Math.abs(rain-held-r.basin-r.pumped-r.spill)>1e-7 ||
                 Math.abs(r.held-held)>1e-7 || Math.abs(r.rain-rain)>1e-7 ||
                 r.basin<0 || r.basin>150 || r.pumped<pumped-1e-7 ||
                 r.pumped>pumped+2*Math.max(0,Math.min(5,t-outage*60))+1e-7 ||
                 r.spill<spill-1e-7)
                throw Error(JSON.stringify({depth,sealed,outage,t,r}));
              spill=r.spill;
              pumped=r.pumped;
              cases++;
            }
          }
      return cases;
    }""")


def storm(page, origin, label, screenshot):
    page.goto(origin+'/explore/')
    page.click('[data-deck-realm="6"]')
    page.click('[data-study=realm]')
    def shot(name, target='#leave'):
        page.locator('#study').evaluate('el=>el.scrollTop=0')
        page.wait_for_timeout(250)
        screenshot(page,label+'-'+name,target)
        assert page.locator('#study').evaluate('el=>el.scrollWidth<=el.clientWidth+1')

    expect(page.locator('#study-type')).to_contain_text('Stormwater')
    expect(page.locator('#part')).to_be_hidden()
    expect(page.locator('#basin')).to_have_text('150 m³')
    expect(page.locator('#pumped')).to_have_text('120 m³')
    expect(page.locator('#spilled')).to_have_text('80 m³')
    shot('storm')
    page.click('#animate')
    page.wait_for_function("() => Number(document.querySelector('#minute').value)>0 && Number(document.querySelector('#minute').value)<60",timeout=6000)
    page.click('#animate')
    page.locator('#minute').press('Home')
    for _ in range(6):
        page.locator('#minute').press('ArrowRight')
    expect(page.locator('#basin')).to_have_text('100 m³')
    shot('rain')
    page.click('#save-rain')
    page.locator('#sealed').press('Home')
    expect(page.locator('#comparison-text')).to_contain_text('80 m³ less')
    shot('green')
    shot('comparison','#controls-rain' if label.startswith('1440') else '#sealed')
    page.click('#section-view')
    shot('pavement')
    page.click('#crystal-link')
    expect(page.locator('#return-context')).to_have_text('Back to rain')
    page.click('#part')
    page.click('#return-context')
    expect(page.locator('#study-type')).to_contain_text('Pavers')
    page.click('#catchment-view')
    page.click('#rain-grid')
    page.locator('#duration').press('End')
    page.click('#return-context')
    expect(page.locator('#rain-duration')).to_have_text('(6 h)')
    expect(page.locator('#comparison-text')).to_contain_text('30 m³ less')
    expect(page.locator('#minute')).to_have_value('30')
    page.locator('#minute').press('End')
    expect(page.locator('#spilled')).to_have_text('50 m³')
    shot('rain-outage')
    page.click('#restore-rain')
    expect(page.locator('#pumped')).to_have_text('270 m³')
    page.click('#clear-rain')
    page.locator('#depth').press('Home')
    expect(page.locator('#spilled')).to_have_text('0 m³')
    page.click('#study-nav [data-scale-view=earth]')
    page.wait_for_selector('#coordinates')
    page.click('#earth-nav [data-scale-view=rain]')
    expect(page.locator('#depth')).to_have_value('0')
    page.click('#leave')
