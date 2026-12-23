import {runoff} from './runoff.js';
import {landscape,pavement,landmarks,sections} from './catchment.js';

const places=[
  ['Roof','Rain leaves a sealed roof through drains. The roof takes up a fixed 20% of this hectare.','Fe'],
  ['Street','Change the sealed share to turn paved plots into planted ground. Each plot represents 10% of the hectare.','Ca'],
  ['Basin','A basin delays release. If runoff arrives faster than pumping can remove it, the water level rises.','Cu'],
  ['River','The river receives pumped releases and any spill. Keeping runoff on site reduces both the volume to manage and the risk of overflow.','Si']
];
const layers=[
  ['Pavers','Concrete blocks carry traffic. Water passes through open, aggregate-filled joints. Calcium compounds in cement help bind the blocks.','Ca'],
  ['Bedding','Small, clean aggregate supports each block. Fines can clog the voids. Quartz is one possible mineral here, with silicon bonded to oxygen.','Si'],
  ['Base','Open-graded stone leaves connected spaces for water. A deeper base can provide more temporary storage, depending on void fraction.','Si'],
  ['Subgrade','Water can soak into suitable soil. Low permeability, contamination or high groundwater can require drainage or a liner.','Si']
];

const q=id=>document.getElementById(id);
const value=id=>Number(q(id).value);
const fmt=n=>Number(n.toFixed(1)).toLocaleString('en-US')+' m³';
const config=()=>({sealed:value('sealed'),depth:value('depth'),outage:q('tie-grid').checked?value('duration'):0});
const plot=q('storm-plot');
function shape(type,attributes) {
  const element=document.createElementNS('http://www.w3.org/2000/svg',type);
  for(const [key,v] of Object.entries(attributes))element.setAttribute(key,v);
  return element;
}
function graph(cur,pin,time) {
  const y=v=>78-v*.5;
  const trace=(c,color,dash)=>shape('polyline',{fill:'none',stroke:color,'stroke-width':2,'stroke-dasharray':dash,
    points:Array.from({length:37},(_,i)=>[i*300/36,y(runoff(c,i*5).basin)].join(',')).join(' ')});
  plot.replaceChildren(
    shape('rect',{width:cur.depth?100:0,height:78,fill:'#193d55'}),
    ...[0,75,150].map(n=>shape('path',{d:'M0 '+y(n)+'h300',stroke:'#496478'})),
    ...(pin?[trace(pin,'#ffc078','4 4')]:[]),trace(cur,'#75e6d4','none'),
    shape('path',{d:'M'+time*5/3+' 0v78',stroke:'#b7cbd8'}),
    shape('circle',{cx:time*5/3,cy:y(runoff(cur,time).basin),r:3.6,fill:'#fff'}));
}

export function rainStudy({getEngine,openMaterial,openPower,setElement,stop,inspectRealm}) {
  let cut=false,chosen=0,pin=null,mesh,meshKey,firstPlay=true,interval;
  const pins=[],buttons=[];
  function facts(i,overview=false) {
    chosen=i;
    const [name,explain,symbol]=(cut?layers:places)[i];
    q('feature-text').textContent=explain;
    q('study-type').textContent=(cut?'Pavement':'Stormwater')+' · '+name;
    q('model').setAttribute('aria-label',(cut?'Exploded permeable pavement':'Stormwater district')+', '+name);
    q('crystal-link').textContent=symbol+' in 3D';
    q('crystal-link').onclick=()=>openMaterial(symbol);
    setElement(symbol);
    for(const b of [...pins,...buttons])b.setAttribute('aria-pressed',b.dataset.station==i);
    const engine=getEngine();
    if(engine) {
      const [x,y,z]=(cut?sections:landmarks)[i];
      engine.reset();
      engine.focus(i+1,overview?[0,.06,0,1]:cut?[0,y*.68,0,1.37]:[x*.77,y*.21,z*.65,1.48]);
    }
  }
  function build(reset=false) {
    const engine=getEngine();
    if(!engine)return;
    const key=cut?'cut':value('sealed');
    const previous=reset?null:engine.pose();
    if(meshKey!==key) {
      meshKey=key;
      mesh=cut?pavement():landscape(key);
    }
    engine.load(mesh,cut?[2.22,2.31,.56,.34]:[7.45,4.8,.40,.58]);
    engine.markers((cut?sections:landmarks).map((point,i)=>({point,element:pins[i]})));
    if(previous)engine.resume(previous);
  }
  function update() {
    const current=config(), time=value('minute'), now=runoff(current,time), end=runoff(current,180);
    const engine=getEngine();
    if(engine) {
      engine.level(now.basin/now.capacity);
      engine.weather(now.raining?current.depth/80:0,now.online && (now.basin>0 || now.raining),now.spill>0);
      engine.feed(now.raining?1:0);
    }
    q('minute-value').value=time+' min';
    q('depth-value').value=current.depth+' mm';
    q('sealed-value').value=current.sealed+'%';
    q('rain-duration').textContent='('+value('duration')+' h)';
    q('phase').textContent=(now.raining?'Raining':current.depth?'Rain ended':'Dry')+
      ' · '+(now.online?'Power available':'Pump offline')+' · '+fmt(now.basin)+' stored';
    q('basin').textContent=fmt(now.basin);
    q('pumped').textContent=fmt(now.pumped);
    q('spilled').textContent=fmt(now.spill);
    q('rain-total').textContent='After 3 h · '+fmt(end.rain)+' of rain, '+fmt(end.held)+' held locally and '+fmt(end.spill)+' overflow.';
    q('ledger').textContent='At '+time+' min, '+fmt(now.rain)+' of rain = '+fmt(now.held)+' held on site + '+fmt(now.basin)+' stored + '+fmt(now.pumped)+' pumped + '+fmt(now.spill)+' spilled. Values rounded.';
    q('comparison').hidden=!pin;
    if(pin){
      q('restore-rain').textContent=pin.linked?'Restore including Power duration':'Restore pinned';
      const base=runoff(pin,180),delta=end.spill-base.spill;
      q('comparison-text').textContent='Pinned (dashed) · '+pin.depth+' mm, '+pin.sealed+'% sealed, '+pin.outage+' h offline. Overflow at 3 h changes from '+fmt(base.spill)+' to '+fmt(end.spill)+
        (Math.abs(delta)<.001?' (unchanged).':' ('+fmt(Math.abs(delta))+(delta<0?' less).':' more).'));
    }
    graph(current,pin,time);
  }
  function play(active) {
    clearInterval(interval);
    q('animate').textContent=active?'Pause storm':'Play storm';
    getEngine()?.play(active);
    if(!active)return;
    if(firstPlay||value('minute')===180)q('minute').value=0;
    firstPlay=false;
    update();
    interval=setInterval(()=>{
      if(document.hidden)return;
      q('minute').value=value('minute')+5;
      update();
      if(value('minute')===180)stop();
    },420);
  }
  function enter(section=cut,reset=false) {
    if(reset){stop();chosen=0}
    cut=section;
    for(const id of ['rain-tools','rain-panel','crystal-link','realm-link','map-link','case'])q(id).hidden=false;
    q('rain-pins').hidden=!getEngine();
    q('controls-rain').hidden=q('rain-time').hidden=q('animate').hidden=cut;
    q('catchment-view').setAttribute('aria-pressed',!cut);
    q('section-view').setAttribute('aria-pressed',cut);
    q('study-title').textContent=cut?'Where does the rain go?':'Can the basin hold the storm?';
    q('concept').textContent=cut?'Inspect a permeable pavement layer by layer. The gaps show how the assembly fits together.':'One hectare. One hour of rain. Change the ground cover and follow the runoff to the river.';
    q('model-limit').textContent=cut?'Exploded schematic with enlarged joints. The assumed 25 mm retention is a teaching input, not a rating for this assembly.':'Illustrative storm, independent of the selected geography. No site or design prediction.';
    q('forward').textContent=cut?'Return to storm':'Open the pavement →';
    q('forward').onclick=()=>enter(!cut,true);
    q('realm-link').textContent='Stormwater realm';
    q('realm-link').onclick=inspectRealm;
    const reading=document.createElement('a');
    reading.href='../magazine/issue-01/the-water-story-starts-outside-the-fence/';
    reading.textContent='Read the water investigation →';
    q('case').replaceChildren(reading);
    q('study-links').textContent='This model excludes travel time, evaporation, groundwater, and pressure effects. Storage and pumping values are illustrative. Land cover is represented by ten equal shares. The roof share stays fixed.';
    (cut?layers:places).forEach(([name],i)=>{
      buttons[i].textContent=name;
      pins[i].setAttribute('aria-label',name);
    });
    build(true);
    facts(chosen,true);
    if(!cut)update();
    else {getEngine()?.weather(0,false,false);getEngine()?.feed(1)}
    q('study').scrollTop=0;
  }
  function leave() {
    clearInterval(interval);
    for(const id of ['rain-tools','rain-panel','rain-pins','rain-time'])q(id).hidden=true;
  }
  for(let i=0;i<4;i++) for(const isPin of [false,true]) {
    const b=document.createElement('button');
    b.dataset.station=i;
    b.onclick=()=>facts(i);
    if(isPin){b.textContent=i+1;b.tabIndex=-1}
    (isPin?pins:buttons).push(b);
    q(isPin?'rain-pins':'rain-stops').append(b);
  }
  q('catchment-view').onclick=()=>enter(false,true);
  q('section-view').onclick=()=>enter(true,true);
  q('minute').oninput=()=>{firstPlay=false;stop();update()};
  q('sealed').oninput=()=>{build();update()};
  q('depth').oninput=q('tie-grid').onchange=update;
  q('save-rain').onclick=()=>{pin={...config(),linked:q('tie-grid').checked};update()};
  q('clear-rain').onclick=()=>{pin=null;update()};
  q('restore-rain').onclick=()=>{
    if(!pin)return;
    stop();
    q('sealed').value=pin.sealed;
    q('depth').value=pin.depth;
    q('tie-grid').checked=pin.linked;
    if(pin.linked){
      q('duration').value=pin.outage;
      q('duration').dispatchEvent(new Event('input'));
    }
    build();update();
  };
  q('rain-grid').onclick=()=>{q('tie-grid').checked=true;openPower()};
  return {enter,leave,play,selection:()=>chosen+1};
}
