import {flowline} from './flowline.js';
import {light} from './sunlight.js';
import {clock} from './daylight.js';
import {station,laminate} from './array.js';
import {districtModel} from './district-model.js';
import {works} from './works-model.js';
import {street,conduit} from './sewer-model.js';
import {clarifier} from './clarifier.js';
import {crystal} from './models.js';

const q=id=>document.getElementById(id);
const write=(id,value)=>{q('trace-'+id).textContent=value};
const volume=v=>v.toFixed(1)+' m³';
const mass=v=>v.toFixed(2)+' kg';
const energy=v=>v.toFixed(2)+' kWh';
const variables={
  capacity:['Battery','kWh',0,20,5],
  diameter:['Branch bore','mm',65,150,5],
  limit:['Inlet limit','m³/h',0,40,2],
  buffer:['Buffer','m³',0,80,5],
  share:['Return','%',50,100,5],
  concentration:['Solids','mg/L',50,400,10],
  capture:['Capture','%',0,100,5],
  tilt:['Panel tilt','°',0,75,5]
};
const stops=[
  ['Harvesting daylight','The array changes output as the Sun moves. Stored electricity can keep the pump running after the direct beam fades.','capacity'],
  ['Gravity to the tap','Water leaves the elevated tank through three separate branches. Widen the bore and compare how much reaches the district.','diameter'],
  ['Beneath the street','Used water reaches the inlet at different times. When arrivals exceed intake, the balance fills the buffer before any excess leaves this model.','limit'],
  ['Separating solids','Water enters through a central well. Settleable particles descend toward the scraper. Liquid flows out over the perimeter weir.','capture'],
  ['Inside a solar cell','A silicon absorber converts light into electrical current. Glass protects the cell. The metal contacts collect charge. Layer spacing is exaggerated.','tilt']
];
const details=[
  [['Array',[-1.9,.55,0,1.48]],['Pump',[3,.62,0,1.7]]],
  [['Tank section']],
  [['Buffer',[3,-.92,1,1.78]],['Inlet',[4.52,.1,.63,1.64]],['Pipe section']],
  [['Feed well',[0,.5,0,1.65]],['Weir',[3.2,.5,-.4,1.9]],['Scraper',[.75,-1.36,.22,1.85]],['Whole plant']],
  [['Silicon cell'],['Crystal']]
];
const destinations=['Other use','In transit','Buffered','Excess','At works'];
const hues=['#9baec4','#bbaaf7','#ffd399','#ff9376','#67e9d4'];

function ribbons(){
  const svg=q('trace-streams');
  function add(tag,attrs){
    const n=document.createElementNS(svg.namespaceURI,tag);
    for(const [key,v] of Object.entries(attrs))n.setAttribute(key,v);
    svg.append(n);
    return n;
  }
  const paths=destinations.map((label,i)=>{
    const y=16+i*38,fill=hues[i];
    const path=add('path',{fill,opacity:.8});
    add('circle',{cx:185,cy:y,r:3,fill});
    add('text',{x:197,y:y+5,fill:'#d6e3eb'}).textContent=label;
    return [path,add('text',{x:377,y:y+5,fill,'text-anchor':'end'})];
  });
  return ({row,streams})=>{
    let left=95-row.delivered*.3;
    paths.forEach(([path,label],i)=>{
      const h=streams[i]*.6,y=16+i*38;
      // A constant-width outlet would imply a second scale. Use a
      // proportional contraction for the whole fan, including zero volumes.
      const top=y-h*.095,bottom=y+h*.095;
      path.setAttribute('d',h>1e-8?
        'M6 '+left+' C86 '+left+' 93 '+top+' 174 '+top+' V'+bottom+
        ' C93 '+bottom+' 86 '+(left+h)+' 6 '+(left+h)+' Z':'');
      label.textContent=volume(streams[i]);
      left+=h;
    });
    svg.setAttribute('aria-label',destinations.map((label,i)=>label+' '+volume(streams[i])).join(', '));
  };
}
export function waterJourney(engine,apply){
  const bores=Array.from(q('service-bore').options,o=>+o.value);
  const draw=ribbons(),time=q('trace-time'),input=q('trace-input'),variable=q('trace-var');
  const nav=[...q('trace-nav').children].slice(1);
  const reduce=matchMedia('(prefers-reduced-motion: reduce)');
  let settings,initial,site,frames,pin,step=0,detail=-1,timer,signature;
  const poses=new Map(),choices=new Map();
  const key=()=>step+'/'+detail;
  const now=()=>settings.start+Number(time.value)/4;
  function pause(){
    clearInterval(timer);timer=null;
    write('play','Play');
  }
  function paint(loaded=false){
    const f=frames[+time.value],{supply,row,solids,tick}=f,gl=engine();
    const sun=light(settings,now());
    if(step===0){
      if(!loaded)gl?.sunlight(sun.sun);
      q('study').classList.toggle('after-sunset',sun.altitude<=0);
    }else q('study').classList.remove('after-sunset');
    if(step===1)gl?.distribution(supply.stored/200,supply.outlets.map(o=>o.fraction));
    if(step===2)gl?.distribution(row.stored/(settings.buffer||1),[row.incoming,row.feed,row.spill]);
    write('elapsed',Math.floor(tick/4)+' h '+tick%4*15+' min');
    time.setAttribute('aria-valuetext',q('trace-elapsed').textContent);
    write('solar',clock(now())+' solar'+(now()>=24?' +1d':''));
    write('sent',volume(supply.delivered));write('in',volume(row.sent));write('kg',mass(solids.settled));
    const [metric,value,explain]=[
      ['Energy to pump',energy(f.pumping),energy(f.generated)+' generated · '+energy(f.charge)+' in battery. '+(tick>24?'Pumping window closed.':'Sun altitude '+sun.altitude.toFixed(1)+'°.')],
      ['In storage',volume(supply.stored),'100 m³ initially + '+volume(supply.accepted)+' admitted − '+volume(supply.delivered)+' delivered. Unmet demand '+volume(supply.unmet)+'.'],
      ['At inlet buffer',volume(row.stored),volume(row.arrived)+' arrived · '+volume(row.excess)+' above capacity. Other use leaves the model at the tap.'],
      ['Captured in sludge',mass(solids.settled),mass(solids.incoming)+' incoming − '+mass(solids.settled)+' captured leaves '+mass(solids.remaining)+' in liquid.'],
      ['Array generation',energy(f.generated),'The silicon lattice contains eight atoms per conventional cell. The assumed 20% conversion efficiency is independent of the lattice drawing.']
    ][step];
    q('trace-particle-note').hidden=step!==3||detail===3;
    write('metric',metric);write('value',value);write('balance',explain);
    draw(f);
    if(pin){
      const diff=(a,b,n)=>((a-b)>0?'+':'')+(a-b).toFixed(n);
      const prior=pin.frames[tick];
      write('delta','Against '+pin.label+' at the same elapsed time · '+diff(supply.delivered,prior.supply.delivered,1)+' m³ delivered · '+diff(solids.settled,prior.solids.settled,2)+' kg captured');
    }else write('delta','');
  }
  function compute(update=true){
    frames=flowline(settings);
    const r=settings.route;
    write('settings',site.name+' · '+settings.latitude.toFixed(1)+'° latitude · start '+clock(settings.start)+' solar · '+settings.area+' m² array · '+settings.tilt+'° tilt · '+settings.capacity+' kWh at '+settings.initial+'% · '+(r?r.rise+' m rise and '+r.length+' m pipe':'30 m ideal lift')+'. Branch bore '+settings.diameter+' mm · '+settings.share+'% returned · '+settings.limit+' m³/h inlet · '+settings.buffer+' m³ buffer · '+settings.concentration+' mg/L · '+settings.capture+'% capture.');
    if(update)paint();
  }
  function load(){
    const gl=engine();
    if(!gl)return;
    const cut=detail===0;
    const [mesh,span]=[
      ()=>[station(settings),[7.4,4.85,-.32,.59]],
      ()=>[districtModel(cut),cut?[2.46,2.45,-.31,.21]:[7.86,4.73,-.28,.46]],
      ()=>detail===2?[conduit(.5),[4.65,2.95,-.69,.31]]:[street(),[8.15,4.8,-.28,.33]],
      ()=>detail===3?[works('waste'),[7.98,5.04,.41,.64]]:[clarifier(),[4.65,3.65,-.49,.38]],
      ()=>detail===1?[crystal('Si',true),[2.13,2.04,.61,.36]]:[laminate(cut?3:0),[4.25,3.28,-.48,.37]]
    ][step]();
    gl.load(mesh,span,true,step===0?light(settings,now()).sun:null);
    if(step===1&&cut)gl.focus(0,[0,.94,0,1]);
    if(poses.has(key()))gl.resume(poses.get(key()));
    else if(detail>=0&&details[step][detail][1])gl.focus(detail+1,details[step][detail][1]);
  }
  function save(){if(engine())poses.set(key(),engine().pose())}
  function inspect(i){
    save();detail=i;choices.set(step,i);load();describe();paint(true);
  }
  function fit(){
    poses.delete(key());poses.delete(step+'/-1');
    detail=-1;choices.delete(step);
    load();describe();paint(true);
  }
  function describe(){
    const [title,story]=stops[step];
    const special={
      '2/2':['Inside the sewer','The section is half full to expose the steel cage. This fixed depth illustrates geometry only. Actual depth requires a hydraulic model.'],
      '3/3':['Water recovery works','The first clarifier separates solids before aeration. The downstream basins, digesters and river give context. The mass balance ends at primary settling.'],
      '4/1':['Silicon lattice','Each silicon atom has four nearest neighbours. The diamond cubic arrangement is a model of the crystal inside a cell.']
    }[key()];
    const part=detail>=0?details[step][detail][0]:nav[step].textContent;
    write('open','Apply run to '+['solar station','district pressure','collection network','treatment works','silicon study'][step]+' →');
    q('study-title').textContent=special?.[0]||title;
    q('study-type').textContent='Water journey   /   0'+(step+1)+' of 05';
    q('view-label').textContent=site.name+' · '+part;
    q('model').setAttribute('aria-label',q('study-title').textContent+' · '+part+'. Arrow keys rotate. Plus and minus zoom.');
    write('story',special?.[1]||story);
    for(const [j,b] of [...q('trace-picks').children].entries()){
      b.setAttribute('aria-pressed',String(j===detail));
      b.textContent=j===detail?'Overview ↺':details[step][j][0];
    }
  }
  function choose(){
    const k=variable.value,[name,unit,min,max,stepSize]=variables[k];
    const range=k==='diameter'?{min:0,max:bores.length-1,step:1,value:bores.indexOf(settings[k])}:
      {min,max,step:stepSize,value:settings[k]};
    Object.assign(input,range);
    input.setAttribute('aria-label',name);
    const label=settings[k]+' '+unit;
    write('reading',label);input.setAttribute('aria-valuetext',label);
  }
  function visit(i,first=false){
    if(!first)save();
    step=i;detail=choices.get(i)??-1;
    nav.forEach((b,j)=>b.setAttribute('aria-pressed',i===j));
    variable.value=stops[i][2];choose();
    q('trace-picks').replaceChildren(...details[i].map(([label],j)=>{
      const b=document.createElement('button');
      b.textContent=label;
      b.onclick=()=>{if(detail===j)fit();else inspect(j);q('study').scrollTop=0};
      return b;
    }));
    describe();load();paint(true);
    q('study').scrollTop=0;
    if(!reduce.matches)q('model').animate([{opacity:.68,transform:'scale(.96)'},{opacity:1,transform:'scale(1)'}],{duration:420,easing:'ease-out'});
  }
  nav.forEach((b,i)=>b.onclick=()=>visit(i));
  q('trace-open').onclick=()=>{
    pause();save();
    apply(step,settings,frames,+time.value,site.name+' · '+clock(settings.start)+' solar');
  };
  q('trace-earth').onclick=()=>q('study').close();
  for(const [k,[name]] of Object.entries(variables))variable.add(new Option(name,k));
  variable.onchange=choose;
  input.oninput=()=>{
    pause();
    settings[variable.value]=variable.value==='diameter'?bores[+input.value]:+input.value;choose();
    const rebuild=step===0&&variable.value==='tilt';
    if(rebuild){save();load()}
    compute(!rebuild);
    if(rebuild)paint(true);
  };
  time.oninput=()=>{pause();paint()};
  q('trace-play').onclick=()=>{
    if(timer)return pause();
    if(+time.value===27)time.value=0;
    paint();write('play','Pause');
    timer=setInterval(()=>{
      if(document.hidden)return;
      time.value=+time.value+1;paint();
      if(+time.value===27)pause();
    },650);
  };
  q('trace-pin').onclick=()=>{
    pin=pin?null:{frames,label:site.name+' '+clock(settings.start)};
    write('pin',pin?'Clear pin':'Pin this run');paint();
  };
  q('trace-reset').onclick=()=>{
    pause();settings={...initial};choose();
    if(step===0){save();load()}
    compute(false);paint(step===0);
  };
  reduce.addEventListener('change',pause);
  return {pause,fit,enter(data){
    pause();
    if(!data){visit(step,true);return}
    site=data.site;

    const incoming={...data.settings,diameter:+q('service-bore').value,limit:+q('plant-limit').value,
      share:+q('return-share').value,buffer:+q('buffer-size').value,concentration:+q('batch-conc').value,capture:+q('batch-split').value};
    const next=JSON.stringify([site,incoming]);
    if(signature!==next){
      if(!signature)time.value=6;
      initial=incoming;settings={...initial};signature=next;
    }
    q('trace-method').open=false;
    compute(false);visit(step,true);
  },save};
}
