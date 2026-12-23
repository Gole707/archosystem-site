const q = id=>document.getElementById(id);
const orbit=q('orbit'), view=q('globe-frame');
const layers = {
  bare:['Blue Marble','July 2004 · NASA surface imagery. Lighting and clouds are illustrative.'],
  seas:['Ocean coverage','About 71% of the surface is ocean. The cyan mask uses separate generalized Natural Earth geometry.'],
  totals:['World population','World Bank country totals. A uniform fill cannot show where people live within a boundary.']
};
function refresh() {
  const active=orbit.open && !view.hidden;
  q('instrument').hidden=!active;
  if (!active) {
    view.removeAttribute('data-scale');
    return;
  }
  const id=['seas','totals'].find(key=>q(key).getAttribute('aria-pressed')==='true')||'bare';
  [q('layer-title').textContent,q('layer-summary').textContent]=layers[id];
  q('place-tools').hidden=id!=='totals';
  q('magnify').hidden=q('coordinates').hidden;
  q('epoch').value=q('country-year').value;
  q('place').value=q('country-select').value;
  q('place-value').textContent=q('country-reading').textContent;
  zoom(level);
}
let level=0;
function zoom(next) {
  level=Math.max(0,Math.min(3,next));
  view.dataset.scale=level;
  q('magnification').value=[1,1.25,1.5,2][level]+'×';
  q('less').disabled=!level;
  q('more').disabled=level===3;
}
q('less').onclick=()=>zoom(level-1);
q('more').onclick=()=>zoom(level+1);
function sync(id,value) {
  q(id).value=value;
  q(id).dispatchEvent(new Event('change'));
}
q('place').onchange=()=>{
  sync('country-select',q('place').value);
  if(q('place').value)q('country-focus').click();
};
q('epoch').onchange=()=>sync('country-year',q('epoch').value);
function options() {
  q('place').replaceChildren(...Array.from(q('country-select').options,o=>o.cloneNode(true)));
  refresh();
}
new MutationObserver(options).observe(q('country-select'),{childList:true});
const observer=new MutationObserver(refresh);
for(const element of [orbit,view,q('seas'),q('totals'),q('coordinates'),q('country-reading')])
  observer.observe(element,{attributeFilter:['open','hidden','aria-pressed'],childList:element===q("country-reading")});
options();
