"""Browser qualification against a loopback-only server. No deployment."""
import functools
import hashlib
import json
import os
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
receipt = {"commit": subprocess.check_output(["git","rev-parse","HEAD"],cwd=ROOT,text=True).strip(),
           "checks":[],"browser":None,"scope":"Chromium emulated viewports; software WebGL; not physical-device or human visual acceptance"}
def check(name, fn):
    try:
        fn()
        receipt["checks"].append({"name":name,"status":"PASS"})
    except Exception as exc:
        receipt["checks"].append({"name":name,"status":"FAIL","detail":str(exc)[:2500]})
def require(condition, message):
    if not condition: raise AssertionError(message)
def screenshot(page, name):
    page.screenshot(path=str(OUT / (name+".png")), full_page=True, animations="disabled")
def main():
    for path, digest in HASHES.items():
        check("texture "+path,lambda p=path,d=digest:require(hashlib.sha256((ROOT/p).read_bytes()).hexdigest()==d,"digest mismatch"))
    server=ThreadingHTTPServer(("127.0.0.1",0),functools.partial(SimpleHTTPRequestHandler,directory=str(ROOT)))
    threading.Thread(target=server.serve_forever,daemon=True).start()
    origin=f"http://127.0.0.1:{server.server_port}"
    try:
        with sync_playwright() as p:
            browser=p.chromium.launch(args=["--use-angle=swiftshader","--enable-unsafe-swiftshader"])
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
                    screenshot(page,label+"-arrival")
                    require(page.evaluate("document.documentElement.scrollWidth <= innerWidth+1"),"unified arrival overflow")
                    expect(page.locator(".journey")).to_have_count(3)
                    expect(page.locator("#institution a")).to_have_count(6)
                    expect(page.locator("#connected-reading .reading-grid a")).to_have_count(3)
                    page.locator('[data-start="people"]').click()
                    expect(page.locator('[data-lens="people"]')).to_have_attribute("aria-current","location")
                    expect(page.locator("#population-trend")).to_be_visible()
                    page.locator("#metric-clear").click()
                    page.locator('[data-start="materials"]').click()
                    expect(page.locator("#materials")).to_be_visible()
                    page.locator('[data-start="earth"]').click()
                    expect(page.locator("#ocean-layer-status")).to_contain_text("Ocean layer active",timeout=20000)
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
                    page.locator("#element-select").select_option("Cu")
                    expect(page.locator("#matter-title")).to_contain_text("Copper")
                    page.locator("#matter-path li button").first.click()
                    expect(page.locator("#relationship-detail")).to_be_visible()
                    expect(page.locator("#relationship-note")).to_contain_text("General material knowledge")
                    expect(page.locator("#matter-sources a")).to_have_count(2)
                    require(page.evaluate("document.documentElement.scrollWidth <= innerWidth+1"),"matter evidence overflow")
                    screenshot(page,label+"-matter")
                    page.locator("#matter-evidence summary").click()
                    screenshot(page,label+"-capture")
                    expect(page.locator("[data-deck-realm]")).to_have_count(18)
                    page.locator('[data-metric="ocean"]').click()
                    expect(page.locator("#metric-title")).to_contain_text("71%")
                    expect(page.locator("#metric-boundary")).to_contain_text("not calculated")
                    expect(page.locator("#ocean-layer-status")).to_contain_text("Ocean layer active",timeout=20000)
                    ocean_canvas=page.locator("canvas[data-earth-globe]")
                    expect(ocean_canvas).to_have_attribute("data-ocean-layer","active")
                    ocean_pixels=ocean_canvas.screenshot(animations="disabled")
                    screenshot(page,label+"-ocean")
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
                    screenshot(page,label+"-population")
                    page.locator("#country-focus").click()
                    expect(page.locator("#orientation-status")).to_contain_text("Pinned view",timeout=15000)
                    screenshot(page,label+"-population-focus")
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
                    screenshot(page,label+"-glance")
                    page.locator("#institution").scroll_into_view_if_needed()
                    page.screenshot(path=str(OUT/(label+"-institution.png")),animations="disabled")
                    require(page.evaluate("document.documentElement.scrollWidth <= innerWidth+1"),"institution overflow")
                    page.locator("#globe").click()
                    canvas=page.locator("canvas[data-earth-globe]")
                    expect(canvas).to_have_attribute("data-earth-renderer","webgl",timeout=15000)
                    expect(canvas).to_have_attribute("data-earth-state","paused",timeout=10000)
                    expect(canvas).to_have_css("opacity","1")
                    require(canvas.evaluate("(c)=>Number(c.dataset.earthFrame)>0 && c.width>0 && c.height>0"),"no rendered globe frame")
                    screenshot(page,label+"-globe")
                    page.locator("#earth").count()
                    page.locator('[data-lens="earth"]').click()
                    expect(canvas).to_have_count(1)
                    motion=page.locator("[data-earth-motion]")
                    motion.click()
                    expect(motion).to_have_text("Pause Earth motion")
                    page.wait_for_function("Number(document.querySelector('canvas[data-earth-globe]').dataset.earthFrame)>1")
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
                    require(not errors,"page errors: "+str(errors))
                    require(not failed,"HTTP errors: "+str(failed))
                    require(not external,"external requests: "+str(external))
                check(label+" navigation / WebGL / persistence / motion / layout",exercise)
                try:
                    screenshot(page,label+"-final")
                except Exception:
                    pass
                context.close()
            # Dedicated orientation check, including actual GPU center-pixel samples.
            for w,h in [(1440,900),(390,844)]:
                context=browser.new_context(viewport={"width":w,"height":h},reduced_motion="reduce")
                context.route("**/*",lambda route:route.continue_() if route.request.url.startswith(origin+"/") else route.abort())
                page=context.new_page()
                def orientations():
                    page.goto(origin+"/explore/")
                    page.locator('[data-metric="ocean"]').click()
                    expect(page.locator("#ocean-layer-status")).to_contain_text("Ocean layer active",timeout=20000)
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
                        c.screenshot(path=str(OUT/f"{w}x{h}-orientation-{name}.png"))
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
                screenshot(page,"390x844-population-restored")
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
                screenshot(page,"390x844-forced-fallback")
            check("forced WebGL unavailable",fallback)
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
        (OUT/"receipt.json").write_text(json.dumps(receipt,indent=2)+"\n")
        print(json.dumps(receipt,indent=2))
    raise SystemExit(receipt["result"]!="PASS")
