import {population} from '../population-layer.js';
import {countryAt} from './geography.js';
import {apply} from '../orientation.js';
import {crossings} from './field-guide.js';
const q = id=>document.getElementById(id);
const orbit=q('orbit'), view=q('globe-frame');
const layers = {
  bare:['Blue Marble','July 2004 · NASA surface imagery. Lighting and clouds are illustrative.'],
  seas:['Ocean coverage','About 71% of the surface is ocean. The cyan mask uses separate generalized Natural Earth geometry.'],
  totals:['World population','Tap a country or rotate the globe and press Enter. World Bank totals show population by country, not density.']
};
function refresh() {
  const active=orbit.open && !view.hidden;
  q('instrument').hidden=!active;
  if (!active) {
    q('aim').hidden=true;
    view.removeAttribute('data-scale');
    return;
  }
  const id=['seas','totals'].find(key=>q(key).getAttribute('aria-pressed')==='true')||'bare';
  [q('layer-title').textContent,q('layer-summary').textContent]=layers[id];
  q('place-tools').hidden=id!=='totals';
  q('aim').hidden=id!=='totals';
  series();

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
  q('location-result').textContent='';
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

function identify(lon,lat) {
  if(!population || !orbit.open || q('place-tools').hidden)return;
  const feature=countryAt(population.features,lon,lat);
  sync('country-select',feature?.id||'');
  q('location-result').textContent=feature ? feature.name+' · generalized boundary' :
    'No country matched here. Small islands and some borders are simplified.';
}
view.addEventListener('archo-pick',event=>identify(...event.detail));
q('locate').onclick=()=>{
  const c=view.querySelector('canvas');
  if(!c || c.dataset.populationLayer!=='active')return;
  const lon=Number(c.dataset.earthLongitude),lat=Number(c.dataset.earthLatitude);
  if(apply(lon,lat))identify(lon,lat);
};
function series() {
  const feature=population?.features.find(f=>f.id===q('country-select').value);
  const chart=q('series');
  if(!feature){chart.replaceChildren();return}
  const highest=Math.max(1,...Object.values(feature.values).filter(Number.isFinite));
  if(chart.firstChild?.dataset.place!==feature.id) {
    chart.replaceChildren(...population.years.map(year=>{
      const value=feature.values[year];
      const b=document.createElement('button');
      b.dataset.place=feature.id;
      b.dataset.year=year;
      const bar=document.createElement('span'),fill=document.createElement('i');
      bar.className='bar';
      fill.style.height=(value/ highest*100)+'%';
      bar.append(fill);
      b.append(String(year),bar,value==null?'—':new Intl.NumberFormat('en',{notation:'compact',maximumFractionDigits:2}).format(value));
      b.setAttribute('aria-label',year+' · '+(value==null?'no data':value.toLocaleString('en-US')+' people'));
      b.onclick=()=>sync('country-year',String(year));
      return b;
    }));
  }
  for(const b of chart.children)b.setAttribute('aria-pressed',b.dataset.year===q('country-year').value);
}

crossings(zoom);
