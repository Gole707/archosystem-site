"""Shared projection and compact scenario controls on the real study dialog."""
from playwright.sync_api import expect
from flowline import ready


def atelier(page, origin, label, screenshot):
    page.goto(origin + '/explore/')
    page.click('.hero-actions [data-study=water]')
    page.click('#study-nav [data-scale-view=rain]')
    model = page.locator('#model')
    expect(model).to_be_visible()
    if page.viewport_size['width'] < 960:
        expect(page.locator('#adjust')).to_be_in_viewport(ratio=1)
        page.locator('#adjust').press('Home')
        expect(page.locator('#depth')).to_have_value('0')
        expect(page.locator('#basin')).to_have_text('0 m³')
        expect(page.locator('#instant')).to_contain_text('Overflow 0 m³')
        page.select_option('#variable','sealed')
        page.locator('#adjust').press('End')
        expect(page.locator('#sealed')).to_have_value('100')
        page.click('#inspect-notes')
        expect(page.locator('#study-title')).to_be_focused()
    else:
        page.click('#wide')
        assert model.bounding_box()['width'] > 1200
        page.click('#wide')
    page.click('#study-nav [data-scale-view=water]')
    page.click('#waste-door')
    expect(page.locator('#works-nav')).to_be_visible()
    before = model.screenshot()
    page.locator('#plate').press('Enter')
    expect(page.locator('#plate')).to_have_attribute('aria-pressed','true')
    assert model.screenshot() != before
    ready(page)
    screenshot(page,label+'-illustration','#leave')
    page.click('[data-site=casting]')
    ready(page)
    screenshot(page,label+'-ink-pipe','#leave')
    page.click('#plate')
    page.click('#study-nav [data-scale-view=matter]')
    page.click('[data-mode=Cu]')
    page.click('#field-note summary')
    expect(page.locator('#field-note')).to_contain_text('in development')
    assert model.evaluate("c=>c.getContext('webgl2').getError()") == 0
    assert page.locator('#study').evaluate('e=>e.scrollWidth<=e.clientWidth+1')
    page.click('#leave')
