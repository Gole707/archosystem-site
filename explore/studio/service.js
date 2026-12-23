import {districtModel,sites} from './district-model.js';
import {distribution,zones} from './gravity.js';
import {supply} from './supply.js';

const q=id=>document.getElementById(id);
const fmt=n=>n.toFixed(1);
const volume=n=>fmt(n)+' m³';
const rate=n=>fmt(n)+' m³/h';

export function serviceStudy({engine,stop,element,link,material,open,transfer}){
  let source,frames,selected=-1,detail=false,timer;
  const clock=q('service-clock'),bore=q('service-bore');
  const list=q('service-list'),options=q('service-options');
  const pins=q('service-pins');
  const symbols=['Ca','Cu','Fe'];
  const stories=[
    'The clinic has the smallest elevation drop. A larger pipe reduces friction but cannot raise the water surface. Calcium is a constituent of the cement used in concrete walls.',
    'The hillside branch carries half the requested flow. At the same bore, higher speed increases friction. Copper can carry water in building plumbing.',
    'The harbour has the largest drop and longest branch. Iron forms the base of ductile iron mains. The crystal view shows elemental iron.'
  ];
  function read(){
    const i=Number(clock.value),s=frames[i];
    q('service-hour').value=i/4+' h of 6 h';
    clock.setAttribute('aria-valuetext',q('service-hour').value);
    q('service-stored').textContent=volume(s.stored);
    q('service-sent').textContent=volume(s.delivered);
    q('service-caption').textContent=detail?'Water depth '+fmt(s.stored/25)+' m  /  Surface elevation '+fmt(s.surface)+' m':
      'Inlet '+rate(s.inlet)+'  /  Service '+rate(s.rate);
    q('service-now').setAttribute('d','M'+i*15+' 3V106');
    engine()?.distribution(s.stored/200,s.outlets.map(o=>o.fraction));
    s.outlets.forEach((o,j)=>{
      const b=list.children[j];
      b.setAttribute('aria-pressed',j===selected&&!detail);
      b.dataset.state=o.rate===0?'dry':o.fraction<1?'limited':'full';
      b.lastChild.textContent=fmt(o.rate)+' / '+zones[j].demand+' m³/h';
    });
    const text=q('service-reading');
    if(detail){
      text.textContent='At this water level, the pressure at the tank floor is '+fmt(s.stored/25*9.81)+' kPa above atmospheric pressure. '+volume(s.accepted)+' accepted and '+volume(s.curtailed)+' curtailed so far.';
    }else if(selected>=0){
      const zone=zones[selected],o=s.outlets[selected];
      text.textContent=zone.length+' m pipe · '+zone.elevation+' m elevation. '+(o.residual===null?
        'Water is rationed. Continuous pressure is unknown.':
        fmt(o.drop)+' m drop − '+fmt(o.loss)+' m loss = '+fmt(o.residual)+' m residual head ('+fmt(o.residual*9.81)+' kPa).')+' '+volume(s.totals[selected])+' delivered here.';
    }else{
      text.textContent=volume(s.unmet)+' unmet so far. '+(s.outlets[0].residual===null?'The available water is rationed across branches.':'Select a branch to see its pressure and pipe losses.');
    }
  }
  function calculate(){
    frames=distribution(source.rates,+bore.value);
    const end=frames[24],reference=supply(6,6,source.rates);
    const curve=fn=>frames.map((s,i)=>(i?'L':'M')+i*15+' '+(105-fn(s)*100)).join('');
    q('service-level').setAttribute('d',curve(s=>s.stored/200));
    q('service-coverage').setAttribute('d',curve(s=>s.rate/40));
    q('service-total').textContent=volume(end.delivered)+' delivered of 240 m³, '+volume(end.stored)+' left. The volume-only model delivers '+volume(reference.delivered)+'.';
    for(const b of options.querySelectorAll('button')){
      b.setAttribute('aria-pressed',b.value===bore.value);
      const total=b.value===bore.value?end:distribution(source.rates,+b.value)[24];
      [...total.totals,total.delivered].forEach((v,i)=>b.children[i+1].textContent=fmt(v));
      b.setAttribute('aria-label',b.value+' mm · '+zones.map((z,i)=>z.name+' '+volume(total.totals[i])).join(', ')+', total '+volume(total.delivered));
    }
    read();
  }
  function fit(){
    const gl=engine();
    if(!gl)return;
    gl.reset();
    if(detail)gl.focus(0,[0,.94,0,1]);
    else select(-1);
  }
  function select(i){
    selected=i;
    const point=sites[i];
    pins.hidden=detail||!engine()||i>=0;
    if(!detail)engine()?.focus(i+1,point?[point[0]*.78,point[1]+.74,point[2],1.65]:[0,0,0,1]);
    const symbol=detail?'Fe':symbols[i]||'H2O';
    element(symbol==='H2O'?'O':symbol);
    q('forward').textContent=detail?'Explore tank steel · Fe →':i<0?'Explore a water molecule →':'Explore '+symbol+' in 3D →';
    q('forward').onclick=()=>material(symbol);
    q('study-title').textContent=detail?'The weight of water':i<0?'Can water reach the ridge?':zones[i].name;
    q('concept').textContent=detail?'A cutaway exposes the water column beneath the lifted roof. Every metre of depth adds the same pressure at the floor, regardless of tank width.':
      i<0?'One tank supplies three elevations. Cyan pipes meet demand, amber pipes fall short and grey pipes have stopped. Scrub the clock to follow the water.':stories[i];
    q('model').setAttribute('aria-label',detail?'Cutaway reservoir showing water depth and lifted roof':'Three pipes descend from a hilltop tank to a clinic, homes and waterfront');
    read();
  }
  function view(cut,i=-1){
    stop();
    const gl=engine();
    if(gl){
      gl.markers([]);
      gl.load(districtModel(cut),cut?[2.46,2.45,-.31,.21]:[7.86,4.73,-.28,.46],true);
      if(cut)gl.focus(0,[0,.94,0,1]);
      else gl.markers([[-5.08,2.55,-.2],[-1.98,1.64,-.8],[1.25,.48,.2],[4.42,-.35,1]].map((point,j)=>({point,element:pins.children[j]})));
    }
    detail=cut;
    q('service-all').setAttribute('aria-pressed',!cut);
    q('service-tank').setAttribute('aria-pressed',cut);
    select(i);
    q('study').scrollTop=0;
    if(!matchMedia('(prefers-reduced-motion: reduce)').matches)
      q('model').animate([{opacity:.25,transform:'scale(.93)'},{opacity:1,transform:'none'}],{duration:360,easing:'ease-out'});
  }
  function play(on){
    clearInterval(timer);
    q('service-reading').setAttribute('aria-live',on?'off':'polite');
    q('animate').textContent=on?'Pause time':'Play 6 h';
    engine()?.play(on);
    if(!on)return;
    if(+clock.value===24){clock.value=0;read()}
    timer=setInterval(()=>{
      if(document.hidden)return;
      clock.value=+clock.value+1;
      read();
      if(+clock.value===24)stop();
    },560);
  }
  for(const [i,zone] of zones.entries()){
    const b=document.createElement('button');
    b.append((i+1)+' · '+zone.name,document.createElement('span'));
    b.onclick=()=>{
      if(detail)view(false,i);
      else select(i);
      if(engine()&&matchMedia('(max-width:959px)').matches)q('model').scrollIntoView({block:'center'});
    };
    list.append(b);
  }
  for(const [i,name] of ['Tank',...zones.map(z=>z.name)].entries()){
    const pin=document.createElement('button');
    pin.textContent=i||'T';
    pin.title=name;
    pin.tabIndex=-1;
    pin.setAttribute('aria-label','Inspect '+name);
    pin.onclick=()=>i?select(i-1):view(true);
    pins.append(pin);
  }
  for(const option of bore.options){
    const b=document.createElement('button');
    b.value=option.value;
    for(const name of ['Bore in millimetres','Clinic','Homes','Port','Total']){
      const cell=document.createElement('span');
      cell.title=name;
      b.append(cell);
    }
    b.firstChild.textContent=option.value;
    b.onclick=()=>{bore.value=b.value;bore.oninput()};
    options.append(b);
  }
  q('service-compare').setAttribute('aria-controls',options.id);
  q('service-compare').onclick=()=>{
    options.hidden=!options.hidden;
    q('service-compare').setAttribute('aria-expanded',!options.hidden);
  };
  q('service-tank').onclick=()=>view(true);
  q('service-all').onclick=()=>view(false);
  q('service-power').onclick=()=>transfer(source,Number(clock.value)/4);
  q('service-solar').onclick=()=>open('solar');
  clock.oninput=()=>{stop();read()};
  bore.oninput=()=>{stop();q('sewer-batch').textContent='';calculate()};
  return {fit,play,register:()=>({frames,label:source.label,bore:bore.value,tick:+clock.value}),source(data,i){
    q('sewer-batch').textContent='';
    source=data;clock.value=i;
  },enter(reset){
    q('study-type').textContent='Water supply / Gravity';
    q('service-power').textContent=source.grid?'Return to Power at this time →':'Save this solar profile to Power →';
    q('service-source').textContent='Supply · '+source.label;
    q('animate').hidden=false;
    q('element-link').hidden=false;
    q('model-limit').textContent='Fictional terrain and demand. One-minute balance with assumed service pressure, fixed resistance factors and independent branches. No shared mains, leakage, quality, surge or fire demand. The tank is generic. This example cannot establish site or product performance.';
    q('study-links').replaceChildren(link('ArchoTank · development concept','../archotank/#applications'),link('EPA · Distribution network modelling','https://www.epa.gov/water-research/epanet'));
    if(reset){
      options.hidden=true;
      q('service-compare').setAttribute('aria-expanded','false');
      selected=-1;detail=false;
    }
    calculate();
    view(detail,selected);
  }};
}
