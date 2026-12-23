import {desk} from './desk.js';
import {observatory} from './observatory.js';
import {clock} from './daylight.js';
import './earth.js';
import {navigation} from './journey.js';
import {equipment,experiment} from './supply.js';
import {lessons} from './lessons.js';
const q = id => document.getElementById(id);
const study=q('study'), canvas=q('model');
let journey,departure;
const resumeDay=observatory((site,settings,hour,button)=>{
  if(button===q('trace-launch')||button===q('world-launch')){
    departure={site,world:button===q('world-launch'),settings:{...settings,latitude:site.latitude,start:hour}};
    launch(button,'trace');
    return;
  }
  q('season').value=settings.declination;
  q('sun-lat').value=site.latitude;
  q('pv-start').value=clock(hour);
  q('sun-hour').value=hour;
  q('solar-default').hidden=true;
  launch(button,'observatory');
});
let fromJourney=false;
q('day-back').onclick=()=>{
  if(!fromJourney)return study.close();
  show('trace');
  q('trace-earth').focus({preventScroll:true});
};
function applyJourney(stage,s,series,tick,label){
  // Explicit copy. A detailed study may explore a different case without
  // invalidating the pinned cohort or changing the saved camera.
  const inputs={
    'sun-lat':s.latitude,'sun-tilt':s.tilt,collector:s.area,season:s.declination,
    'pv-start':clock(s.start),'sun-hour':(s.start+tick/4)%24,
    'pack-size':s.capacity,'day-pack':s.capacity,'pack-start':s.initial,
    'service-bore':s.diameter,'return-share':s.share,'plant-limit':s.limit,
    'buffer-size':s.buffer,'batch-conc':s.concentration,'batch-split':s.capture
  };
  for(const [id,value] of Object.entries(inputs))q(id).value=value;
  q('solar-default').hidden=true;
  const frames=series.slice(0,25).map(f=>f.supply);
  network.source({rates:frames.slice(0,24).map(f=>f.inlet),label},Math.min(tick,24));
  sewer.source({frames,label,bore:s.diameter,tick});
  fromJourney=true;
  q('day-back').textContent='Journey';
  if(stage===3){
    const batch=q('sewer-batch');
    batch.dataset.volume=series[tick].row.sent;
    batch.textContent=label+' · '+series[tick].row.sent.toFixed(1)+' m³ admitted after '+tick/4+' h. Daily examples below are independent.';
    enterWorks('waste');
    works.select(1);
  }else{
    if(stage===4)originScene='solar';
    show(['solar','service','sewer',null,'Si'][stage]);
  }
  q('study-title').focus({preventScroll:true});
}
let rain,works,bridge,solar,network,sewer;
let part=false, gridModel, gridIndex=0, lastMatter='Cu', lastPart=false, originScene='water';
let waterIndex=0, linked=false, timer=0, flowRate=1;
const snapshots=new Map();
const layer=()=>['trace','sewer','service','lift','battery','solar','bridge','works','power','rain','water'].includes(mode)?mode:'matter';
const sceneKey=()=>mode+(part?'-part':'');
function remember() {
  if (!mode||mode==='trace') return;
  if(engine && !failed)snapshots.set(sceneKey(),{pose:engine.pose(),playing});
  if(layer()==='matter') {lastMatter=mode;lastPart=part}
  else originScene=mode;
}
function returnEarth() {
  if(q('day-world').open){study.close();return}
  if(study.open)study.close();
  if(!q('orbit').open)q('launch-earth').click();
  q('orbit').scrollTop=0;
}
function switchScene(key) {
  const next=key==='matter'?lastMatter:key;
  show(next,waterIndex,key==='matter'&&lastPart,true,true);
}
const highlight=navigation((key,button)=>{
  if (key==='earth') returnEarth();
  else if (study.open) switchScene(key);
  else launch(button,key);
});
highlight('water');
let engine, models, mode, index, playing=false, frame=true, failed=false;
const motion=matchMedia('(prefers-reduced-motion: reduce)');
const entry={water:0,storage:2,use:3};
const labels=lessons.map(([label])=>label);
const all=s=>document.querySelectorAll(s);
function run(value) {
  clearInterval(timer);
  playing=value;
  if(mode==='sewer'&&sewer){sewer.play(value);return}
  if(mode==='service'&&network){network.play(value);return}
  if(mode==='lift'&&solar){solar.lift.play(value);return}
  if(mode==='battery'&&solar){solar.reserve.play(value);return}
  if(mode==='solar'&&solar){solar.play(value);return}
  if(mode==='bridge'&&bridge){bridge.play(value);return}
  if(mode==='rain' && rain){rain.play(value);return}
  const replay=mode==='power';
  q('animate').textContent=replay?(value?'Pause timeline':'Play timeline'):(value?'Pause flow':'Play flow');
  if(replay && value){
    const time=q('elapsed');
    if(Number(time.value)===6)time.value=0;
    calculate();
    timer=setInterval(()=>{
      if(document.hidden)return;
      time.value=Number(time.value)+.25;
      calculate();
      if(Number(time.value)===6)run(false);
    },500);
  }
  engine?.play(value&&(!replay||flowRate>0));
}
function unavailable() {
  failed=true;
  run(false);
  canvas.hidden=true;
  q('pins').hidden=true;
  q('service-pins').hidden=true;
  q('works-pins').hidden=q('grid-pins').hidden=q('rain-pins').hidden=true;
  q('presentation').hidden=true;
  study.removeAttribute('data-wide');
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
  index=waterIndex=i;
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
  q('linked').hidden=i!==2||!linked;
  q('balance').hidden=i!==2||linked;
  if(linked) {
    calculate();
    if(i===2) {
      q('study-title').textContent='How much water is left?';
      q('concept').textContent='The district now uses the six-hour outage experiment. The gauge shows the usable water remaining at the selected time.';
      q('prompt').textContent='Move the clock to see when storage runs out. Change the backup supply and compare the same hour.';
    }
  }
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
  if(q('day-world').open)q('day-world').close();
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
function show(next,i=0,asPart=false,overview=false,restore=false,facility) {
  if(study.dataset.active==='yes')remember();
  if(mode==='sewer')sewer.play(false);
  if(mode==='service')network.play(false);
  if(mode==='lift')solar.lift.play(false);
  if(mode==='battery')solar.reserve.play(false);
  if(mode==='solar')solar.play(false);
  if(mode==='rain')rain.leave();
  if(mode==='works')works.leave();
  if(mode==='bridge')bridge.leave();
  study.dataset.active='yes';
  part=asPart;
  mode=next;
  run(false);
  const collecting=mode==='sewer',serving=mode==='service',lifting=mode==='lift',battery=collecting||serving||lifting||mode==='battery',sun=mode==='solar',span=mode==='bridge',plant=mode==='works', storm=mode==='rain', water=mode==='water', h2o=mode==='H2O', power=mode==='power';
  const previous=restore?snapshots.get(sceneKey()):null;
  highlight(plant?'water':layer());
  for(const id of ['sky','sun-clock','solar-notes'])q(id).hidden=!sun;
  for(const id of ['reserve-nav','reserve-notes'])q(id).hidden=!battery||lifting||serving||collecting;
  for(const id of ['sewer-nav','sewer-time','sewer-notes'])q(id).hidden=!collecting;
  for(const id of ['service-nav','service-time','service-notes'])q(id).hidden=!serving;
  q('service-pins').hidden=true;
  q('lift-nav').hidden=q('lift-notes').hidden=!lifting;
  q('pack-clock').hidden=q('cell-mode').hidden=true;
  q('module-notes').hidden=q('peel').hidden=true;
  q('si-solar').hidden=mode!=='Si'||originScene==='solar';
  q('district-doors').hidden=!water;
  study.dataset.view=layer();
  q('view-label').textContent=layer()==='matter'?'Material study':layer()==='bridge'?'Structural study':'System study';
  q('field-note').open=false;
  q('field-question').textContent=({
    power:'When the grid fails, a full tank can hide a stopped pump. Compare motor power and measured discharge over the same interval.',
    solar:'Compare irradiance on the tilted array with pump power and delivered volume. A noon reading cannot establish daily yield.',
    lift:'Measure suction and discharge pressures at the same flow. A pressure rise must also overcome friction along the route.',
    battery:'Log charge at both ends of the outage. Integrate pump power over time and account for conversion losses before sizing storage.',
    rain:'A gauge measures depth at one point. Compare several gauges with the basin level and outlet record before attributing overflow to paving.',
    sewer:'Pair the inlet hydrograph with upstream levels. A rise before the inlet peak can reveal temporary storage along the route.',
    service:'A level sensor measures stored head. Check pressure at the highest tap under peak demand to test whether the supply reaches it.',
    works:'Match inlet and outlet samples to travel time. Multiply concentration by measured flow to compare mass per day when dilution changes.',
    matter:'A lattice describes repeating sites. To qualify a tank material, inspect its composition, fabrication history and exposure tests in the intended water.',
    bridge:'A member force alone cannot qualify a support. Check joint details, corrosion and load combinations before assessing a crossing.'
  })[layer()]||'A steady tank level can mean zero flow or equal inflow and outflow. Read both meters over the same interval to distinguish them.';
  engine?.feed(1);
  q('return-context').hidden=battery||sun||span||plant||water||storm;
  q('steel-door').hidden=mode!=='Fe'||originScene==='bridge';
  const toBridge=originScene==='bridge';
  const toWorks=originScene==='works';
  const toRain=originScene==='rain';
  q('return-context').textContent=originScene==='sewer'&&!power?'Back to collection':originScene==='service'&&!power?'Back to district pressure':originScene==='lift'&&!power?'Back to lift':originScene==='battery'&&!power?'Back to battery':originScene==='solar'&&!power?'Back to solar':toBridge?'Back to bridge':toWorks?'Back to works':toRain?'Back to rain':power?'Return to water':originScene==='power'?'Back to power':'Back to water';
  q('return-context').onclick=()=>switchScene(power&&!toRain&&!toWorks&&!toBridge?'water':originScene);
  for (const id of ['equipment','grid-readout','outage'])q(id).hidden=!power;
  q('grid-pins').hidden=!power||failed;
  document.querySelector('.scene-tabs').hidden=battery||sun||span||plant||power||storm;
  q('prompt').hidden=battery||sun||span||plant||power||storm;
  for(const button of all('[data-mode]')) button.setAttribute('aria-pressed',button.dataset.mode===mode);
  for(const id of ['stages','animate','realm-link','map-link','crystal-link','case'])q(id).hidden=!water;
  q('linked').hidden=q('balance').hidden=q('study-geography').hidden=true;
  if(power)for(const id of ['animate','realm-link','map-link','crystal-link','case'])q(id).hidden=false;
  q('frame').hidden=battery||sun||span||plant||storm||water||power||h2o||part;
  q('part').hidden=battery||sun||span||plant||storm||power||water||h2o;
  q('part').textContent=part?'Crystal':'Component';
  q('pins').hidden=!water||failed;
  q('world-pins').hidden=true;
  engine?.markers([]);
  q('study-links').parentElement.open=false;
  q('element-link').disabled=q('element-select').disabled;
  q('forward').disabled=h2o && q('element-select').disabled;
  q('realm-link').disabled=q('map-link').disabled=document.querySelector('[data-metric=ocean]').disabled;
  if(mode==='trace'){
    journey.enter(fromJourney?null:departure);
    fromJourney=false;
    study.scrollTop=0;
    return;
  }else if(collecting){
    sewer.enter(!restore);
  }else if(serving){
    network.enter(!restore);
  }else if(lifting){
    solar.lift.enter(!restore);
  }else if(battery){
    solar.reserve.enter(!restore);
  }else if(sun){
    solar.enter(!restore);
  } else if(span){
    bridge.enter();
  } else if (plant) {
    works.open(facility,!!facility);
  } else if (storm) {
    rain.enter();
  } else if (power) {
    if(!failed) {
      engine.load(gridModel.grid(),[7.2,3.75,.32,.40]);
      engine.markers(gridModel.nodes.map((point,j)=>({point,element:q('grid-pins').children[j]})));
    }
    q('model-limit').textContent='Illustrative six-hour balance. The timeline controls the tank gauge. Pulses indicate activity only. No utility records or site operating data enter the model.';
    q('study-links').replaceChildren(link('Steady flow experiment','../publications/#flow'),link('From copper to the grid','../magazine/issue-01/from-copper-to-the-grid/'));
    q('case').replaceChildren(link('Power has a place and a date','../magazine/issue-01/power-has-a-place-and-a-date/'));
    q('realm-link').textContent='Energy realm';
    q('realm-link').onclick=()=>exitTo(()=>document.querySelector('[data-deck-realm="15"]').click());
    inspectEquipment(gridIndex,true);
    calculate();
    run(false);
  } else if (water) {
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
    if(!motion.matches && !failed && !linked)run(true);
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
  if(previous&&!failed&&!plant&&!span) {
    engine.resume(previous.pose);
    if(water)run(previous.playing&&!motion.matches);
  }
  if (!motion.matches) {
    document.querySelector('.viewport').animate([{opacity:.45,transform:'scale(.97)'},{opacity:1,transform:'scale(1)'}],{duration:300,easing:'ease-out'});
  }
  study.scrollTop=0;
}
async function launch(button,scene) {
  const key=button.dataset.study;
  const realm=q('realm-selection').textContent;
  const i=key==='realm'?({'Wastewater':4,'Drinking Water':1,'Energy':3}[realm]??0):entry[key]??0;
  fromJourney=false;
  q('day-back').textContent='Daylight';
  q('day-back').hidden=!q('day-world').open;
  for(const button of q('study-nav').querySelectorAll('button'))button.disabled=true;
  study.showModal();
  study.setAttribute('aria-busy','true');
  study.scrollTop=0;
  q('study-title').textContent='Preparing the study…';
  const earth=document.querySelector('[data-earth-motion]');
  if (earth.dataset.motionState==='playing') {
    earth.click();
    study.addEventListener('close',()=>{
      if(!motion.matches && earth.dataset.motionState==='paused')earth.click();
    },{once:true});
  }
  try {
    const [library,graphics,grid,storm,plant,crossing,pv,service,collection]=await Promise.all([import('./models.js'),import('./renderer.js').catch(()=>null),import('./grid.js'),import('./rain.js'),import('./works.js'),import('./bridge.js'),import('./solar.js'),import('./service.js'),import('./sewer.js')]);
    rain??=storm.rainStudy({
      getEngine:()=>failed?null:engine,openMaterial:symbol=>show(symbol),
      openPower:()=>switchScene('power'), setElement:elementLink, stop:()=>run(false),
      inspectRealm:()=>exitTo(()=>document.querySelector('[data-deck-realm="6"]').click())
    });
    works??=plant.facilities({
      engine:()=>failed?null:engine,material:symbol=>show(symbol),element:elementLink,
      district:i=>show('water',i),power:()=>switchScene('power'),link,run,
      realm:i=>exitTo(()=>document.querySelector('[data-deck-realm="'+i+'"]').click())
    });
    bridge??=crossing.bridgeStudy({
      engine:()=>failed?null:engine,stop:()=>run(false),element:elementLink,
      iron:()=>show('Fe'),link,realm:()=>exitTo(()=>document.querySelector('[data-deck-realm="9"]').click())
    });
    solar??=pv.solarStudy({
      engine:()=>failed?null:engine,stop:()=>run(false),element:elementLink,link,
      material:symbol=>show(symbol),solar:()=>show('solar'),
      openService:openSolarDistrict,silicon:()=>show('Si'),send:(rates,label)=>{
        calculate.applySolar(rates,'Saved solar profile · '+label);
        q('duration').value=q('elapsed').value=6;
        switchScene('power');
      }
    });
    network??=service.serviceStudy({
      engine:()=>failed?null:engine,stop:()=>run(false),element:elementLink,link,
      material:symbol=>show(symbol),open:key=>show(key),
      transfer:(data,hour)=>{
        if(!data.grid){
          calculate.applySolar(data.rates,'Saved solar profile · '+data.label);
          q('duration').value=6;
        }
        q('elapsed').value=hour;
        show('power');
      }
    });
    sewer??=collection.collectionStudy({
      engine:()=>failed?null:engine,stop:()=>run(false),element:elementLink,link,
      material:symbol=>show(symbol),plant:()=>enterWorks('waste'),
      district:tick=>{q('service-clock').value=Math.min(tick,24);switchScene('service')}
    });
    gridModel=grid;
    models=library;
    if (!study.open) return;
    if (!engine && !failed) {
      try {engine=graphics.renderer(canvas,unavailable)}
      catch {unavailable()}
    }
    if (!study.open)return;
    if(scene==='trace'){
      const {waterJourney}=await import('./trace.js');
      if(!study.open)return;
      journey??=waterJourney(()=>failed?null:engine,applyJourney);
      show('trace');
      q('trace-earth').focus({preventScroll:true});
    }else if(button===q('day-service'))openSolarDistrict();
    else if(scene==='observatory')show(button===q('day-lift')?'lift':button===q('day-storage')?'battery':'solar');
    else if(key==='solar'){
      const lat=document.querySelector('#globe-frame canvas')?.dataset.earthLatitude;
      q('sun-lat').value=lat??35;
      q('solar-default').hidden=lat!==undefined;
      show('solar');
    }else if(scene)switchScene(scene);
    else if(key==='bridge'||(key==='realm'&&realm==='Bridges'))switchScene('bridge');
    else if(key==='waste'||key==='supply')enterWorks(key);
    else if(key==='realm'&&['Wastewater','Drinking Water'].includes(realm))enterWorks(realm==='Wastewater'?'waste':'supply');
    else if(key==='rain'||(key==='realm'&&realm==='Stormwater'))switchScene('rain');
    else if(key==='matter')switchScene('matter');
    else if(key==='power'||(key==='realm'&&realm==='Energy'))switchScene('power');
    else show(key==='current'?q('element-select').value:key==='H2O'?key:'water',i,false,key==='water');
  } catch {
    unavailable();
    q('study-title').textContent='The model could not load. Close this view and reload to retry.';
  } finally {
    for(const button of q('study-nav').querySelectorAll('button'))button.disabled=false;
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
for(const b of all('[data-mode]')) b.onclick=()=>{
  if (!models)return;
  if(b.dataset.mode==='water')switchScene('water');
  else show(b.dataset.mode,0,false,false,true);
};
function updateLinks() {
  q('realm-link').disabled=q('map-link').disabled=document.querySelector('[data-metric=ocean]').disabled;
  q('element-link').disabled=q('element-select').disabled;
  if(mode==='H2O')q('forward').disabled=q('element-select').disabled;
}
document.addEventListener('archo-references-ready',updateLinks);
new MutationObserver(updateLinks).observe(q('element-select'),{attributeFilter:['disabled']});
study.onclose=()=>{if(!study.open){if(mode==='trace'){journey?.pause();journey?.save()}remember();study.dataset.active='no';run(false);resumeDay()}};
q('leave').onclick=()=>study.close();
q('animate').onclick=()=>run(!playing);
motion.onchange=e=>{if(e.matches)run(false)};
q('part').onclick=()=>show(mode,0,!part);
q('frame').onclick=()=>{
  frame=!frame;
  q('frame').setAttribute('aria-pressed',frame);
  show(mode);
};
function enterWorks(name){show('works',0,false,true,false,name)}
q('resume-works').onclick=()=>launch(q('resume-works'),'works');
q('waste-door').onclick=()=>enterWorks('waste');
q('supply-door').onclick=()=>enterWorks('supply');
for(const id of ['station-lift','power-lift','battery-lift'])q(id).onclick=()=>show('lift');
q('reserve-door').onclick=q('power-reserve').onclick=()=>show('battery');
q('power-solar').onclick=q('si-solar').onclick=()=>switchScene('solar');
q('steel-door').onclick=()=>switchScene('bridge');
q('home-view').onclick=()=>{if(mode==='trace')return journey.fit();if(mode==='sewer')return sewer.fit();if(mode==='service')return network.fit();if(mode==='bridge')return bridge.fit();if(mode==='works')return works.fit();engine.reset();engine.focus(mode==='rain'?rain.selection():mode==='power'?gridIndex+1:mode==='water'?index+1:0,[0,0,0,1])};
q('left').onclick=()=>engine.adjust(-.28,0);
q('right').onclick=()=>engine.adjust(.28,0);
q('closer').onclick=()=>engine.adjust(0,0,1.2);
q('farther').onclick=()=>engine.adjust(0,0,1/1.2);
q('map-link').onclick=()=>{
  if(q('day-world').open)q('day-world').close();
  returnEarth();
  if(q('totals').getAttribute('aria-pressed')!=='true')q('totals').click();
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

const calculate=experiment((reading,backup)=>{
  q('linked-hour').value=q('elapsed').value;
  q('linked-time').value=q('elapsed').value+' h';
  q('linked-value').textContent=Number(reading.stored.toFixed(2))+' m³ stored · '+Number(reading.unmet.toFixed(2))+' m³ unmet · '+Number(backup.toFixed(2))+' m³/h backup';
  if(failed || (mode!=='power' && !(mode==='water'&&linked)))return;
  engine.level(reading.stored/200);
  if(mode==='power') {
    flowRate=reading.online?1:backup/60;
    engine.feed(flowRate);
    engine.play(playing && flowRate>0);
  }
});
function inspectEquipment(i,overview=false) {
  gridIndex=i;
  const [symbol,title,description]=equipment[i];
  for(const container of [q('grid-pins'),q('equipment')]) {
    for(const button of container.children)button.setAttribute('aria-pressed',button.dataset.unit==i);
  }
  q('study-type').textContent='Power to water · '+title;
  q('study-title').textContent='How long can water keep flowing?';
  q('concept').textContent=description;
  canvas.setAttribute('aria-label','Power to water, selected component '+title);
  elementLink(symbol);
  q('crystal-link').textContent=symbol+' in 3D';
  q('crystal-link').onclick=()=>show(symbol);
  q('forward').textContent=equipment[(i+1)%4][1]+' →';
  q('forward').onclick=()=>inspectEquipment((i+1)%4);
  if (!failed) {
    const [x,,z]=gridModel.nodes[i];
    engine.reset();
    engine.focus(i+1,overview?[0,.42,0,1]:[x*.76,.35,z,1.48]);
  }
  study.scrollTop=0;
}
equipment.forEach(([,title],i)=>{
  for(const id of ['grid-pins','equipment']) {
    const b=document.createElement('button');
    b.dataset.unit=i;
    b.textContent=id==='equipment'?title:i+1;
    if(id==='grid-pins'){b.tabIndex=-1;b.setAttribute('aria-label',title)}
    b.onclick=()=>inspectEquipment(i);
    q(id).append(b);
  }
});

q('service-sewer').onclick=()=>{
  sewer.source(network.register());
  show('sewer');
};
q('works-sewer').onclick=()=>switchScene('sewer');
q('grid-service').onclick=q('tank-service').onclick=()=>{
  network.source(calculate.snapshot(),Number(q('elapsed').value)*4);
  show('service');
};
q('battery-service').onclick=q('array-service').onclick=openSolarDistrict;
function openSolarDistrict(){
  network.source(solar.snapshot(),0);
  show('service');
}
q('to-tank').onclick=()=>{
  linked=true;
  show('water',2);
  run(false);
};
q('edit-grid').onclick=q('link-grid').onclick=()=>switchScene('power');
q('unlink').onclick=()=>{
  linked=false;
  balance();
  step(2);
  q('inlet').focus();
};
q('linked-hour').oninput=()=>{
  q('elapsed').value=q('linked-hour').value;
  calculate();
};
q('elapsed').addEventListener('input',()=>run(false));

desk(study,()=>engine);
