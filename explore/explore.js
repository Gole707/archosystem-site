// One persistent observation viewport; the public capability pages remain the source of truth.
const links=[...document.querySelectorAll('[data-lens]')];
const panels=document.querySelector('#panels');
const status=document.querySelector('#status');
const img=document.querySelector('#observation-image');
const frame=document.querySelector('#observation-frame');
const cinema=document.querySelector('#cinema'), geography=document.querySelector('#geography');
const tools=document.querySelector('#zoom-tools');
const globe=document.querySelector('#globe'), globeFrame=document.querySelector('#globe-frame'), globeTools=document.querySelector('#globe-tools');
let canvas=null, globeObserver=null;
const note=document.querySelector('#observation-note');
let mode='cinema', zoom=100, captureScroll=[0,0];
function sync(){
 const selected=links.find(link=>link.dataset.lens===location.hash.slice(1)) || links[0];
 for(const link of links){
  const active=link===selected;
  if(active)link.setAttribute('aria-current','location');else link.removeAttribute('aria-current');
  document.getElementById(link.dataset.lens).hidden=!active;
 }
 panels.dataset.enhanced='';
 status.textContent=selected.textContent+' perspective selected. Earth context retained.';
}
function applyZoom(){
 img.classList.remove('zoom-150','zoom-200','zoom-250');
 if(mode==='geography' && zoom!==100)img.classList.add('zoom-'+zoom);
 document.querySelector('#zoom-level').textContent=zoom+'%';
 document.querySelector('#zoom-out').disabled=zoom===100;
 document.querySelector('#zoom-in').disabled=zoom===250;
}
function selectView(next){
 if(next===mode)return;
 if(mode==='geography')captureScroll=[frame.scrollLeft,frame.scrollTop];
 mode=next;
 const geo=mode==='geography';
 const isGlobe=mode==='globe';
 cinema.setAttribute('aria-pressed',String(mode==='cinema'));geography.setAttribute('aria-pressed',String(geo));globe.setAttribute('aria-pressed',String(isGlobe));
 frame.hidden=isGlobe;globeFrame.hidden=!isGlobe;globeTools.hidden=!isGlobe;
 document.querySelector('#orientation-controls').hidden=!isGlobe;
 document.dispatchEvent(new CustomEvent('archo-view-change',{detail:next}));
 if(isGlobe){
  if(!canvas){canvas=document.createElement('canvas');canvas.dataset.earthGlobe='';canvas.dataset.poster=new URL('../assets/earth-cinematic.webp',location.href).href;document.querySelector('#globe-mount').append(canvas);
   const report=()=>{document.querySelector('#globe-status').textContent=canvas.dataset.earthRenderer==='webgl'&&canvas.dataset.earthState!=='fallback'?'Historical globe':canvas.dataset.earthRenderer==='cinematic'||canvas.dataset.earthState==='fallback'?'Illustrative fallback — WebGL unavailable':'Loading historical globe';};
   globeObserver=new MutationObserver(report);globeObserver.observe(canvas,{attributes:true,attributeFilter:['data-earth-renderer','data-earth-state']});
   if(window.ArchoGlobe)window.ArchoGlobe.init(globeFrame);else document.querySelector('#globe-status').textContent='Renderer unavailable';report();}
  tools.hidden=true;note.textContent='Historical NASA surface with illustrative lighting and cloud layer; not a live observation.';return;
 }
 img.src=geo?'../assets/actual-map-20261017.png':'../assets/earth-horizon-20261030.webp';
 img.alt=geo?'Dated Archo geographic application capture with clustered admitted records':'Illustrative Earth horizon';
 tools.hidden=!geo;
 note.textContent=geo?'Actual application capture · 17 October 2026. Source coverage and dates vary. Not a live map.':'Illustrative orbital artwork, not a live observation.';
 applyZoom();
 frame.scrollLeft=geo?captureScroll[0]:0;frame.scrollTop=geo?captureScroll[1]:0;
}
globe.addEventListener('click',()=>selectView('globe'));
cinema.addEventListener('click',()=>selectView('cinema'));geography.addEventListener('click',()=>selectView('geography'));
document.querySelector('#zoom-in').addEventListener('click',()=>{zoom=Math.min(250,zoom+50);applyZoom()});
document.querySelector('#zoom-out').addEventListener('click',()=>{zoom=Math.max(100,zoom-50);applyZoom()});
document.querySelector('#zoom-reset').addEventListener('click',()=>{zoom=100;applyZoom();frame.scrollLeft=0;frame.scrollTop=0});
window.addEventListener('hashchange',sync);sync();applyZoom();

// Guided entry reuses the existing hash navigation and metric controls.
document.querySelectorAll('[data-start]').forEach(a=>a.addEventListener('click',()=>{const id=a.dataset.start;if(id==='earth'||id==='people')document.querySelector('[data-metric="'+(id==='earth'?'ocean':'population')+'"]').click();}));
document.querySelectorAll('[data-activate]').forEach(b=>b.addEventListener('click',()=>document.querySelector('[data-metric="'+b.dataset.activate+'"]').click()));
