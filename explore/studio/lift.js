import {activeRoute,applyRoute,duty} from './hydraulics.js';
import {profile} from './sunlight.js';
import {supply} from './supply.js';
import {pump,valley} from './lift-model.js';

const q=id=>document.getElementById(id);
const value=id=>+q(id).value;
const draft=()=>({rise:value('rise'),length:value('pipe-run'),diameter:value('bore')});
const parts={
  coil:[1,-2.6,'Cu','Copper windings carry alternating current. Their rotating magnetic field produces torque on the rotor. The shaft transmits that torque to the impeller.'],
  wheel:[2,0,'Fe','Curved vanes transfer shaft work to water. The casing collects the outward flow and converts some speed into pressure. The gold blades represent an iron alloy. Explore pure iron as a reference.'],
  eye:[3,2.4,'H2O','Water enters along the shaft axis and turns outward between the vanes. If inlet pressure falls too low, vapour bubbles can form and collapse, damaging the impeller.']
};

export function liftStudy({engine,settings,stamp,send,element,material,link,stop,solar,openService}){
  let inside=false,part='wheel',pending;
  function inspect(key,focus=true){
    part=key;
    const [group,z,symbol,text]=parts[key];
    for(const id of Object.keys(parts))q(id).setAttribute('aria-pressed',key===id);
    if(focus){
      engine()?.focus(group,[0,0,z*.65,1.17]);
      if(engine()&&matchMedia("(max-width:959px)").matches)q("model").scrollIntoView({block:"center"});
    }
    q('pump-story').textContent=text;
    element(symbol==='H2O'?'O':symbol);
    q('pump-matter').textContent='Explore '+(symbol==='H2O'?'H₂O':symbol)+' in 3D →';
    q('pump-matter').onclick=()=>material(symbol);
    q('forward').textContent=q('pump-matter').textContent;
    q('forward').onclick=q('pump-matter').onclick;
  }
  function draw(keep=false){
    const gl=engine();
    if(!gl)return;
    const pose=keep&&gl.pose();
    gl.load(inside?pump():valley(draft()),inside?[4.65,2.92,.84,.24]:[7.92,4.8,-.24,.46],true,null,inside);
    if(pose)gl.resume(pose);
  }
  function curve(){
    const route=draft(),rate=value('duty-rate'),point=duty(rate,route);
    const peak=duty(60,route).head;
    const y=h=>95-90*h/peak,base=y(route.rise),x=4+rate*5.5;
    const line='M4 '+base+'Q169 '+base+' 334 5';
    q('head-static').setAttribute('d','M4 95V'+base+'H334V95Z');
    q('head-loss').setAttribute('d',line+'V'+base+'Z');
    q('head-line').setAttribute('d',line);
    q('head-marker').setAttribute('d','M'+x+' 5V95');
    q('head-dot').setAttribute('cx',x);
    q('head-dot').setAttribute('cy',y(point.head));
    q('head-peak').textContent=peak.toFixed(1)+' m';
    q('rate-out').value=rate+' m³/h';
    q('lift-duty').textContent=point.speed.toFixed(2)+' m/s · '+point.kw.toFixed(2)+' kW required. '+
      route.rise+' m rise + '+point.friction.toFixed(2)+' m friction + '+point.local.toFixed(2)+' m fittings = '+point.head.toFixed(2)+' m head.';
  }
  function compare(){
    const route=draft(),config=settings();
    const volume=path=>supply(6,6,profile({...config,route:path})).delivered;
    const baseline=volume(null),delivered=volume(route);
    const applied=activeRoute&&Object.keys(route).every(k=>activeRoute[k]===route[k]);
    q('lift-base').textContent=baseline.toFixed(1)+' m³';
    q('lift-water').textContent=delivered.toFixed(1)+' m³';
    q('lift-result').textContent=(applied?'Applied':'Preview')+' · '+(240-delivered).toFixed(1)+' m³ unmet in six hours · '+(config.capacity?config.capacity+' kWh battery at '+config.initial+'%':'Solar only');
    q('use-lift').textContent=applied?'Route applied ✓':'Apply route to solar comparisons';
    q('use-lift').disabled=!!applied;
    q('lift-reset').disabled=!activeRoute;
    q('rise-out').value=route.rise+' m';
    q('run-out').value=route.length+' m';
    q('concept').textContent=stamp(false)+'. Compare delivery against 240 m³ of demand.';
    q('lift-caption').textContent=inside?'Motor   /   Impeller   /   Suction inlet':route.rise+' m rise   /   '+route.length+' m pipe   /   '+route.diameter+' mm bore';
    curve();
  }
  function play(on){
    engine()?.play(on);
    q('animate').textContent=(on?'Pause ':'Play ')+(inside?'rotor':'flow');
  }
  function view(cut,enter=false){
    cancelAnimationFrame(pending);
    stop();inside=cut;
    q('valley-view').setAttribute('aria-pressed',!cut);
    q('impeller-view').setAttribute('aria-pressed',cut);
    q('pump-parts').hidden=!cut;
    q('study-title').textContent=cut?'From current to pressure':'How far can water climb?';
    q('model').setAttribute('aria-label',cut?'Exploded pump with copper stator coils, curved impeller vanes and axial inlet':'A river intake feeds a pump beside the bank. A rising pipe leads to a covered tank on the ridge.');
    draw();compare();play(false);
    if(cut)inspect(part,false);
    else{
      element('O');
      q('forward').textContent='Follow a water molecule →';
      q('forward').onclick=()=>material('H2O');
    }
    q('study').scrollTop=0;
    if(!enter&&!matchMedia('(prefers-reduced-motion: reduce)').matches)
      q('model').animate([{opacity:.15,transform:'scale(.9)'},{opacity:1,transform:'none'}],{duration:380,easing:'ease-out'});
  }
  for(const id of Object.keys(parts))q(id).onclick=()=>inspect(id);
  for(const id of ['rise','pipe-run','bore'])q(id).oninput=()=>{
    compare();
    if(inside||id==='pipe-run')return;
    cancelAnimationFrame(pending);
    pending=requestAnimationFrame(()=>{if(q('study').dataset.view==='lift')draw(true)});
  };
  q('duty-rate').oninput=curve;
  q('use-lift').onclick=()=>{applyRoute(draft());compare()};
  q('lift-service').onclick=()=>{applyRoute(draft());openService()};
  q('lift-grid').onclick=()=>{applyRoute(draft());send()};
  q('lift-reset').onclick=()=>{applyRoute(null);compare()};
  q('lift-sun').onclick=solar;
  q('valley-view').onclick=()=>view(false);
  q('impeller-view').onclick=()=>view(true);
  return {play,enter(reset){
    q('study-type').textContent='Water supply / Pumping';
    q('animate').hidden=!engine();
    q('element-link').hidden=false;
    q('model-limit').textContent='Hypothetical route with exaggerated relief and fixed water levels. Ideal variable-speed drive with constant overall efficiency and assumed Darcy and fitting coefficients. No pump selection curve, surge, suction limits or treatment energy. Motion is schematic. Grid supply remains fixed.';
    q('study-links').replaceChildren(link('EPA · EPANET hydraulic modelling','https://www.epa.gov/water-research/epanet'));
    view(!reset&&inside,true);
  }};
}
