import { showComponent } from './connections.js';
// Public factual identity and educational relationship graph, no private runtime.
const q=s=>document.querySelector(s);
const buttons=[...document.querySelectorAll('[data-matter]')];
let data,catalog,graph;
const relationLabels={associated_feedstock:'Material origin',processed_through:'Transformation',forms_or_contributes_to:'Component',used_in:'Engineering application'};
const get=async p=>{const r=await fetch(p);if(!r.ok)throw Error('Unavailable');return r.json()};
function setTabStop(symbol){
 document.querySelectorAll('[data-element-symbol]').forEach(b=>b.tabIndex=b.dataset.elementSymbol===symbol?0:-1);
}
function moveInTable(event){
 const current=catalog.elements.find(x=>x.symbol===event.target.dataset.elementSymbol);
 if(!current)return;
 let next;
 const index=current.number-1;
 if(event.key==='ArrowRight')next=catalog.elements[Math.min(index+1,117)];
 else if(event.key==='ArrowLeft')next=catalog.elements[Math.max(index-1,0)];
 else if(event.key==='Home')next=catalog.elements[0];
 else if(event.key==='End')next=catalog.elements[117];
 else if(event.key==='ArrowDown'||event.key==='ArrowUp'){
  const direction=event.key==='ArrowDown'?1:-1;
  next=catalog.elements.filter(x=>x.column===current.column&&(x.row-current.row)*direction>0)
   .sort((a,b)=>Math.abs(a.row-current.row)-Math.abs(b.row-current.row))[0]||current;
 }else return;
 event.preventDefault();
 setTabStop(next.symbol);
 const button=q('[data-element-symbol="'+next.symbol+'"]');
 button.focus({preventScroll:true});
 button.scrollIntoView({block:'nearest',inline:'nearest',behavior:'instant'});
}
function select(symbol){
 const identity=catalog.elements.find(x=>x.symbol===symbol);if(!identity)return;
 const e=data.entries.find(x=>x.symbol===symbol),j=graph.journeys.find(x=>x.element_id===identity.id);
 q('#element-select').value=symbol;
 setTabStop(symbol);
 [...buttons,...document.querySelectorAll('[data-element-symbol]')].forEach(b=>b.setAttribute('aria-pressed',String((b.dataset.matter||b.dataset.elementSymbol)===symbol)));
 q('#element-status').textContent=identity.name+' · '+identity.symbol+' · atomic number '+identity.number+' · '+(j?'Material journey available':'Element identity. A material journey is not yet available; choose Iron, Silicon, Calcium or Copper to explore one.');
 q('#relationship-detail').hidden=true;q('#matter-content').hidden=!e||!j;
 q('#matter-status').textContent=identity.name+(j?' journey selected.':' identity selected; material journey not yet available.')+' Earth context retained.';
 if(e&&j){
 showComponent(symbol);
 q('#matter-kicker').textContent='Atomic number '+e.number+' · '+e.symbol;
 q('#matter-title').textContent=e.name+' → '+e.material;
 q('#matter-detail').textContent=e.detail;q('#matter-boundary').textContent=e.boundary;
 q('#matter-path').replaceChildren(...j.path.map(id=>{const edge=graph.edges.find(x=>x.id===id),node=graph.nodes.find(x=>x.id===edge.to),li=document.createElement('li'),b=document.createElement('button');b.type='button';b.textContent=node.label;b.dataset.relationship=id;b.addEventListener('click',()=>{document.querySelectorAll('[data-relationship]').forEach(item=>item.setAttribute('aria-pressed',String(item===b)));q('#relationship-title').textContent=relationLabels[edge.type]+' · '+node.label;q('#relationship-note').textContent='General material knowledge. This is an educational pathway; independent review of this specific relationship is pending. See the sources and limitations below.';q('#relationship-detail').hidden=false;q('#matter-evidence').open=true;});li.append(b);return li;}));
 q('#matter-source-text').textContent=e.evidence.text;q('#matter-sources').replaceChildren(...e.evidence.links.map(x=>{const a=document.createElement('a');a.href=x.url;a.textContent=x.label;return a;}));
 }
 try{sessionStorage.setItem('archo.matter.v1',symbol)}catch{}
}
try{
 [data,catalog,graph]=await Promise.all([get('./data/matter.json'),get('./data/elements.json'),get('./data/material-relationships.json')]);
 if(catalog.schema_version!==1||catalog.elements.length!==118||new Set(catalog.elements.map(x=>x.symbol)).size!==118||catalog.elements.some((x,i)=>x.number!==i+1)||graph.schema_version!==1||graph.edges.some(x=>!graph.nodes.some(n=>n.id===x.to)||!graph.evidence.some(e=>e.id===x.evidence_id)))throw Error('Invalid package');
 const selectBox=q('#element-select');selectBox.replaceChildren(...catalog.elements.map(x=>{const o=document.createElement('option');o.value=x.symbol;o.textContent=x.number+' — '+x.name+' ('+x.symbol+')';return o;}));selectBox.disabled=false;selectBox.addEventListener('change',()=>select(selectBox.value));
 const grid=q('#element-grid');grid.addEventListener('keydown',moveInTable);for(let row=1;row<=9;row++)for(let col=1;col<=18;col++){const x=catalog.elements.find(e=>e.row===row&&e.column===col);if(!x){const span=document.createElement('span');span.className='element-empty';span.setAttribute('aria-hidden','true');grid.append(span);continue;}const b=document.createElement('button');b.type='button';b.tabIndex=-1;b.dataset.elementSymbol=x.symbol;b.dataset.journey=String(graph.journeys.some(j=>j.element_id===x.id));b.setAttribute('aria-label',x.name+' atomic number '+x.number);const n=document.createElement('small'),s=document.createElement('strong');n.textContent=x.number;s.textContent=x.symbol;b.append(n,s);b.addEventListener('click',()=>select(x.symbol));grid.append(b);}
 q("#to-matter").disabled=false;
 buttons.forEach(b=>b.addEventListener('click',()=>select(b.dataset.matter)));let saved='Cu';try{saved=sessionStorage.getItem('archo.matter.v1')||saved}catch{}select(catalog.elements.some(e=>e.symbol===saved)?saved:'Cu');
}catch{buttons.forEach(b=>b.disabled=true);q('#matter-content').hidden=true;q('#element-select').disabled=true;q('#matter-status').textContent='Material knowledge unavailable. Existing public reading links remain usable.'}
