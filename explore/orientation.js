// One camera owner: renderer. Session storage holds only explicit geographic selections.
const q=s=>document.querySelector(s);
let pinned=null, observer=null, watched=null;
try{const p=JSON.parse(sessionStorage.getItem('archo.orientation.v1')||'null');if(p&&Number.isFinite(p.lon)&&Number.isFinite(p.lat)&&Math.abs(p.lon)<=180&&Math.abs(p.lat)<=90)pinned=p;}catch{}
export function apply(lon,lat){
 const c=q('canvas[data-earth-globe]');const out=q('#orientation-status');
 if(!Number.isFinite(lon)||!Number.isFinite(lat)||Math.abs(lon)>180||Math.abs(lat)>90){out.textContent='Enter longitude −180 to 180 and latitude −90 to 90.';return false;}
 if(!c||!window.ArchoGlobe?.setOrientation(c,lon,lat)){out.textContent='Geographic orientation unavailable until WebGL is ready.';return false;}
 c.dataset.northUp='true';
 pinned={lon,lat};try{sessionStorage.setItem('archo.orientation.v1',JSON.stringify(pinned));}catch{}
 q('#geo-lon').value=lon;q('#geo-lat').value=lat;
 out.textContent='Pinned view: '+lon+'° longitude, '+lat+'° latitude. Motion paused.';
 document.querySelectorAll('[data-orientation]').forEach(b=>b.setAttribute('aria-pressed',String(Number(b.dataset.lon)===lon&&Number(b.dataset.lat)===lat)));
 return true;
}
function watch(){
 const c=q('canvas[data-earth-globe]');if(!c||watched===c)return;
 observer?.disconnect();watched=c;let restored=false;
 function ready(){if(c.dataset.earthState==='fallback'||c.dataset.earthRenderer==='cinematic'){q('#orientation-status').textContent='Orientation unavailable in illustrative fallback.';return;}if(!restored&&pinned&&c.dataset.earthRenderer==='webgl'&&Number(c.dataset.earthFrame)>0){restored=true;apply(pinned.lon,pinned.lat);}}
 observer=new MutationObserver(ready);observer.observe(c,{attributes:true,attributeFilter:['data-earth-state','data-earth-renderer','data-earth-frame']});ready();
}
document.addEventListener('archo-view-change',()=>queueMicrotask(watch));
document.querySelectorAll('[data-orientation]').forEach(b=>{b.setAttribute('aria-pressed','false');b.addEventListener('click',()=>apply(Number(b.dataset.lon),Number(b.dataset.lat)));});
q('#geo-apply').addEventListener('click',()=>{const a=q('#geo-lon'),b=q('#geo-lat');apply(a.valueAsNumber,b.valueAsNumber);});
watch();

document.addEventListener('archo-orient-request',async e=>{const {lon,lat}=e.detail||{};for(let i=0;i<100;i++){if(apply(lon,lat))return;await new Promise(r=>setTimeout(r,100));}});
