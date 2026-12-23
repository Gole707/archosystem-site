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
let mode='cinema', zoom=100, captureScroll=[0,0], pendingMetric=null;
let activeLens='earth';
try{
 const saved=sessionStorage.getItem('archo.perspective.v1');
 if(links.some(link=>link.dataset.lens===saved))activeLens=saved;
}catch{}
function sync(){
 // A page-section hash is a location, not a request to reset the perspective.
 const requested=links.find(link=>link.dataset.lens===location.hash.slice(1));
 if(requested)activeLens=requested.dataset.lens;
 const selected=links.find(link=>link.dataset.lens===activeLens);
 for(const link of links){
  const active=link===selected;
  if(active)link.setAttribute('aria-current','location');else link.removeAttribute('aria-current');
  document.getElementById(link.dataset.lens).hidden=!active;
 }
 panels.dataset.enhanced='';
 document.querySelector('.observation-layout').dataset.perspective=activeLens;
 document.querySelectorAll('[data-resume]').forEach(a=>{
  a.href='#'+activeLens;
  a.textContent='Return to '+selected.textContent+' exploration →';
 });
 try{sessionStorage.setItem('archo.perspective.v1',activeLens)}catch{}
 status.textContent=selected.textContent+' perspective selected. Earth context retained.';
}
function focusDestination(id){
 const target=document.getElementById(id);
 if(!target)return;
 if(!target.hasAttribute('tabindex'))target.tabIndex=-1;
 target.focus({preventScroll:true});
 target.scrollIntoView({block:'start',behavior:'instant'});
}
function navigate(hash, destination=hash.slice(1)){
 if(location.hash!==hash)history.pushState(null,'',hash);
 sync();
 focusDestination(destination);
}
function requestMetric(id){
 const button=document.querySelector('[data-metric="'+id+'"]');
 if(document.querySelector('.metric-rail').dataset.referenceState==='failed'){
  pendingMetric=null;
  status.textContent='References are unavailable. You can still explore the public reading links.';
  return;
 }
 if(button.disabled){
  pendingMetric=id;
  status.textContent='Loading references. Your selection will open when they are ready.';
 }else{
  pendingMetric=null;
  button.click();
 }
}
document.addEventListener('archo-references-ready',()=>{
 if(pendingMetric)requestMetric(pendingMetric);
});
document.addEventListener('archo-references-failed',()=>{
 pendingMetric=null;
 status.textContent='References are unavailable. You can still explore the public reading links.';
});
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
 document.querySelector('#orientation-options').hidden=!isGlobe;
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
window.addEventListener('hashchange',()=>{sync();focusDestination(location.hash.slice(1));});
window.addEventListener('popstate',sync);
sync();applyZoom();

// Reveal hidden perspectives before moving keyboard focus or scrolling to them.
document.addEventListener('click',event=>{
 const a=event.target.closest('a[href^="#"]');
 if(!a||event.defaultPrevented||event.button!==0||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;
 const hash=a.getAttribute('href');
 if(!document.getElementById(hash.slice(1)))return;
 event.preventDefault();
 const id=a.dataset.start;
 if(id){
  pendingMetric=null;
  navigate(hash,id==='materials'?'materials':'perspective-title');
  if(id==='earth'||id==='people')requestMetric(id==='earth'?'ocean':'population');
 }else navigate(hash);
});
document.querySelectorAll('[data-activate]').forEach(button=>button.addEventListener('click',()=>{
 requestMetric(button.dataset.activate);
 focusDestination(button.dataset.activate==='ocean'?'observation-title':'metric-title');
}));
