import {collect,wettedArea} from './returns.js';
import {street,conduit} from './sewer-model.js';
const q=id=>document.getElementById(id);
const num=id=>+q(id).value;
const vol=v=>v.toFixed(1)+' m³';
const time=i=>Math.floor(i/4)+' h '+i%4*15+' min';
const chapters=[
  [
    ['Collection','Where does used water go?','The clinic, homes and harbour send water back at different times. The amber interceptor gathers these flows below the street.','H2O',[-3,-.35,1,1.48]],
    ['Buffer','When arrivals exceed intake','Temporary storage absorbs the difference. Follow the water level as the inlet catches up. The exposed walls represent concrete, with calcium in the cement binder.','Ca',[3,-.92,1,1.78]],
    ['Inlet','What reaches the works?','The cyan line feeds the treatment inlet. Red marks volume above the storage limit. Grey paths are idle. Steel equipment contains iron.','Fe',[4.52,.1,.63,1.64]]
  ],
  [
    ['Concrete','A circle below ground','The thickened socket joins adjacent pipe sections. A concrete wall resists compressive loads. Calcium occurs in compounds in its cement paste.','Ca',[-1.7,0,0,1.28]],
    ['Steel','Inside the wall','Circumferential bars carry tension when external loads bend the wall. Longitudinal bars connect the cage. The cutaway removes concrete cover to reveal them.','Fe',[1.56,0,0,1.34]],
    ['Water','Half the depth, half the area?','At half depth a horizontal chord divides a circle equally. At a quarter depth the water occupies less than a quarter of the area.','H2O',[.5,-.54,0,1.18]]
  ]
];
export function collectionStudy({engine,stop,element,link,material,plant,district}){
  const clock=q('sewer-clock'),stages=q('sewer-stages');
  let data,rows,tick,part=false,index=0,fill=40,timer;
  function meter(id,name,value){
    const b=document.createElement('b');b.textContent=value;
    q(id).replaceChildren(name,b);
  }
  function read(){
    const row=rows[tick];
    if(part){
      const d=num('sewer-diam')/1000,depth=d*fill/100,area=wettedArea(d,depth);
      q('sewer-caption').textContent='Section through reinforced concrete';
      q('sewer-diam-out').value=num('sewer-diam')+' mm';
      q('sewer-tick').value=fill+'% deep';
      meter('sewer-left','Water depth',Math.round(depth*1000)+' mm');
      meter('sewer-right','Wetted area',area.toFixed(3)+' m²');
      q('sewer-reading').textContent=(area*400/(Math.PI*d*d)).toFixed(1)+'% of the full cross-section contains water.';
      q('sewer-area').textContent='Each metre holds '+Math.round(area*1000)+' litres at this depth. The area is a circular sector minus its signed triangle.';
    }else{
      q('sewer-caption').textContent='Arriving '+(row.incoming*4).toFixed(1)+' m³/h   /   Inlet '+(row.feed*4).toFixed(1)+' m³/h';
      q('sewer-tick').value=time(tick);
      meter('sewer-left','In the buffer',vol(row.stored));
      meter('sewer-right','Sent to works',vol(row.sent));
      q('sewer-now').setAttribute('d','M'+tick*13+' 3V85');
      q('sewer-reading').textContent=tick===0?'The network starts empty. The first harbour return can arrive by the end of the second interval.':[
        'Last interval · clinic '+vol(row.volumes[0])+' · homes '+vol(row.volumes[1])+' · harbour '+vol(row.volumes[2])+'. '+vol(row.transit)+' in transit.',
        vol(row.arrived)+' received so far. '+vol(row.stored)+' held and '+vol(row.excess)+' above capacity.',
        vol(row.feed)+' admitted in this interval. '+vol(row.spill)+' above capacity this interval.'
      ][index];
      engine()?.distribution(row.stored/(num('buffer-size')||1),[row.incoming,row.feed,row.spill]);
    }
    clock.setAttribute('aria-valuetext',q('sewer-tick').value);
  }
  function calculate(){
    const fraction=num('return-share')/100,limit=num('plant-limit'),capacity=num('buffer-size');
    rows=collect(data.frames,fraction,limit,capacity);
    const end=rows[27],peak=collect(data.frames,fraction,limit,Infinity)[27].peak;
    q('return-out').value=num('return-share')+'%';
    q('limit-out').value=limit+' m³/h';
    q('buffer-out').value=vol(capacity);
    for(const [id,key] of [['arrival-line','incoming'],['plant-line','feed']]){
      q(id).setAttribute('d','M0 84'+rows.slice(1).map(r=>'V'+(84-r[key]*8)+'h13').join(''));
    }
    q('sewer-ledger').textContent=vol(end.delivered)+' delivered. '+vol(end.outside)+' outside collection. Of '+vol(end.arrived)+' returned, '+vol(end.sent)+' enter the works, '+vol(end.stored)+' remain stored and '+vol(end.excess)+' exceed capacity.';
    const test=q('buffer-test');
    const size=5*Math.ceil(Math.max(0,peak-1e-9)/5);
    const highest=rows.findIndex(row=>row.stored===end.peak);
    q('sewer-peak').disabled=!highest;
    q('sewer-peak').textContent=highest?'Peak storage · '+time(highest):'No accumulation';
    q('sewer-peak').onclick=()=>{
      stop();clock.value=tick=highest;choose(1,true);
      q('study').scrollTop=0;
    };
    test.textContent=size>80?'Peak storage need · '+vol(peak):size===capacity?'Smallest tested buffer selected · '+size+' m³':'Try '+size+' m³ to hold all excess';
    test.disabled=size>80||size===capacity;
    test.onclick=()=>{q('buffer-size').value=size;q('buffer-size').oninput()};
    read();
  }
  function choose(i,focus){
    index=i;
    const [,title,text,symbol,pose]=chapters[+part][i];
    q('study-title').textContent=title;
    q('concept').textContent=text;
    [...stages.children].forEach((b,j)=>b.setAttribute('aria-pressed',j===i));
    element(symbol==='H2O'?'O':symbol);
    q('forward').textContent='Explore '+(symbol==='H2O'?'H₂O':symbol)+' in 3D →';
    q('forward').onclick=()=>material(symbol);
    if(focus)engine()?.focus(i+1,pose);
    read();
  }
  function draw(keep=false){
    const gl=engine();
    if(!gl)return;
    const pose=keep&&gl.pose();
    gl.load(part?conduit(fill/100):street(),part?[4.65,2.95,-.69,.31]:[8.15,4.8,-.28,.33],true);
    if(pose)gl.resume(pose);
  }
  function view(section,restore=false){
    stop();
    part=section;
    q('street-view').setAttribute('aria-pressed',!part);
    q('conduit-view').setAttribute('aria-pressed',part);
    q('sewer-peak').hidden=q('sewer-controls').hidden=part;
    q('sewer-geometry').hidden=!part;
    q('sewer-axis').textContent=part?'Water depth':'Collection clock';
    q('model').setAttribute('aria-label',part?'Sectioned reinforced concrete sewer with steel cage and changing circular water segment':'Street above a buried collector, open storage buffer and intake building');
    clock.max=part?100:27;clock.step=part?5:1;clock.value=part?fill:tick;
    q('animate').hidden=part;
    stages.replaceChildren();
    chapters[+part].forEach(([name],i)=>{
      const b=document.createElement('button');b.textContent=name;
      b.onclick=()=>{
        choose(i,true);
        if(engine()&&matchMedia('(max-width:959px)').matches)q('model').scrollIntoView({block:'center'});
      };
      stages.append(b);
    });
    draw();
    choose(restore?index:0,false);
    q('study').scrollTop=0;
    if(!restore&&!matchMedia('(prefers-reduced-motion: reduce)').matches)
      q('model').animate([{opacity:.12,transform:'scale(.92)'},{opacity:1,transform:'none'}],{duration:380,easing:'ease-out'});
  }
  function play(on){
    clearInterval(timer);
    q('sewer-reading').setAttribute('aria-live',on?'off':'polite');
    q('animate').textContent=on?'Pause':'Play return';
    engine()?.play(on);
    if(!on)return;
    if(tick===27){clock.value=tick=0;read()}
    timer=setInterval(()=>{
      if(document.hidden)return;
      clock.value=++tick;read();
      if(tick===27)stop();
    },490);
  }
  clock.oninput=()=>{
    stop();
    if(part){fill=+clock.value;draw(true)}
    else tick=+clock.value;
    read();
  };
  for(const id of ['return-share','plant-limit','buffer-size'])q(id).oninput=()=>{stop();q('sewer-batch').textContent='';calculate()};
  q('sewer-diam').oninput=read;
  q('street-view').onclick=()=>view(false);
  q('conduit-view').onclick=()=>view(true);
  q('sewer-back').onclick=()=>district(tick);
  q('sewer-plant').onclick=()=>{
    const end=rows[27];
    q('sewer-batch').dataset.volume=end.sent;
    q('sewer-batch').textContent='District batch · '+vol(end.sent)+' admitted over 6 h 45 min. '+vol(end.stored)+' still in storage. The daily plant examples below are independent.';
    plant();
  };
  return {play,fit(){engine()?.reset();engine()?.focus(0,[0,0,0,1])},
    source(register){q('sewer-batch').textContent='';data=register;tick=data.tick;part=false;index=0},
    enter(reset){
      q('study-type').textContent='Wastewater / Collection';
      q('element-link').hidden=false;
      q('sewer-source').textContent='District · '+data.bore+' mm supply branches · '+data.label;
      q('model-limit').textContent='Illustrative isolated batch with fixed delays, empty initial network and no rain, infiltration or treatment performance assumptions. Dimensions and pulse speeds are schematic.';
      q('study-links').replaceChildren(link('AlexRenew · storage case','../portfolio/alexrenew/'),link('US EPA · Municipal wastewater','https://www.epa.gov/npdes/municipal-wastewater'));
      calculate();view(part,!reset);
    }};
}
