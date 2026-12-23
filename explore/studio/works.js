import {settling} from './returns.js';
import {works,casting,plans} from './works-model.js';
import {chapters,trials,reading} from './works-data.js';

const q=id=>document.getElementById(id);
const label={waste:'Wastewater',supply:'Drinking water',casting:'Concrete pipe'};
const evidence={
  waste:['US EPA · Municipal wastewater','https://www.epa.gov/npdes/municipal-wastewater'],
  gas:['US EPA · Anaerobic digestion','https://www.epa.gov/anaerobic-digestion/basic-information-about-anaerobic-digestion-ad'],
  supply:['CDC · Drinking water treatment','https://www.cdc.gov/drinking-water/about/how-water-treatment-works.html'],
  casting:['US EPA · Cement production','https://www.epa.gov/ghgreporting/subpart-h-cement-production']
};
const format=n=>Number(n.toFixed(2)).toLocaleString('en-US');
const destinations={waste:[4,4,4,4,5,4],supply:[0,1,1,1,2,3]};
const points={...plans,casting:[[-4.14,-.53,.36],[-2.64,.75,.03],[0,1.71,.3],[0,-.6,1.36]]};

export function facilities({engine,material,element,district,power,realm,link,run}){
  let plant='waste',page='waste',key;
  const stage={waste:0,supply:0,casting:0}, poses={}, flow={waste:1000,supply:1000};
  const settings=Object.fromEntries(Object.entries(trials).map(([k,t])=>[k,t[4]]));
  function batch(){
    const concentration=+q('batch-conc').value,split=+q('batch-split').value;
    const {incoming,settled,remaining}=settling(+q('sewer-batch').dataset.volume,concentration,split);
    q('batch-conc-out').value=concentration+' mg/L';
    q('batch-split-out').value=split+'%';
    q('batch-mass').textContent=incoming.toFixed(2)+' kg entering · '+settled.toFixed(2)+' kg to solids · '+remaining.toFixed(2)+' kg in the liquid stream.';
  }
  q('batch-conc').oninput=q('batch-split').oninput=batch;
  function compute(){
    const v=settings[key]=Number(q('parameter').value);
    const f=flow[plant]=Number(q('daily').value);
    const [name,unit,,,,,result,units,formula]=trials[key];
    q('flow-value').value=format(f)+' m³/day';
    q('parameter-value').value=format(v)+' '+unit;
    q('parameter-name').textContent=name;
    q('result-name').textContent=result;
    const amount=reading(key,f,v);
    q('works-result').value=format(amount)+' '+units;
    q('energy-pair').hidden=!['air','gas'].includes(key);
    if(!q('energy-pair').hidden){
      const air=reading('air',flow.waste,settings.air),gas=reading('gas',flow.waste,settings.gas);
      for(const [id,total] of [['air',air],['gas',gas]]){
        q(id+'-total').textContent=format(total);
        Object.assign(q(id+'-bar'),{max:Math.max(air,gas,1),value:total});
      }
    }
    q('equation').textContent=formula+(key==='stone'?' Remaining CaO ≈ '+format(v-amount)+' kg.':'');
  }
  function trial(next){
    q('works-trial').hidden=!next;
    if(!next)return;
    key=next;
    const [,,min,max,,step]=trials[key];
    Object.assign(q('parameter'),{min,max,step,value:settings[key]});
    q('daily').value=flow[plant];
    q('daily-line').hidden=['gas','stone'].includes(key);
    compute();
  }
  q('daily').oninput=q('parameter').oninput=compute;
  function select(i,overview=false){
    stage[page]=i;
    const list=chapters[page], [name,title,text,note,symbol]=list[i], part=page==='casting';
    const grid=!part&&((page==='waste'&&i===2)||(page==='supply'&&i===5));
    const store=page==='supply'&&i===4;
    q('sewer-receipt').hidden=page!=='waste'||!q('sewer-batch').textContent;
    q('batch-solids').hidden=q('sewer-receipt').hidden||![1,5].includes(i);
    if(!q('batch-solids').hidden)batch();
    q('study-type').textContent=label[page]+'   /   0'+(i+1)+'   '+name;
    q('study-title').textContent=title;
    q('resume-works').hidden=false;
    q('resume-works').textContent='Resume '+label[page].toLowerCase()+' · '+name;
    q('concept').textContent=text;
    q('model').setAttribute('aria-label',label[page]+', '+name+'. Use the numbered stops to inspect each stage.');
    q('inspection').textContent=note;
    q('works-evidence').open=store;
    q('works-source').replaceChildren(link(...evidence[page==='waste'&&i===5?'gas':page]));
    q('works-context').textContent=part?'Back to '+label[plant].toLowerCase():store?'Run storage balance':grid?'Explore power':'Inspect pipe layers';
    q('works-context').onclick=()=>part?open(plant):store?district(2):grid?power():open('casting');
    q('works-route').textContent=part?'Return to district':page==='waste'?'Follow drinking water →':'Follow used water →';
    q('works-route').onclick=()=>part?district(4):open(page==='waste'?'supply':'waste');
    q('works-branch').hidden=part||page==='supply'||![1,2,3,5].includes(i);
    q('works-branch').textContent=i===5?'Return to liquid stream':'Follow solids →';
    q('works-branch').onclick=()=>select(i===5?2:5);
    q('forward').textContent=i+1===list.length?'Overview ↺':list[i+1][0]+' →';
    if(page==='waste'&&i===4)q('forward').textContent='Switch to solids →';
    q('forward').onclick=()=>{if(i+1===list.length)fit();else select(i+1)};
    q('crystal-link').textContent=symbol+' in 3D';
    q('crystal-link').onclick=()=>material(symbol);
    element(symbol);
    q('case').replaceChildren(store?link('ArchoTank · prototype development','../archotank/#applications'):
      page==='waste'&&i===5?link('Bioenergy · project context','../portfolio/maryland-bioenergy-center/'):
      page==='waste'?link('AlexRenew · storage case','../portfolio/alexrenew/'):
      link('Water outside the fence','../magazine/issue-01/the-water-story-starts-outside-the-fence/'));
    q('realm-link').textContent=label[plant]+' realm';
    q('realm-link').onclick=()=>realm(plant==='waste'?7:1);
    q('model-limit').textContent='Illustrative study · Geometry, flows and inputs are independent of location. No facility rating or design validation.';
    q('study-links').textContent='The two plants have independent daily flows. Flow paths are schematic. Tracers show direction, not speed. The power experiment models district supply separately.';
    trial(part?'stone':page==='waste'?[null,null,'air',null,'load','gas'][i]:[null,null,null,'time',null,'head'][i]);
    for(const el of document.querySelectorAll('[data-stop]'))el.setAttribute('aria-pressed',el.dataset.stop==i);
    const [x,y,z]=points[page][i];
    const camera=overview?(part?[-1.55,.16,0,1]:[0,.32,0,1]):part?[x*.86,y*.38,0,1.39]:[x*.86,.57,z*.8,1.93];
    engine()?.focus(overview?0:i+1,camera);
    if(!overview)q('study').scrollTop=0;
    if(!overview&&!matchMedia('(prefers-reduced-motion: reduce)').matches)
      q('study-title').animate([{opacity:.35,transform:'translateY(7px)'},{opacity:1,transform:'none'}],{duration:320});
  }
  function fit(){engine()?.reset();select(0,true)}
  function save(){if(engine())poses[page]=engine().pose()}
  function open(next=page,fresh=false){
    if(q('study').dataset.works)save();
    run(false);
    page=next;
    if(page!=='casting')plant=page;
    q('study').dataset.works=page;
    const part=page==='casting',gl=engine();
    for(const id of ['works-nav','works-notes','works-route','works-context','crystal-link','map-link','realm-link','case'])q(id).hidden=false;
    q('works-pins').hidden=!gl;
    q('animate').hidden=part;
    q('works-caption').textContent=part?'Material section':page==='waste'?'Water recovery works':'Surface water works';
    for(const el of document.querySelectorAll('[data-works] button[data-site]'))el.setAttribute('aria-pressed',page===el.dataset.site);
    q('works-stops').replaceChildren();
    q('works-pins').replaceChildren();
    const pins=chapters[page].map(([name],i)=>{
      const button=document.createElement('button'),pin=document.createElement('button');
      button.textContent=name;pin.textContent=i+1;pin.tabIndex=-1;
      pin.setAttribute('aria-label',name);
      button.dataset.stop=pin.dataset.stop=i;
      button.onclick=pin.onclick=()=>select(i);
      q('works-stops').append(button);
      q('works-pins').append(pin);
      return {point:points[page][i],element:pin};
    });
    if(gl){
      gl.load(part?casting():works(page),part?[4.45,3.25,-.46,.42]:[7.98,5.04,.41,.64],true);
      gl.markers(pins);
    }
    if(!matchMedia('(prefers-reduced-motion: reduce)').matches){
      q('works-caption').animate([{opacity:.1,letterSpacing:'.38em'},{opacity:1,letterSpacing:'.24em'}],{duration:500});
    }
    const prior=!fresh&&poses[page];
    select(fresh?0:stage[page],!prior);
    if(prior)gl?.resume(prior);
    q('study').scrollTop=0;
  }
  for(const b of document.querySelectorAll('[data-site]'))b.onclick=()=>open(b.dataset.site);
  q('district-back').onclick=()=>district(destinations[plant][stage[plant]]);
  function leave(){
    save();
    delete q('study').dataset.works;
    for(const id of ['works-nav','works-notes','works-pins','works-route','works-context','works-branch'])q(id).hidden=true;
  }
  return {open,leave,fit,select};
}
