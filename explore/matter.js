// Public knowledge only. No model, geographic mutation, or private runtime.
const q=s=>document.querySelector(s);
const buttons=[...document.querySelectorAll('[data-matter]')];
let data=null;
function select(symbol){
 const e=data?.entries.find(e=>e.symbol===symbol);if(!e)return;
 buttons.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.matter===symbol)));
 q('#matter-kicker').textContent='Atomic number '+e.number+' · '+e.symbol;
 q('#matter-title').textContent=e.name+' → '+e.material;
 q('#matter-detail').textContent=e.detail;
 q('#matter-boundary').textContent=e.boundary;
 q('#matter-path').replaceChildren(...e.stages.map(x=>{const li=document.createElement('li');li.textContent=x;return li;}));
 q('#matter-source-text').textContent=e.evidence.text;
 q('#matter-sources').replaceChildren(...e.evidence.links.map(x=>{const a=document.createElement('a');a.href=x.url;a.textContent=x.label;return a;}));
 q('#matter-content').hidden=false;q('#matter-status').textContent=e.name+' journey selected. Earth context retained.';
 try{sessionStorage.setItem('archo.matter.v1',symbol);}catch{}
}
try{const response=await fetch('./data/matter.json');if(!response.ok)throw Error('unavailable');data=await response.json();if(data.schema_version!==1||data.entries.length!==4||new Set(data.entries.map(e=>e.symbol)).size!==4)throw Error('invalid package');
 buttons.forEach(b=>b.addEventListener('click',()=>select(b.dataset.matter)));
 let saved='Cu';try{saved=sessionStorage.getItem('archo.matter.v1')||saved;}catch{}select(data.entries.some(e=>e.symbol===saved)?saved:'Cu');
}catch{buttons.forEach(b=>b.disabled=true);q('#matter-content').hidden=true;q('#matter-status').textContent='Material journeys unavailable. Existing public reading links remain usable.';}
