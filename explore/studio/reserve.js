import {dispatch,profile} from './sunlight.js';
import {clock} from './daylight.js';
import {supply} from './supply.js';
import {cabinet,cell} from './reserve-model.js';

const q=id=>document.getElementById(id);
const materials={
  Li:['Lithium · mobile ion','Lithium moves between host structures as Li⁺. The ion carries positive charge through the electrolyte. Metallic lithium is not the intended storage form here.'],
  C:['Carbon · graphite host','Lithium occupies spaces between sheets of carbon atoms in the charged negative electrode. The graphite framework remains in place as lithium leaves.'],
  Cu:['Copper · negative collector','The copper foil carries electrons between graphite and the external circuit. Its conductivity helps keep electrical losses low.'],
  Fe:['Iron · redox center','The positive electrode contains lithium iron phosphate. During discharge, iron is reduced from Fe³⁺ toward Fe²⁺ as lithium enters. This crystal differs from metallic iron.'],
  P:['Phosphorus · phosphate framework','Phosphorus and oxygen form phosphate tetrahedra in the positive electrode. The host can accept lithium ions as iron changes oxidation state.'],
  Al:['Aluminium · positive collector','A thin conducting foil gathers current from the positive electrode. An insulating separator prevents direct electronic contact between the electrodes.']
};

export function reserveStudy({engine,settings,stamp,send,element,material,stop,solar,link}){
  let view='rack',reverse=false,selected='Li',timer,sequence,states;
  const inside=()=>view==='cell';
  function choose(symbol){
    selected=symbol;
    const [id,x]={Li:[1,0],C:[2,-1.7],Cu:[3,-2.84],Fe:[4,1.7],P:[4,1.7],Al:[6,2.84]}[symbol];
    engine()?.focus(id,[x*.7,0,0,x?1.12:1]);
    for(const b of q('cell-parts').children)b.setAttribute('aria-pressed',b.textContent===symbol);
    [q('material-role').textContent,q('material-note').textContent]=materials[symbol];
    element(symbol);
    q('forward').textContent=symbol==='Fe'?'Metallic iron in 3D →':'Copper crystal in 3D →';
    q('forward').onclick=()=>material(symbol==='Fe'?'Fe':'Cu');
  }
  for(const symbol of Object.keys(materials)){
    const b=document.createElement('button');
    b.textContent=symbol;b.onclick=()=>choose(symbol);
    q('cell-parts').append(b);
  }
  function read(){
    const i=Number(q('pack-hour').value),state=states[i],step=sequence[i-1];
    q('pack-time').value=clock(settings().start+i/4)+' · '+(i/4)+' h elapsed';
    q('energy-left').textContent=state.energy.toFixed(2)+' kWh';
    q('water-left').textContent=state.water.toFixed(1)+' m³';
    q('pack-cursor').setAttribute('d','M'+i*15+' 4v100');
    for(const [id,key] of [['pack-dot','chargeY'],['water-dot','tankY']]){
      q(id).setAttribute('cx',i*15);q(id).setAttribute('cy',state[key]);
    }
    q('dispatch-reading').textContent=i===0?'Outage begins with 100 m³ in the tank.':
      (step.discharge>0?'Supplying '+(4*step.discharge).toFixed(2)+' kW':step.charge>0?'Charging at '+(4*step.charge).toFixed(2)+' kW':'Battery idle')+
      ' · '+step.rate.toFixed(1)+' m³/h pumped · '+state.unmet.toFixed(1)+' m³ unmet so far';
    q('pack-hour').setAttribute('aria-valuetext',q('pack-time').value);
    engine()?.level((104-state.chargeY)/100);
  }
  function calculate(){
    const config=settings(),{capacity,initial,start}=config;
    sequence=dispatch(config);
    const rates=sequence.map(row=>row.rate);
    const direct=supply(6,6,profile({...config,capacity:0}));
    const result=supply(6,6,rates);
    let first;
    for(const [index,b] of [...q('capacity-compare').children].entries()){
      const size=5*index;
      const outcome=supply(6,6,profile({...config,capacity:size}));
      if(first===undefined && outcome.unmet<1e-7)first=size;
      b.setAttribute('aria-pressed',size===capacity);
      b.lastChild.textContent=outcome.delivered.toFixed(1)+' m³';
    }
    q('minimum-pack').textContent=first===undefined?'None of these options covers all 240 m³ at this initial charge.':
      first===0?'Solar and the starting tank meet all demand.':first+' kWh is the smallest tested reserve that covers all demand in this scenario.';
    q('pack-label').value=capacity+' kWh';
    q('start-label').value=capacity?initial+'% · '+(initial*capacity/100).toFixed(1)+' kWh':'No modules';
    q('pack-start').disabled=!capacity;
    q('drawer-view').disabled=!capacity;
    q('fill-rack').hidden=capacity>0;
    q('pack-caption').textContent=capacity?capacity/5+' × 5 kWh   /   '+(view==='drawer'?'Module extended':'LFP storage'):'Empty rack   /   Solar only';
    q('direct-water').textContent=direct.delivered.toFixed(1)+' m³';
    q('reserve-water').textContent=result.delivered.toFixed(1)+' m³';
    const delta=result.delivered-direct.delivered;
    q('reserve-delta').textContent=Math.abs(delta)<.05?'Same delivery over six hours. Compare water and energy left.':
      Math.abs(delta).toFixed(1)+' m³ '+(delta>0?'more':'less')+' delivered over six hours with this reserve.';
    states=Array.from({length:25},(_,i)=>{
      const energy=i?sequence[i-1].energy:sequence[0].before;
      const {stored,unmet}=supply(i/4,6,rates);
      return {energy,water:stored,unmet,tankY:104-stored/2,chargeY:104-(capacity?100*energy/capacity:0)};
    });
    const path=key=>'M'+states.map((s,i)=>[15*i,s[key]].join(',')).join('L');
    q('pack-line').setAttribute('d',path('chargeY'));
    q('pack-fill').setAttribute('d',path('chargeY')+'L360 104H0Z');
    q('tank-line').setAttribute('d',path('tankY'));
    for(const [i,id] of ['first','mid','last'].entries())q('pack-'+id).textContent=clock(start+i*3);
    const sum=key=>sequence.reduce((total,r)=>total+r[key],0).toFixed(2);
    q('reserve-balance').textContent='In kWh, '+states[0].energy.toFixed(2)+' initially stored + '+sum('pv')+' solar = '+
      sum('pump')+' to pump + '+states[24].energy.toFixed(2)+' remaining + '+sum('loss')+' conversion loss + '+sum('unused')+' unused, subject to rounding.';
    read();
  }
  function draw(preserve=false){
    const gl=engine();
    if(!gl)return;
    const pose=preserve?gl.pose():null;
    const open=view==='drawer';
    if(inside())gl.load(cell(reverse),[4.25,3.28,-.48,.27],true);
    else gl.load(cabinet(settings().capacity,open),open?[4.65,4.18,-.56,.46]:[3.95,3.47,-.43,.29],true);
    if(pose)gl.resume(pose);
  }
  function direction(){
    q('release').setAttribute('aria-pressed',!reverse);
    q('store-charge').setAttribute('aria-pressed',reverse);
    q('pack-caption').textContent=reverse?'Charge   /   Lithium moves left':'Discharge   /   Lithium moves right';
    q('cell-explain').textContent=reverse?
      'A charger drives electrons to the graphite side through the external circuit. Lithium ions leave the phosphate host and move back into graphite.':
      'Lithium ions leave graphite on the left and cross the electrolyte-filled separator. Electrons travel around it through the load above. Both arrive at the positive electrode.';
    q('half-reaction').textContent=reverse?'LiFePO₄ → FePO₄ + Li⁺ + e⁻\nC₆ + Li⁺ + e⁻ → LiC₆':'LiC₆ → C₆ + Li⁺ + e⁻\nFePO₄ + Li⁺ + e⁻ → LiFePO₄';
  }
  function switchTo(next,enter=false){
    if(!enter)stop();
    view=next==='drawer'&&!settings().capacity?'rack':next;
    for(const name of ['rack','drawer','cell'])q(name+'-view').setAttribute('aria-pressed',name===view);
    q('rack-notes').hidden=q('pack-clock').hidden=inside();
    q('fill-rack').hidden=true;
    q('cell-notes').hidden=q('cell-mode').hidden=!inside();
    q('study-title').textContent=inside()?'Two paths for charge':'How long can the pumps run?';
    q('concept').textContent=inside()?'A lithium iron phosphate cell stores energy by moving lithium between two host materials. Select a direction and play the transport paths.':
      stamp()+'. Compare delivery from the same solar array with and without stored energy.';
    q('model').setAttribute('aria-label',inside()?'Graphite and copper on the left, porous separator in the middle, phosphate and aluminium on the right':'Cutaway of a four-slot battery rack with power electronics and charge gauge');
    draw();
    if(inside()){direction();choose(selected)}
    else{
      element('Li');
      q('forward').textContent='Inside a lithium iron phosphate cell →';
      q('forward').onclick=()=>switchTo('cell');
      calculate();
    }
    play(false);
    if(!enter){
      q('study').scrollTop=0;
      if(!matchMedia('(prefers-reduced-motion: reduce)').matches)
        q('model').animate([{opacity:.2,transform:'scale(.94)'},{opacity:1,transform:'none'}],{duration:340});
    }
  }
  function play(on){
    clearInterval(timer);
    q('animate').textContent=inside()?(on?'Pause paths':'Play paths'):(on?'Pause outage':'Play outage');
    engine()?.play(on&&inside());
    if(!on||inside())return;
    const hour=q('pack-hour');
    if(+hour.value===24){hour.value=0;read()}
    timer=setInterval(()=>{
      if(document.hidden)return;
      hour.value=+hour.value+1;read();
      if(+hour.value===24)stop();
    },400);
  }
  for(const name of ['rack','drawer','cell'])q(name+'-view').onclick=()=>switchTo(name);
  for(const id of ['release','store-charge'])q(id).onclick=()=>{
    stop();reverse=id==='store-charge';direction();draw(true);choose(selected);
  };
  q('pack-hour').oninput=()=>{stop();read()};
  q('pack-start').oninput=()=>{stop();calculate()};
  q('pack-size').oninput=()=>{
    stop();q('day-pack').value=q('pack-size').value;
    if(!settings().capacity&&view==='drawer')switchTo('rack');
    else{draw(true);calculate()}
  };
  for(const size of [0,5,10,15,20]){
    const b=document.createElement('button');
    b.append(size+' kWh',document.createElement('span'));
    b.onclick=()=>{q('pack-size').value=size;q('pack-size').oninput()};
    q('capacity-compare').append(b);
  }
  q('fill-rack').onclick=()=>{q('pack-size').value=10;q('pack-size').oninput();q('rack-view').focus()};
  q('reserve-solar').onclick=solar;
  q('use-reserve').onclick=send;
  return {play,enter(reset){
    q('study-type').textContent='Electricity / Storage';
    q('animate').hidden=false;
    q('model-limit').textContent='Illustrative energy balance and material paths. The half-reactions show ideal end members. Geometry, particle spacing and pulse speeds are symbolic. Thermal limits, ageing, detailed controls and safety design are outside this model.';
    q('study-links').replaceChildren(link('OpenStax Chemistry 2e · Batteries and fuel cells','https://openstax.org/books/chemistry-2e/pages/17-5-batteries-and-fuel-cells'));
    switchTo(reset?'rack':view,true);
  }};
}
