"""Browser qualification against a loopback-only server. No deployment."""
from atelier import atelier
from flowline import conservation, trace, world
from collection import collection_math, collection
from service import service_math, service
from lift import lift_math, lift
from reserve import reserve_math, reserve
from daylight import daylight_math, daylight
from solar import solar_math, solar
from bridge import equilibrium, crossing
from works import equations, facilities
from storm import balances, storm
from atlas import exercise_atlas
from journey import journey, math_checks
from studies import studies, fallback_model, motion_and_keyboard
import functools
import hashlib
import json
import os
import struct
import subprocess
import threading
import time
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from pathlib import Path
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright, expect

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / "explore/qa-output"
OUT.mkdir(exist_ok=True)
SIZES = [(1440,900),(1366,768),(768,1024),(390,844),(320,568),(844,390)]
LENSES = ["earth","people","materials","systems","intelligence","technology"]
HASHES = {
    "assets/earth-day.jpg":"e47dbbf0e8b0603f25b963d7d74396e2554894ddbcbae5c21ef7045cc035e9ea",
    "assets/earth-clouds.png":"7d3b82ef6b3feb506fc06f02a744aed3d864e23e7417075005f4082a7ff935a4",
}
revision = subprocess.check_output(["git","rev-parse","HEAD"],cwd=ROOT,text=True).strip()
# Generated evidence is not a source modification. Record any other local change.
source_status = [line for line in subprocess.check_output(
    ["git","status","--porcelain","--untracked-files=all"],cwd=ROOT,text=True).splitlines()
    if not line[3:].startswith("explore/qa-output/")]
source_paths = subprocess.check_output(["git","ls-files","-z","--","explore",
    "assets/globe.js","assets/earth-day.jpg","assets/earth-clouds.png",
    "assets/earth-horizon-20261030.webp","assets/earth-cinematic.webp",
    "assets/materials-cinematic.webp","assets/people-cinematic.webp",
    "assets/actual-map-20261017.png","assets/archo-logo.png"],cwd=ROOT).decode().split("\0")
source_hashes = {path:hashlib.sha256((ROOT/path).read_bytes()).hexdigest()
                 for path in source_paths if path and (ROOT/path).is_file()}
receipt = {"commit":revision,"working_tree_dirty":bool(source_status),
           "source_status":source_status,"source_sha256":source_hashes,
           "checks":[],"request_audit":{},"browser":None,"scope":"Chromium emulated viewports; software WebGL; not physical-device or human visual acceptance"}
captures = []
def check(name, fn):
    try:
        fn()
        receipt["checks"].append({"name":name,"status":"PASS"})
    except Exception as exc:
        receipt["checks"].append({"name":name,"status":"FAIL","detail":str(exc)[:2500]})
def require(condition, message):
    if not condition: raise AssertionError(message)
def screenshot(page, name, target):
    """Capture the named state at its actual viewport size, with reproducible context."""
    page.evaluate("window.scrollTo({top:0,left:0,behavior:'instant'})")
    page.locator(target).first.evaluate("e=>e.scrollIntoView({block:'start',behavior:'instant'})")
    # Await visible image readiness without Playwright's string-eval polling.
    page.evaluate("""async () => {
      const deadline=performance.now()+10000;
      while([...document.images].some(img=>{
        const r=img.getBoundingClientRect();
        return img.getClientRects().length && r.bottom>0 && r.top<innerHeight &&
               (!img.complete || !img.naturalWidth);
      })){
        if(performance.now()>deadline)throw Error('Visible image did not load');
        await new Promise(resolve=>requestAnimationFrame(resolve));
      }
    }""")
    path=OUT/(name+".png")
    require(not any(r["file"]==path.name for r in captures),"Duplicate capture path: "+path.name)
    page.screenshot(path=str(path),full_page=False,animations="disabled")
    pixels=path.read_bytes()
    width,height=struct.unpack(">II",pixels[16:24])
    state=page.evaluate("""() => ({
        scrollX,scrollY,viewport:{width:innerWidth,height:innerHeight},hash:location.hash,
        active_lens:document.querySelector('[data-lens][aria-current]')?.dataset.lens||null,
        view:['cinema','globe','geography'].find(id=>document.getElementById(id).getAttribute('aria-pressed')==='true'),
        reference:document.querySelector('[data-metric][aria-pressed=true]')?.dataset.metric||null,
        ocean_layer:document.querySelector('canvas[data-earth-globe]')?.dataset.oceanLayer||'off',
        population_layer:document.querySelector('canvas[data-earth-globe]')?.dataset.populationLayer||'off',
        selected_element:document.querySelector('#element-select').value,
        country:document.getElementById('country-select').value,
        map_year:document.getElementById('country-year').value,
        daylight:document.getElementById('day-world').open?{
          site:document.getElementById('day-name').textContent,
          local:document.getElementById('day-local').textContent,
          greenwich:document.getElementById('day-time').value,
          declination:document.getElementById('day-season').value,
          reference:document.getElementById('day-saved').hidden?null:document.getElementById('day-saved').textContent
        }:null,
        journey:document.getElementById('study').dataset.view==='trace'?{
          tick:document.getElementById('trace-time').value,
          settings:document.getElementById('trace-settings').textContent,
          totals:document.getElementById('trace-summary').innerText,
          comparison:document.getElementById('trace-delta').textContent
        }:null,
        collection:document.getElementById('study').dataset.view==='sewer'?{
          axis:document.getElementById('sewer-axis').textContent,
          cursor:document.getElementById('sewer-clock').value,
          share:document.getElementById('return-share').value,
          limit:document.getElementById('plant-limit').value,
          buffer:document.getElementById('buffer-size').value,
          diameter:document.getElementById('sewer-diam').value,
          balance:document.getElementById('sewer-ledger').textContent
        }:null,
        distribution:document.getElementById('study').dataset.view==='service'?{
          bore:document.getElementById('service-bore').value,
          interval:document.getElementById('service-clock').value,
          supply:document.getElementById('service-source').textContent,
          stored:document.getElementById('service-stored').textContent,
          delivered:document.getElementById('service-sent').textContent
        }:null,
        lift:document.getElementById('study').dataset.view==='lift'?{
          rise:document.getElementById('rise').value,
          length:document.getElementById('pipe-run').value,
          diameter:document.getElementById('bore').value,
          cursor:document.getElementById('duty-rate').value,
          delivered:document.getElementById('lift-water').textContent
        }:null,
        reserve:document.getElementById('study').dataset.view==='battery'?{
          capacity:document.getElementById('pack-size').value,
          initial:document.getElementById('pack-start').value,
          interval:document.getElementById('pack-hour').value,
          delivered:document.getElementById('reserve-water').textContent
        }:null,
        scenario:document.getElementById('study').dataset.view==='power' ? {
          backup:document.getElementById('backup').value, hour:document.getElementById('elapsed').value,
          outage:document.getElementById('duration').value
        }:null,
        study:document.getElementById('study').open ? document.getElementById('study-title').textContent : null,
        focus:document.activeElement.id||document.activeElement.tagName
    })""")
    require((width,height)==(state["viewport"]["width"],state["viewport"]["height"]),
            "capture dimensions differ from CSS viewport")
    captures.append({"file":path.name,"target":target,"width":width,"height":height,
                     "sha256":hashlib.sha256(pixels).hexdigest(),**state})

def focused_in_view(page, selector):
    expect(page.locator(selector)).to_be_focused()
    require(page.locator(selector).evaluate("""e=>{
        const r=e.getBoundingClientRect();return r.top>=-1&&r.top<innerHeight&&r.bottom>0;
    }"""),"focused destination is outside the viewport: "+selector)
def main():
    for path, digest in HASHES.items():
        check("texture "+path,lambda p=path,d=digest:require(hashlib.sha256((ROOT/p).read_bytes()).hexdigest()==d,"digest mismatch"))
    server=ThreadingHTTPServer(("127.0.0.1",0),functools.partial(SimpleHTTPRequestHandler,directory=str(ROOT)))
    threading.Thread(target=server.serve_forever,daemon=True).start()
    origin=f"http://127.0.0.1:{server.server_port}"
    try:
        with sync_playwright() as p:
            browser=p.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"),args=["--use-angle=swiftshader","--enable-unsafe-swiftshader"])
            receipt["browser"]=browser.version
            for w,h in SIZES:
                label=f"{w}x{h}"
                context=browser.new_context(viewport={"width":w,"height":h}, reduced_motion="reduce",is_mobile=False,has_touch=w<=844)
                external=[]; errors=[]; failed=[]
                def route_handler(route):
                    if route.request.url.startswith(origin+"/"): route.continue_()
                    else:
                        external.append(route.request.url)
                        route.abort()
                context.route("**/*",route_handler)
                page=context.new_page()
                page.on("pageerror",lambda error: errors.append(str(error)))
                page.on("response",lambda response: failed.append(response.url) if response.status>=400 else None)
                def exercise():
                    page.goto(origin+"/explore/",wait_until="load")
                    expect(page.locator("h1")).to_have_text("Welcome to Earth.")
                    expect(page.locator('[data-lens="earth"]')).to_have_attribute("aria-current","location")
                    screenshot(page,label+"-arrival",".site-head")
                    if w in [320,390,768]:
                        screenshot(page,label+"-guided",".guided")
                    require(page.evaluate("document.documentElement.scrollWidth <= innerWidth+1"),"unified arrival overflow")
                    expect(page.locator(".journey")).to_have_count(3)
                    expect(page.locator("#institution a:not([data-resume])")).to_have_count(9)
                    expect(page.locator("#connected-reading .reading-grid a")).to_have_count(3)
                    page.locator('[data-start="people"]').click()
                    expect(page.locator('[data-lens="people"]')).to_have_attribute("aria-current","location")
                    expect(page.locator("#population-trend")).to_be_visible()
                    screenshot(page,label+"-entry-people","#perspective-title")
                    page.locator("#metric-clear").click()
                    page.locator('[data-start="materials"]').click()
                    expect(page.locator("#materials")).to_be_visible()
                    screenshot(page,label+"-entry-matter","#materials")
                    page.locator('[data-start="earth"]').click()
                    expect(page.locator("#ocean-layer-status")).to_contain_text("Ocean layer active",timeout=20000)
                    screenshot(page,label+"-entry-earth","#perspective-title")
                    page.locator("#metric-clear").click()
                    page.locator("#cinema").click()
                    page.get_by_role("link",name="Enter observation deck").click()
                    page.locator("#geography").click()
                    page.locator("#zoom-in").click()
                    expect(page.locator("#zoom-level")).to_have_text("150%")
                    for lens in LENSES:
                        page.locator('[data-lens="'+lens+'"]').click()
                        expect(page.locator("#"+lens)).to_be_visible()
                        expect(page.locator("#zoom-level")).to_have_text("150%")
                        require(page.locator("#panels article:visible").count()==1,"multiple active perspectives")
                    page.locator('[data-lens="materials"]').click()
                    for symbol,name in [("Fe","Iron"),("Si","Silicon"),("Ca","Calcium"),("Cu","Copper")]:
                        page.locator('[data-matter="'+symbol+'"]').click()
                        expect(page.locator("#matter-title")).to_contain_text(name)
                        expect(page.locator("#matter-path li")).to_have_count(4)
                        expect(page.locator("#zoom-level")).to_have_text("150%")
                    page.locator("#element-catalog summary").click()
                    expect(page.locator("#element-grid button")).to_have_count(118)
                    page.locator("#element-select").select_option("Og")
                    expect(page.locator("#element-status")).to_contain_text("Oganesson")
                    expect(page.locator("#matter-content")).to_be_hidden()
                    screenshot(page,label+"-matter-identity","#element-status")
                    page.locator("#element-select").select_option("Cu")
                    expect(page.locator("#matter-title")).to_contain_text("Copper")
                    if w in [1440,768]:
                        screenshot(page,label+"-periodic-catalog","#element-catalog")
                    page.locator("#element-catalog summary").click()
                    screenshot(page,label+"-matter","#matter-content")
                    page.locator("#matter-path li button").first.click()
                    expect(page.locator("#relationship-detail")).to_be_visible()
                    expect(page.locator("#relationship-note")).to_contain_text("General material knowledge")
                    expect(page.locator("#matter-sources a")).to_have_count(2)
                    require(page.evaluate("document.documentElement.scrollWidth <= innerWidth+1"),"matter evidence overflow")
                    screenshot(page,label+"-matter-evidence","#relationship-detail")
                    page.locator("#matter-evidence summary").click()
                    screenshot(page,label+"-capture","#observation-title")
                    expect(page.locator("[data-deck-realm]")).to_have_count(18)
                    page.locator('[data-metric="ocean"]').click()
                    expect(page.locator("#metric-title")).to_contain_text("71%")
                    expect(page.locator("#metric-boundary")).to_contain_text("not calculated")
                    expect(page.locator("#ocean-layer-status")).to_contain_text("Ocean layer active",timeout=20000)
                    ocean_canvas=page.locator("canvas[data-earth-globe]")
                    expect(ocean_canvas).to_have_attribute("data-ocean-layer","active")
                    ocean_pixels=ocean_canvas.screenshot(animations="disabled")
                    screenshot(page,label+"-ocean","#globe-frame")
                    expect(page.locator("#layer-legend")).to_be_visible()
                    page.locator("#layer-evidence summary").click()
                    expect(page.locator("#layer-evidence-fields")).to_contain_text("Natural Earth")
                    page.locator("#layer-evidence summary").click()
                    expect(page.locator("#zoom-level")).to_have_text("150%")
                    page.locator('[data-metric="population"]').click()
                    expect(ocean_canvas).to_have_attribute("data-ocean-layer","off")
                    require(ocean_canvas.screenshot(animations="disabled")!=ocean_pixels,"layer did not alter rendered pixels")
                    expect(page.locator("#layer-legend")).to_be_hidden()
                    page.locator("#population-year").select_option("1950")
                    expect(page.locator("#population-reading")).to_contain_text("2,493,092,848")
                    page.locator("#country-show").click()
                    expect(page.locator("#ocean-layer-status")).to_contain_text("Population country totals active",timeout=20000)
                    expect(ocean_canvas).to_have_attribute("data-population-layer","active")
                    expect(page.locator("#country-legend")).to_be_visible()
                    country_pixels=ocean_canvas.screenshot(animations="disabled")
                    page.locator("#country-year").select_option("2000")
                    expect(page.locator("#ocean-layer-status")).to_contain_text("2000",timeout=20000)
                    page.locator("#country-select").select_option(label="India")
                    expect(page.locator("#country-reading")).to_contain_text("WDI midyear estimate")
                    require(page.evaluate("document.documentElement.scrollWidth <= innerWidth+1"),"population state horizontal overflow")
                    page.locator("#layer-evidence summary").click()
                    require(page.evaluate("document.documentElement.scrollWidth <= innerWidth+1"),"population evidence horizontal overflow")
                    page.locator("#layer-evidence summary").click()
                    screenshot(page,label+"-population","#country-controls")
                    page.locator("#country-focus").click()
                    expect(page.locator("#orientation-status")).to_contain_text("Pinned view",timeout=15000)
                    screenshot(page,label+"-population-focus","#globe-frame")
                    page.locator("#metric-clear").click()
                    expect(ocean_canvas).to_have_attribute("data-population-layer","off")
                    expect(page.locator("#country-legend")).to_be_hidden()
                    require(ocean_canvas.screenshot(animations="disabled")!=country_pixels,"population layer did not change rendered output")
                    expect(page.locator("#metric-title")).to_have_text("Choose a reference")
                    for realm in range(18):
                        page.locator('[data-deck-realm="'+str(realm)+'"]').click()
                        expect(page.locator('[data-deck-realm="'+str(realm)+'"]')).to_have_attribute("aria-pressed","true")
                    page.locator('[data-deck-realm="7"]').click()
                    expect(page.locator("#realm-destination")).to_have_attribute("href","../intelligence/demo/")
                    screenshot(page,label+"-glance",".realm-detail")
                    screenshot(page,label+"-reading","#connected-reading")
                    if w<=900 and h<900:
                        screenshot(page,label+"-reading-continuation","#connected-reading .reading-grid>a:nth-child(2)")
                    screenshot(page,label+"-institution","#institution")
                    if w<=900:
                        for card in range(1,4):
                            screenshot(page,label+f"-institution-card-{card}",f"#institution .institution-grid>div:nth-child({card})")
                    require(page.evaluate("document.documentElement.scrollWidth <= innerWidth+1"),"institution overflow")
                    page.locator("#globe").click()
                    canvas=page.locator("canvas[data-earth-globe]")
                    expect(canvas).to_have_attribute("data-earth-renderer","webgl",timeout=15000)
                    expect(canvas).to_have_attribute("data-earth-state","paused",timeout=10000)
                    expect(canvas).to_have_css("opacity","1")
                    require(canvas.evaluate("(c)=>Number(c.dataset.earthFrame)>0 && c.width>0 && c.height>0"),"no rendered globe frame")
                    screenshot(page,label+"-globe","#observation-title")
                    page.locator("#earth").count()
                    page.locator('[data-lens="earth"]').click()
                    expect(canvas).to_have_count(1)
                    motion=page.locator("[data-earth-motion]")
                    motion.click()
                    expect(motion).to_have_text("Pause Earth motion")
                    page.wait_for_selector('canvas[data-earth-globe][data-earth-frame]:not([data-earth-frame="1"]):not([data-earth-frame="0"])')
                    motion.click()
                    expect(motion).to_have_text("Play Earth motion")
                    a=canvas.get_attribute("data-earth-frame")
                    page.wait_for_timeout(300)
                    require(canvas.get_attribute("data-earth-frame")==a,"paused globe still rendering")
                    page.locator("#geography").click()
                    expect(page.locator("#zoom-level")).to_have_text("150%")
                    page.locator("#zoom-reset").click()
                    expect(page.locator("#zoom-level")).to_have_text("100%")
                    require(page.evaluate("document.documentElement.scrollWidth <= innerWidth+1"),"page horizontal overflow")
                    if w in (1440,390,320):
                        exercise_atlas(page, origin, label, screenshot)
                    require(not errors,"page errors: "+str(errors))
                    require(not failed,"HTTP errors: "+str(failed))
                    require(not external,"external requests: "+str(external))
                check(label+" navigation / WebGL / persistence / motion / layout",exercise)
                try:
                    screenshot(page,label+"-final","#perspective-title")
                except Exception:
                    pass
                receipt["request_audit"][label]={"external_requests":external,"http_errors":failed,"page_errors":errors}
                context.close()
            # The guide must put the visitor at the requested destination and retain
            # their selected material through reading, institutional and history routes.
            def navigation_context():
                for w,h in [(1440,900),(390,844)]:
                    context=browser.new_context(viewport={"width":w,"height":h},reduced_motion="reduce")
                    context.route("**/*",lambda route:route.continue_() if route.request.url.startswith(origin+"/") else route.abort())
                    page=context.new_page()
                    try:
                        page.goto(origin+"/explore/")
                        page.locator('[data-start="materials"]').click()
                        focused_in_view(page,"#materials")
                        expect(page.locator("#element-select")).to_be_enabled()
                        page.locator('[data-matter="Fe"]').click()
                        expect(page.locator("#matter-title")).to_contain_text("Iron")
                        page.locator('.site-head nav a[href="#connected-reading"]').click()
                        expect(page.locator('[data-lens="materials"]')).to_have_attribute("aria-current","location")
                        expect(page.locator("#matter-title")).to_contain_text("Iron")
                        page.locator('.site-head nav a[href="#institution"]').click()
                        expect(page.locator('[data-lens="materials"]')).to_have_attribute("aria-current","location")
                        page.locator("[data-resume]").first.click()
                        focused_in_view(page,"#materials")
                        expect(page.locator("#matter-title")).to_contain_text("Iron")
                        page.go_back()
                        expect(page).to_have_url(origin+"/explore/#institution")
                        expect(page.locator('[data-lens="materials"]')).to_have_attribute("aria-current","location")
                        page.go_forward()
                        expect(page).to_have_url(origin+"/explore/#materials")
                        expect(page.locator("#matter-title")).to_contain_text("Iron")
                        for lens,metric in [("people","population"),("earth","ocean")]:
                            page.locator('[data-start="'+lens+'"]').click()
                            focused_in_view(page,"#perspective-title")
                            expect(page.locator('[data-lens="'+lens+'"]')).to_have_attribute("aria-current","location")
                            expect(page.locator('[data-metric="'+metric+'"]')).to_have_attribute("aria-pressed","true")
                        page.locator('[data-lens="materials"]').click()
                        focused_in_view(page,"#materials")
                        expect(page.locator("#matter-title")).to_contain_text("Iron")
                        page.locator('[data-lens="people"]').click()
                        focused_in_view(page,"#people")
                        page.go_back()
                        expect(page.locator('[data-lens="materials"]')).to_have_attribute("aria-current","location")
                        page.go_forward()
                        expect(page.locator('[data-lens="people"]')).to_have_attribute("aria-current","location")
                        page.locator('[data-metric="population"]').click()
                        page.locator("#metric-clear").click()
                        expect(page.locator(".metric-detail")).to_be_hidden()
                        expect(page.locator('[data-metric="population"]')).to_be_focused()
                    finally:
                        context.close()
            check("guided destinations / section continuity / resume / browser history",navigation_context)

            # Hold the reference response, act before it arrives, then release it.
            # Both orderings prove that the latest requested journey wins.
            def delayed_guides():
                for first,last,metric in [("earth","people","population"),("people","earth","ocean")]:
                    context=browser.new_context(viewport={"width":390,"height":844},reduced_motion="reduce")
                    pending=[]
                    def hold_reference(route):
                        if not route.request.url.startswith(origin+"/"):
                            route.abort()
                        elif urlsplit(route.request.url).path=="/explore/glance-data.json":
                            pending.append(route)
                        else:
                            route.continue_()
                    context.route("**/*",hold_reference)
                    page=context.new_page()
                    try:
                        page.goto(origin+"/explore/",wait_until="commit")
                        expect(page.locator("#panels")).to_have_attribute("data-enhanced","")
                        deadline=time.monotonic()+10
                        while not pending and time.monotonic()<deadline:
                            page.wait_for_timeout(25)
                        require(bool(pending),"reference response was not held")
                        expect(page.locator('[data-metric="population"]')).to_be_disabled()
                        page.locator('[data-start="'+first+'"]').click()
                        page.locator('[data-start="'+last+'"]').click()
                        expect(page.locator('[data-lens="'+last+'"]')).to_have_attribute("aria-current","location")
                        for route in pending:
                            route.continue_()
                        pending.clear()
                        expect(page.locator('[data-metric="'+metric+'"]')).to_be_enabled()
                        expect(page.locator('[data-metric="'+metric+'"]')).to_have_attribute("aria-pressed","true")
                        if metric=="population":
                            expect(page.locator("#population-trend")).to_be_visible()
                            expect(page.locator('[data-metric="ocean"]')).to_have_attribute("aria-pressed","false")
                        else:
                            expect(page.locator("#ocean-layer-status")).to_contain_text("Ocean layer active",timeout=20000)
                            expect(page.locator("#population-trend")).to_be_hidden()
                        focused_in_view(page,"#perspective-title")
                    finally:
                        for route in pending:
                            try: route.abort()
                            except Exception: pass
                        context.close()
                context=browser.new_context(viewport={"width":390,"height":844},reduced_motion="reduce")
                def fail_reference(route):
                    if not route.request.url.startswith(origin+"/"): route.abort()
                    elif urlsplit(route.request.url).path=="/explore/glance-data.json":
                        route.fulfill(status=503,content_type="application/json",body="{}")
                    else: route.continue_()
                context.route("**/*",fail_reference)
                page=context.new_page()
                try:
                    page.goto(origin+"/explore/")
                    expect(page.locator(".metric-rail")).to_have_attribute("data-reference-state","failed")
                    page.locator('[data-start="people"]').click()
                    expect(page.locator("#status")).to_contain_text("References are unavailable")
                    expect(page.locator('[data-metric="population"]')).to_be_disabled()
                finally:
                    context.close()
            check("delayed references preserve the latest guided intent",delayed_guides)

            def periodic_keyboard():
                context=browser.new_context(viewport={"width":390,"height":844},reduced_motion="reduce")
                context.route("**/*",lambda route:route.continue_() if route.request.url.startswith(origin+"/") else route.abort())
                page=context.new_page()
                try:
                    page.goto(origin+"/explore/#materials")
                    page.locator("#element-catalog summary").click()
                    page.locator("#element-select").select_option("Cu")
                    expect(page.locator('#element-grid button[tabindex="0"]')).to_have_count(1)
                    expect(page.locator('#element-grid button[tabindex="0"]')).to_have_attribute("data-element-symbol","Cu")
                    page.locator('[data-element-symbol="Cu"]').focus()
                    for key,symbol in [("ArrowRight","Zn"),("ArrowLeft","Cu"),("ArrowDown","Ag"),("ArrowUp","Cu"),("Home","H"),("End","Og")]:
                        page.keyboard.press(key)
                        expect(page.locator('[data-element-symbol="'+symbol+'"]').first).to_be_focused()
                        expect(page.locator('#element-grid button[tabindex="0"]')).to_have_count(1)
                    # Moving focus does not silently change the selected element.
                    expect(page.locator("#matter-title")).to_contain_text("Copper")
                    page.keyboard.press("Enter")
                    expect(page.locator("#element-status")).to_contain_text("Oganesson")
                    expect(page.locator("#matter-content")).to_be_hidden()
                    page.keyboard.press("Tab")
                    require(page.evaluate("!document.activeElement.closest('#element-grid')"),"Tab did not leave the periodic grid")
                    page.locator("#element-select").select_option("Fe")
                    expect(page.locator('#element-grid button[tabindex="0"]')).to_have_attribute("data-element-symbol","Fe")
                    expect(page.locator("#matter-title")).to_contain_text("Iron")
                finally:
                    context.close()
            check("periodic table keyboard selection and single-step Tab exit",periodic_keyboard)

            # Dedicated orientation check, including actual GPU center-pixel samples.
            for w,h in [(1440,900),(390,844)]:
                context=browser.new_context(viewport={"width":w,"height":h},reduced_motion="reduce")
                context.route("**/*",lambda route:route.continue_() if route.request.url.startswith(origin+"/") else route.abort())
                page=context.new_page()
                def orientations():
                    page.goto(origin+"/explore/")
                    page.locator('[data-metric="ocean"]').click()
                    expect(page.locator("#ocean-layer-status")).to_contain_text("Ocean layer active",timeout=20000)
                    page.locator("#orientation-options > summary").click()
                    c=page.locator("canvas[data-earth-globe]")
                    samples=[]
                    for name,lon,lat,wet in [("atlantic",-35,25,True),("pacific",-150,0,True),("seam-east",179.8,0,True),("seam-west",-179.8,0,True),("arctic",0,85,True),("antarctic",0,-89,False),("africa",20,10,False),("australia",135,-25,False)]:
                        page.locator('[data-orientation="'+name+'"]').click()
                        require(abs(float(c.get_attribute("data-earth-longitude"))-lon)<0.11,"longitude mismatch")
                        require(abs(float(c.get_attribute("data-earth-latitude"))-lat)<0.11,"latitude mismatch")
                        expect(c).to_have_attribute("data-earth-state","paused")
                        pixel=c.evaluate("(c)=>window.ArchoGlobe.inspectCenter(c)")
                        require(pixel is not None and pixel[3]>240,"missing center pixel")
                        if wet: require(pixel[1]-pixel[0]>45 and pixel[2]-pixel[0]>65,"ocean center not cyan: "+str(pixel))
                        else: require(not (pixel[1]-pixel[0]>45 and pixel[2]-pixel[0]>65),"land center incorrectly cyan: "+str(pixel))
                        samples.append({"view":name,"lon":lon,"lat":lat,"expected_ocean":wet,"rgba":pixel})
                        screenshot(page,f"{w}x{h}-orientation-{name}","#globe-frame")
                    page.locator("#geo-lon").fill("51")
                    page.locator("#geo-lat").fill("42")
                    page.locator("#geo-apply").click()
                    require(float(c.get_attribute("data-earth-longitude"))==51,"manual orientation failed")
                    page.locator('[data-lens="materials"]').click()
                    require(float(c.get_attribute("data-earth-longitude"))==51,"perspective reset orientation")
                    expect(c).to_have_attribute("data-ocean-layer","active")
                    page.reload()
                    expect(page.locator("#ocean-layer-status")).to_contain_text("Ocean layer active",timeout=20000)
                    expect(c).to_have_attribute("data-earth-longitude","51")
                    expect(c).to_have_attribute("data-earth-latitude","42")
                    page.locator("#metric-clear").click()
                    expect(page.locator("#layer-legend")).to_be_hidden()
                    expect(c).to_have_attribute("data-ocean-layer","off")
                    expect(c).to_have_attribute("data-earth-longitude","51")
                    (OUT/f"{w}x{h}-orientation-samples.json").write_text(json.dumps(samples,indent=2)+"\n")
                check(f"{w}x{h} geographic orientation and center pixels",orientations)
                context.close()
            context=browser.new_context(viewport={"width":390,"height":844},reduced_motion="reduce")
            page=context.new_page()
            def population_restore():
                page.goto(origin+"/explore/")
                page.locator('[data-metric="population"]').click()
                page.locator("#country-show").click()
                expect(page.locator("#ocean-layer-status")).to_contain_text("Population country totals active",timeout=20000)
                page.locator("#country-year").select_option("2010")
                expect(page.locator("#ocean-layer-status")).to_contain_text("2010",timeout=20000)
                page.locator("#country-select").select_option(label="India")
                page.reload()
                expect(page.locator("#ocean-layer-status")).to_contain_text("2010",timeout=20000)
                expect(page.locator("#country-reading")).to_contain_text("India")
                expect(page.locator("canvas[data-earth-globe]")).to_have_attribute("data-population-layer","active")
                require(page.evaluate("document.documentElement.scrollWidth <= innerWidth+1"),"restored population overflow")
                screenshot(page,"390x844-population-restored","#country-controls")
            check("population same-tab restoration",population_restore)
            context.close()
            context=browser.new_context(viewport={"width":390,"height":844},reduced_motion="reduce")
            context.route("**/*",lambda route:route.continue_() if route.request.url.startswith(origin+"/") else route.abort())
            page=context.new_page()
            def fallback():
                page.add_init_script("const g=HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext=function(t,...a){return t==='webgl'?null:g.call(this,t,...a)};")
                page.goto(origin+"/explore/")
                page.locator("#globe").click()
                expect(page.locator("#globe-status")).to_contain_text("fallback",timeout=15000)
                expect(page.locator(".earth-poster")).to_be_visible()
                page.locator('[data-metric="ocean"]').click()
                expect(page.locator("#ocean-layer-status")).to_contain_text("Ocean layer unavailable",timeout=20000)
                screenshot(page,"390x844-forced-fallback","#globe-frame")
            check("forced WebGL unavailable",fallback)
            context.close()
            receipt["performance"]={}
            for w,h in [(1440,900),(390,844),(320,568)]:
                label=f"{w}x{h}"
                context=browser.new_context(viewport={"width":w,"height":h}, reduced_motion="reduce",has_touch=w<500)
                external=[]; errors=[]; failed=[]
                context.route("**/*",route_handler)
                page=context.new_page()
                page.on("pageerror",lambda error: errors.append(str(error)))
                page.on("response",lambda response: failed.append(response.url) if response.status>=400 else None)
                check(label+" district / molecular and material models / globe handoff",
                      lambda: studies(page,origin,label,screenshot,receipt["performance"]))
                if w==1440:
                    def check_math():
                        count=math_checks(page,origin)
                        require(count==975,"Incomplete scenario coverage")
                        receipt["water_balance_cases"]=count
                        receipt["journey_cases"]=conservation(page)
                        require(receipt["journey_cases"]==24192,"Incomplete linked cohort checks")
                        receipt["storm_cases"]=balances(page)
                        require(receipt["storm_cases"]==73593,"Incomplete storm coverage")
                        receipt["plant_cases"]=equations(page)
                        require(receipt["plant_cases"]==2132,"Incomplete plant calculations")
                        receipt["collection_cases"]=collection_math(page)
                        require(receipt["collection_cases"]==80325,"Incomplete collection coverage")
                        receipt["service_cases"]=service_math(page)
                        require(receipt["service_cases"]==55700,"Incomplete gravity distribution coverage")
                        receipt["lift_cases"]=lift_math(page)
                        require(receipt["lift_cases"]==45705,"Incomplete route coverage")
                        receipt["reserve_cases"]=reserve_math(page)
                        require(receipt["reserve_cases"]==13200,"Incomplete battery dispatch coverage")
                        receipt["daylight_cases"]=daylight_math(page)
                        require(receipt["daylight_cases"]==18144,"Incomplete orbital coverage")
                        receipt["solar_cases"]=solar_math(page)
                        require(receipt["solar_cases"]==81900,"Incomplete solar coverage")
                        receipt["bridge_cases"]=equilibrium(page)
                        require(receipt["bridge_cases"]==6596,"Incomplete truss coverage")
                    check("Country picking, meshes, balances and bridge equilibrium",check_math)
                check(label+" globe / district / power / matter continuity",
                      lambda: journey(page,origin,label,screenshot))
                check(label+" stormwater / pavement / material / power continuity",
                      lambda: storm(page,origin,label,screenshot))
                check(label+" two plants / solids / energy / kiln / storage / river",
                      lambda: facilities(page,origin,label,screenshot))
                check(label+" Earth / truck / member force / section / iron / Bridges realm",
                      lambda: crossing(page,origin,label,screenshot))
                check(label+" Sun / silicon / solar backup / storage",
                      lambda: solar(page,origin,label,screenshot))
                check(label+" daylight / paired stations / local outage / district",
                      lambda: daylight(page,origin,label,screenshot))
                check(label+" battery / electrochemistry / delivery / storage",
                      lambda: reserve(page,origin,label,screenshot))
                check(label+" hillside lift / pump / matter / dispatch / district",
                      lambda: lift(page,origin,label,screenshot))
                check(label+" Earth / pressure / storage cutaway / outlets / material / power",
                      lambda: service(page,origin,label,screenshot))
                check(label+" district / collection / pipe / iron / storage / treatment",
                      lambda: collection(page,origin,label,screenshot))
                check(label+" illustration / mobile controls / field evidence",
                      lambda: atelier(page,origin,label,screenshot))
                check(label+" Earth / shared clock / gravity / settling / silicon / return",
                      lambda: trace(page,origin,label,screenshot))
                check(label+" regional projection / district / outfall / solids mixing",
                      lambda: world(page,origin,label,screenshot))
                if w==390:
                    check("WebGL 2 unavailable / accessible lesson and balance",
                          lambda: fallback_model(page,origin))
                receipt["request_audit"][label+"-studies"]={"external_requests":external,"http_errors":failed,"page_errors":errors}
                check(label+" study audit",lambda:require(not (external or errors or failed),str(external+errors+failed)))
                context.close()
            context=browser.new_context(viewport={"width":1024,"height":768}, reduced_motion="no-preference")
            external=[]
            context.route("**/*",route_handler)
            page=context.new_page()
            check("motion preference / nested focus / keyboard launch / lost WebGL 2 context",
                  lambda: motion_and_keyboard(page,origin))
            require(not external,"external request during motion checks")
            context.close()
            browser.close()
    finally:
        server.shutdown();server.server_close()
if __name__=="__main__":
    try: main()
    except Exception as exc:
        receipt["checks"].append({"name":"harness","status":"FAIL","detail":str(exc)})
    finally:
        receipt["result"]="PASS" if receipt["checks"] and all(x["status"]=="PASS" for x in receipt["checks"]) else "FAIL"
        receipt["capture_count"]=len(captures)
        receipt["capture_manifest"]="capture-manifest.json"
        (OUT/"capture-manifest.json").write_text(json.dumps({
            "schema_version":1,"commit":revision,"working_tree_dirty":bool(source_status),
            "browser":receipt["browser"],"scope":receipt["scope"],
            "source_sha256":source_hashes,"captures":captures
        },indent=2)+"\n")
        (OUT/"receipt.json").write_text(json.dumps(receipt,indent=2)+"\n")
        print(json.dumps(receipt,indent=2))
    raise SystemExit(receipt["result"]!="PASS")
