import {activeRoute,routeLabel} from "./hydraulics.js";
import {population,loadPopulation} from '../population-layer.js';
import {regionalLines,countryAt,surfacePoint} from './geography.js';
import {clock,evaluate,meridian,overhead} from './daylight.js';

const q=id=>document.getElementById(id);
const locations=[
  ['Lisbon',38.7,-9.1],['Tromsø',69.6,19],['Nairobi',-1.3,36.8],['Sydney',-33.9,151.2]
].map(([name,latitude,longitude])=>({name,latitude,longitude}));
const modal=q('day-world'),canvas=q('sun-earth'),reduce=matchMedia('(prefers-reduced-motion: reduce)');
const coord=(n,a,b)=>Math.abs(n).toFixed(1)+'° '+(n<0?a:b);
const round=n=>Math.round(n*10)/10;
const config=()=>({route:activeRoute,capacity:+q('pack-size').value,initial:+q('pack-start').value,declination:+q('day-season').value,area:+q('collector').value,tilt:+q('sun-tilt').value});
function locationAt(lon,lat){
  const latitude=round(Math.max(-90,Math.min(90,lat))),longitude=round(meridian(lon));
  return locations.find(p=>p.longitude===longitude&&p.latitude===latitude)||
    {longitude,latitude,name:countryAt(population?.features||[],longitude,latitude)?.name||'Globe target'};
}
function stars(){
  const sky=q('stars'),ctx=sky.getContext('2d');
  if(!ctx)return;
  sky.width=innerWidth;sky.height=innerHeight;
  let seed=52;
  const random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
  for(let i=0;i<sky.width*sky.height/1060;i++){
    ctx.fillStyle='rgba(185,222,255,'+(.12+.64*random())+')';
    ctx.beginPath();ctx.arc(random()*sky.width,random()*sky.height,.18+random()**5*.95,0,7);ctx.fill();
  }
}
function strip(host){
  const ns='http://www.w3.org/2000/svg';
  const label=document.createElement('div'),name=document.createElement('span'),value=document.createElement('span');
  label.className='yield-row';
  label.append(name,value);
  const svg=document.createElementNS(ns,'svg');
  svg.setAttribute('viewBox','0 0 240 32');
  svg.setAttribute('preserveAspectRatio','none');
  svg.setAttribute('role','img');
  const bars=Array.from({length:24},(_,i)=>{
    for(const back of [true,false]){
      const rect=document.createElementNS(ns,'rect');
      for(const [k,v] of Object.entries({x:i*10,y:0,width:8,height:32,rx:1,fill:'currentColor',opacity:back?.14:1}))rect.setAttribute(k,v);
      svg.append(rect);
      if(!back)return rect;
    }
  });
  host.append(label,svg);
  return (site,reading)=>{
    name.textContent=site.name+' · '+clock(reading.hour);
    name.title=coord(site.latitude,'S','N')+' / '+coord(site.longitude,'W','E');
    value.textContent=reading.delivered.toFixed(1)+' m³ delivered';
    svg.setAttribute('aria-label','Quarter-hour deliveries up to 10 cubic metres each. Total '+value.textContent);
    let stored=100;
    bars.forEach((bar,i)=>{
      const available=stored+reading.rates[i]/4;
      const height=32*Math.min(1,available/10);
      stored=Math.min(200,Math.max(0,available-10));
      bar.setAttribute('height',height);bar.setAttribute('y',32-height);
    });
  };
}
export function observatory(transfer){
  let site=locations[0],saved=null,render,loading,frame=0,flight=0,timer=0,drag,eye=site;
  let resume=false,lines=true,scale=1,zoomFrame=0;
  q('region').onclick=()=>{
    const regional=q('region').getAttribute('aria-pressed')!=='true';
    q('region').setAttribute('aria-pressed',regional);
    q('region').textContent=regional?'Globe ×1':'Region ×4';
    q('radii').hidden=!regional;
    if(regional&&!population)loadPopulation().then(draw).catch(()=>{q('radii').textContent='500 / 1,000 km · borders unavailable'});
    const start=performance.now(),from=scale,to=regional?4:1;
    cancelAnimationFrame(zoomFrame);
    function zoom(t){
      const f=reduce.matches||!modal.open?1:Math.min(1,Math.max(0,(t-start)/660));
      scale=from+(to-from)*f*f*(3-2*f);
      zoomFrame=f<1?requestAnimationFrame(zoom):0;
      draw();
    }
    zoom(start);
  };
  const active=strip(q('day-active')),compare=strip(q('day-saved'));
  const hour=()=>+q('day-hour').value/60;
  function draw(){
    if(frame||!modal.open)return;
    frame=requestAnimationFrame(()=>{
      frame=0;
      if(!modal.open||!render)return;
      const dec=config().declination;
      const overlay=q('region-lines');
      overlay.hidden=scale!==4||!!(zoomFrame||drag||flight)||!population;
      if(!overlay.hidden&&overlay.dataset.eye!==[eye.longitude,eye.latitude,canvas.clientWidth].join()){
        regionalLines(overlay,population.features,eye);
        overlay.dataset.eye=[eye.longitude,eye.latitude,canvas.clientWidth].join();
      }
      render(eye,hour(),dec,lines,!!(drag||flight||timer||zoomFrame),scale);
      const [x,y,z]=overhead(eye,hour(),dec);
      q('zenith').hidden=z<=0||z>.998||Math.max(Math.abs(x),Math.abs(y))*scale>1.04;
      q('zenith').style.left=(50+x*45.75*scale)+'%';
      q('zenith').style.top=(50-y*45.75*scale)+'%';
    });
  }
  function update(){
    const settings=config(),reading=evaluate(site,hour(),settings);
    q('day-time').value=clock(hour());
    q('day-local').textContent=clock(reading.hour);
    q('day-length').textContent=reading.duration.toFixed(1)+' h';
    q('day-alt').textContent=reading.altitude.toFixed(1)+'°';
    q('day-status').textContent=site.name+' · '+clock(reading.hour)+' local · '+reading.altitude.toFixed(1)+'° altitude';
    const half=reading.duration/2;
    q('day-events').textContent=half===12?'Midnight sun · no sunset':half===0?
      (settings.declination===0?'Sun on the horizon':'Polar night · no sunrise'):
      'Sunrise '+clock(12-half)+'   ·   Sunset '+clock(12+half)+'   ·   Local solar time';
    q('day-hour').setAttribute('aria-valuetext',clock(hour())+' Greenwich solar time');
    if(q('day-name').textContent!==site.name)q('day-name').textContent=site.name;
    q('day-coords').textContent=coord(site.latitude,'S','N')+'   /   '+coord(site.longitude,'W','E')+'   ▾';
    for(const [i,button] of [...q('day-sites').children].entries())button.setAttribute('aria-pressed',site===locations[i]);
    active(site,reading);
    q('day-saved').hidden=q('day-actions').hidden=!saved;
    if(saved){
      compare(saved,evaluate(saved,hour(),settings));
      q('day-hint').textContent=saved===site?'Pinned '+site.name+'. Choose another location to compare.':'Each bar shows 15 minutes of water delivered, up to 10 m³.';
    }
    q('day-volume').textContent='6 h off grid · '+reading.delivered.toFixed(1)+' m³ delivered · '+reading.unmet.toFixed(1)+' m³ unmet';
    q('day-summary').textContent=(settings.capacity?settings.initial+'% initial charge · ':'')+settings.area+' m² array · '+settings.tilt+'° tilt · '+reading.stored.toFixed(1)+' m³ left · '+reading.unmet.toFixed(1)+' m³ unmet'+routeLabel();
    draw();
  }
  function stop(){
    clearInterval(timer);timer=0;
    q('day-play').textContent='Play day';
    draw();
  }
  function cancel(){
    cancelAnimationFrame(flight);flight=0;
  }
  function move(target,smooth=true){
    cancel();
    site=target;
    q('day-lon').value=site.longitude;q('day-lat').value=site.latitude;
    if(!smooth||reduce.matches)eye=site;
    else{
      const origin=eye,delta=meridian(site.longitude-origin.longitude),start=performance.now();
      function turn(now){
        const t=Math.min(1,Math.max(0,(now-start)/820)),u=t*t*(3-2*t);
        eye={longitude:origin.longitude+delta*u,latitude:origin.latitude+(site.latitude-origin.latitude)*u};
        flight=t<1?requestAnimationFrame(turn):0;
        draw();
      }
      flight=requestAnimationFrame(turn);
    }
    update();
  }
  function fallback(){
    render=null;q('zenith').hidden=true;
    q("region-lines").hidden=q("region").hidden=q("radii").hidden=true;
    canvas.hidden=q('day-target').hidden=q('day-grid').hidden=true;
    q('day-fallback').hidden=false;
  }
  function open(center){
    const globe=document.querySelector('#globe-frame canvas')?.dataset;
    const motion=document.querySelector('[data-earth-motion]');
    resume=motion?.dataset.motionState==='playing';
    if(resume)motion.click();
    modal.showModal();modal.scrollTop=0;
    if(!reduce.matches)modal.animate([{opacity:.15},{opacity:1}],{duration:320});
    stars();
    move(center&&globe?.earthLatitude?locationAt(+globe.earthLongitude,+globe.earthLatitude):site,false);
    loading??=import('./terminator.js').then(m=>m.earthRenderer(canvas)).then(fn=>{render=fn;draw()}).catch(fallback);
  }
  q('day-center').hidden=q('day-launch').hidden=false;
  q('day-center').onclick=()=>open(true);
  q('day-launch').onclick=()=>open(false);
  q('day-close').onclick=()=>modal.close();
  modal.onclose=()=>{
    if(modal.open)return;
    stop();cancel();drag=null;
    const motion=document.querySelector('[data-earth-motion]');
    if(resume&&!reduce.matches&&motion?.dataset.motionState==='paused')motion.click();
  };
  q('day-grid').onclick=()=>{lines=!lines;q('day-grid').setAttribute('aria-pressed',lines);draw()};
  q('day-hour').oninput=()=>{stop();update()};
  q('day-season').onchange=update;
  q('day-pack').onchange=()=>{
    q('pack-size').value=q('day-pack').value;
    update();
  };
  q('day-play').onclick=()=>{
    if(timer)return stop();
    q('day-play').textContent='Pause';
    timer=setInterval(()=>{
      if(document.hidden||q('study').open)return;
      q('day-hour').value=(+q('day-hour').value+10)%1440;update();
    },140);
  };
  for(const place of locations){
    const b=document.createElement('button');
    b.textContent=place.name;b.onclick=()=>move(place);
    q('day-sites').append(b);
  }
  q('day-location').ontoggle=()=>{q('day-lon').value=site.longitude;q('day-lat').value=site.latitude};
  q('set-site').onsubmit=e=>{
    e.preventDefault();
    move(locationAt(+q('day-lon').value,+q('day-lat').value));
    q('day-location').open=false;
  };
  q('day-pin').onclick=()=>{
    saved=site;
    update();
    q('day-pin').textContent='Replace pin';
  };
  q('day-clear').onclick=()=>{saved=null;update();q('day-pin').textContent='Pin to compare';q('day-hint').textContent=''};
  q('day-swap').onclick=()=>{const next=saved;saved=site;move(next)};
  let departure=q('day-transfer');
  q('world-launch').onclick=q('trace-launch').onclick=q('day-service').onclick=q('day-lift').onclick=q('day-storage').onclick=q('day-transfer').onclick=event=>{
    departure=event.currentTarget;
    stop();cancel();eye=site;draw();
    transfer(site,config(),evaluate(site,hour(),config()).hour,departure);
  };
  canvas.onpointerdown=e=>{
    if(!e.isPrimary||e.button!==0)return;
    cancel();
    canvas.setPointerCapture(e.pointerId);
    drag={x:e.clientX,y:e.clientY,id:e.pointerId,origin:eye};
  };
  canvas.onpointermove=e=>{
    if(drag?.id!==e.pointerId)return;
    const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
    if(!drag.moved&&Math.hypot(dx,dy)<5)return;
    drag.moved=true;
    const k=145/canvas.clientWidth/scale;
    move(locationAt(drag.origin.longitude-k*dx,drag.origin.latitude+k*dy),false);
  };
  canvas.onpointerup=e=>{
    if(drag?.id!==e.pointerId)return;
    if(!drag.moved){
      const point=surfacePoint(e.clientX,e.clientY,canvas.getBoundingClientRect(),eye.longitude,eye.latitude,0,scale);
      move(point?locationAt(...point):site);
    }
    drag=null;draw();
  };
  canvas.onlostpointercapture=()=>{if(drag)move(site,false);drag=null;draw()};
  canvas.onkeydown=e=>{
    const d={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,1],ArrowDown:[0,-1]}[e.key];
    if(!d)return;
    e.preventDefault();
    const k=e.shiftKey?1:5;
    move(locationAt(site.longitude+d[0]*k,site.latitude+d[1]*k),false);
  };
  canvas.addEventListener('webglcontextlost',fallback);
  reduce.onchange=()=>{if(reduce.matches){stop();move(site,false)}};
  new ResizeObserver(()=>{if(modal.open){stars();draw()}}).observe(canvas);
  return ()=>{if(modal.open){update();departure.focus({preventScroll:true})}};
}
