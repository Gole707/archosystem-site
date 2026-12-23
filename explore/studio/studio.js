import './earth.js';
import {lessons} from './lessons.js';
const q = id => document.getElementById(id);
const study=q('study'), canvas=q('model');
let part=false;
let engine, models, mode, index, playing=false, frame=true, failed=false;
const motion=matchMedia('(prefers-reduced-motion: reduce)');
const entry={water:0,storage:2,use:3};
const labels=lessons.map(([label])=>label);
const all=s=>document.querySelectorAll(s);
function run(value) {
  playing=value;
  q('animate').textContent=value?'Pause flow':'Play flow';
  engine?.play(value);
}
function unavailable() {
  failed=true;
  run(false);
  canvas.hidden=true;
  q('pins').hidden=true;
  q('unavailable').hidden=false;
  document.querySelector('.model-tools').hidden=true;
  q('model-help').hidden=true;
}
function focusStage() {
  if (!engine || failed) return;
  if (mode==='water') {
    engine.reset();
    const [x,z]=models.stations[index];
    engine.focus(index+1,[x*.68,0,z*.68,1.46]);
  }
}
function step(i,overview=false) {
  for(const pin of q('pins').children)pin.setAttribute('aria-pressed',pin.dataset.step==i);
  index=i;
  const [name,title,concept,prompt,realm,symbol]=lessons[i];
  for (const b of q('stages').children) b.setAttribute('aria-pressed',b.dataset.step==i);
  const cases=[
    ['Water sources and service areas','../magazine/issue-01/the-water-story-starts-outside-the-fence/'],
    ['Water reuse in Quincy','../magazine/issue-01/quincy-a-utility-behind-the-cloud/'],
    ['ArchoTank · development concept','../archotank/#applications'],
    ['Power and copper in the grid','../magazine/issue-01/from-copper-to-the-grid/'],
    ['AlexRenew · wastewater storage','../portfolio/alexrenew/'],
    ['Archo Intelligence · wastewater demo','../intelligence/demo/']
  ];
  q('case').replaceChildren(link(...cases[i]));
  q('crystal-link').textContent=symbol+' in 3D';
  q('crystal-link').onclick=()=>show(symbol);
  q('study-type').textContent='0'+(i+1)+' / '+name;
  q('study-title').textContent=title;
  if (!motion.matches && study.open) {
    q('concept').animate([{opacity:.25,transform:'translateY(5px)'},{opacity:1,transform:'none'}],{duration:240});
  }
  q('concept').textContent=concept;
  q('prompt').textContent=prompt;
  q('balance').hidden=i!==2;
  q('study-geography').hidden=i!==3 || !q('country-select').value;
  q('study-geography').textContent=q('country-reading').textContent;
  q('forward').textContent=i===5?'Return to intake':labels[i+1]+' →';
  q('forward').onclick=()=>{
    step((i+1)%6);
    q('study-title').focus({preventScroll:true});
    if (matchMedia('(max-width:959px)').matches) q('study-title').scrollIntoView({block:'nearest'});
  };
  q('realm-link').textContent=realm+' realm';
  q('realm-link').onclick=()=>exitTo(()=>[...all('[data-deck-realm]')].find(b=>b.lastChild.textContent.trim()===realm).click());
  elementLink(symbol);
  canvas.setAttribute('aria-label','Water system, selected stage '+name);
  if(!overview) {
    focusStage();
    if (!q('stages').contains(document.activeElement)) study.scrollTop=0;
  } else if(!failed)engine.focus(i+1,[0,0,0,1]);
}
function exitTo(callback) {
  study.close();
  if(q('orbit').open) {
    q('orbit').addEventListener('close',callback,{once:true});
    q('orbit').close();
  } else callback();
}
function elementLink(symbol) {
  const select=q('element-select');
  q('element-link').textContent='Catalog · '+symbol;
  q('element-link').onclick=()=>exitTo(()=>{
    select.value=symbol;
    select.dispatchEvent(new Event('change'));
    q('element-catalog').open=!models.crystals[symbol];
    document.querySelector('[data-lens=materials]').click();
    if(q('element-catalog').open)select.focus();
  });
}
function link(label,href) {
  const a=document.createElement('a');
  a.textContent=label;a.href=href;
  return a;
}
function show(next,i=0,asPart=false,overview=false) {
  part=asPart;
  mode=next;
  run(false);
  const water=mode==='water', h2o=mode==='H2O';
  for(const button of all('[data-mode]')) button.setAttribute('aria-pressed',button.dataset.mode===mode);
  for(const id of ['stages','animate','realm-link','map-link','crystal-link','case'])q(id).hidden=!water;
  q('balance').hidden=q('study-geography').hidden=true;
  q('frame').hidden=water||h2o||part;
  q('part').hidden=water||h2o;
  q('part').textContent=part?'Crystal':'Component';
  q('pins').hidden=!water||failed;
  engine?.markers([]);
  q('study-links').parentElement.open=false;
  q('element-link').disabled=q('element-select').disabled;
  q('forward').disabled=h2o && q('element-select').disabled;
  q('realm-link').disabled=q('map-link').disabled=document.querySelector('[data-metric=ocean]').disabled;
  if (water) {
    if(!failed)engine.load(models.district(),[7.45,4.45,.42,.57]);
    q('model-limit').textContent='Illustrative district, no scale. Blue marks supply and amber marks the return path. Moving highlights indicate direction only. Actual systems include additional branches and treatment steps.';
    q('study-links').replaceChildren(
      link('Water outside the fence','../magazine/issue-01/the-water-story-starts-outside-the-fence/'),
      link('Quincy water reuse','../magazine/issue-01/quincy-a-utility-behind-the-cloud/'),
      link('US EPA · municipal wastewater','https://www.epa.gov/npdes/municipal-wastewater'));
    if (!failed) {
      engine.markers(models.stations.map(([x,z],j)=>({
        point:[x,[.32,.68,1.67,1.87,.68,.32][j],z],element:q('pins').children[j]
      })));
      balance();
    }
    step(i,overview);
    if(!motion.matches && !failed)run(true);
  } else {
    const [name,title,concept,prompt] = part ? models.applications[mode] : h2o ?
      ['Water molecule','Why is water bent?','Two hydrogen atoms (white) bond to one oxygen (red). Two lone pairs on oxygen help shape the molecule. The H–O–H angle is about 104.5°.','Oxygen attracts the shared electrons more strongly. The bent shape means the bond dipoles do not cancel. Water is polar.'] :
      [models.crystals[mode][0],models.crystals[mode][1],...models.crystals[mode].slice(3)];
    q('study-type').textContent=name+' / '+(h2o?'H₂O':mode);
    q('study-title').textContent=title;
    q('concept').textContent=concept;
    q('prompt').textContent=prompt;
    canvas.setAttribute('aria-label',name+', '+title);
    q('model-limit').textContent=part?'Simplified component geometry. Dimensions, connections and materials are illustrative. No design or product specification is implied.':h2o?'Idealized geometry of one molecule. Sphere sizes are symbolic.':'Idealized elemental structure at ordinary pressure and room temperature. The cube marks the repeating cell. Spheres show sites with reduced radii. Interior lines in silicon show nearest neighbors within this cell.';
    q('forward').textContent=h2o?'Hydrogen in the catalog':'Study the water system →';
    q('forward').onclick=h2o?()=>{elementLink('H');q('element-link').click()}:()=>{
      show('water',({Fe:2,Cu:3,Ca:4,Si:1})[mode]);
      q('study-title').focus({preventScroll:true});
    };
    elementLink(h2o?'O':mode);
    q('study-links').replaceChildren(h2o?
      link('PubChem · Water','https://pubchem.ncbi.nlm.nih.gov/compound/Water'):
      link('OpenStax Chemistry 2e · Lattice structures','https://openstax.org/books/chemistry-2e/pages/10-6-lattice-structures-in-crystalline-solids'));
    if(!failed && part)engine.load(models.component(mode),[2.12,2.04,-.58,mode==='Ca'?.79:.34]);
    else if(!failed)engine.load(h2o?models.molecule():models.crystal(mode,frame),h2o?[1.99,1.42,.22,.15]:[2.13,2.04,.61,.36]);
  }
  study.scrollTop=0;
}
async function launch(button) {
  const key=button.dataset.study;
  const realm=q('realm-selection').textContent;
  const i=key==='realm'?({'Wastewater':4,'Drinking Water':1,'Energy':3}[realm]??0):entry[key]??0;
  study.showModal();
  study.setAttribute('aria-busy','true');
  q('study-title').textContent='Preparing the study…';
  const earth=document.querySelector('[data-earth-motion]');
  if (earth.dataset.motionState==='playing') {
    earth.click();
    study.addEventListener('close',()=>{
      if(!motion.matches && earth.dataset.motionState==='paused')earth.click();
    },{once:true});
  }
  try {
    const [library,graphics]=await Promise.all([import('./models.js'),import('./renderer.js').catch(()=>null)]);
    models=library;
    if (!study.open) return;
    if (!engine && !failed) {
      try {engine=graphics.renderer(canvas,unavailable)}
      catch {unavailable()}
    }
    if(study.open)show(key==='current'?q('element-select').value:key==='H2O'?key:'water',i,false,key==='water');
  } catch {
    unavailable();
    q('study-title').textContent='The model could not load. Close this view and reload to retry.';
  } finally {
    study.removeAttribute('aria-busy');
  }
}
lessons.forEach(([name],i)=>{
  const b=document.createElement('button');
  b.textContent=(i+1)+' '+name;
  b.dataset.step=i;
  b.onclick=()=>step(i);
  q('stages').append(b);
  const pin=document.createElement('button');
  pin.dataset.step=i;
  pin.tabIndex=-1;
  pin.textContent=i+1;
  pin.setAttribute('aria-label','Inspect '+name);
  pin.onclick=()=>step(i);
  q('pins').append(pin);
});
for(const b of all('[data-study]')) {b.hidden=false;b.onclick=()=>launch(b)}
for(const b of all('[data-mode]')) b.onclick=()=>{if(models)show(b.dataset.mode,0,false,true)};
function updateLinks() {
  q('realm-link').disabled=q('map-link').disabled=document.querySelector('[data-metric=ocean]').disabled;
  q('element-link').disabled=q('element-select').disabled;
  if(mode==='H2O')q('forward').disabled=q('element-select').disabled;
}
document.addEventListener('archo-references-ready',updateLinks);
new MutationObserver(updateLinks).observe(q('element-select'),{attributeFilter:['disabled']});
study.onclose=()=>run(false);
q('leave').onclick=()=>study.close();
q('animate').onclick=()=>run(!playing);
motion.onchange=e=>{if(e.matches)run(false)};
q('part').onclick=()=>show(mode,0,!part);
q('frame').onclick=()=>{
  frame=!frame;
  q('frame').setAttribute('aria-pressed',frame);
  show(mode);
};
q('home-view').onclick=()=>{engine.reset();engine.focus(mode==='water'?index+1:0,[0,0,0,1])};
q('left').onclick=()=>engine.adjust(-.28,0);
q('right').onclick=()=>engine.adjust(.28,0);
q('closer').onclick=()=>engine.adjust(0,0,1.2);
q('farther').onclick=()=>engine.adjust(0,0,1/1.2);
q('map-link').onclick=()=>{
  study.close();
  if(!q('orbit').open)q('launch-earth').click();
  q('orbit').scrollTop=0;
  q('totals').click();
};
function balance() {
  const a=Number(q('inlet').value),b=Number(q('outlet').value);
  q('inlet-rate').value=a+' m³/h';
  q('outlet-rate').value=b+' m³/h';
  q('volume').value=100+a-b;
  engine?.level((100+a-b)/200);
  q('balance-result').value=(100+a-b)+' m³ remaining · '+b+' m³ delivered';
}
q('inlet').oninput=q('outlet').oninput=balance;
balance();
