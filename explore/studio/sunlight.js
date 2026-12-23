// Local apparent solar time. World axes east, up, south. Declination fixed
// over the day. An ideal direct beam isolates the incidence-angle effect.
const rad=Math.PI/180;
import {powerAt,flowAt} from './hydraulics.js';
export {flowPerKW} from './hydraulics.js';
export function light({latitude,declination,tilt,area,route},hour){
  const p=latitude*rad,d=declination*rad,h=(hour-12)*15*rad;
  const east=-Math.cos(d)*Math.sin(h);
  const up=Math.sin(p)*Math.sin(d)+Math.cos(p)*Math.cos(d)*Math.cos(h);
  const south=Math.sin(p)*Math.cos(d)*Math.cos(h)-Math.cos(p)*Math.sin(d);
  const a=tilt*rad*(latitude<0?-1:1);
  const incidence=up>1e-8?Math.max(0,up*Math.cos(a)+south*Math.sin(a)):0;
  const kw=area*.8*.2*incidence;
  // 65% electrical-to-hydraulic efficiency, variable head, 60 m³/h cap.
  const rate=flowAt(kw,route);
  return {sun:[east,up,south],altitude:Math.asin(Math.min(1,Math.max(-1,up)))/rad,kw,rate};
}
// Six-hour load-following dispatch, in electrical kWh per quarter hour.
// Pump to meet demand first, then charge, then pump remaining surplus.
// Energy at the terminals is distinct from energy stored inside the cells.
export function dispatch(settings){
  const {capacity=0,initial=80,start=9}=settings;
  const efficiency=.95,dt=.25,limit=4*dt,target=powerAt(40,settings.route)*dt;
  let energy=capacity*initial/100;
  return Array.from({length:24},(_,i)=>{
    const hour=start+(i+.5)*dt;
    const pv=light(settings,hour).kw*dt;
    const before=energy;
    const charge=Math.min(Math.max(0,pv-target),limit,(capacity-energy)/efficiency);
    const discharge=Math.min(Math.max(0,target-pv),limit,energy*efficiency);
    energy=Math.max(0,Math.min(capacity,energy+charge*efficiency-discharge/efficiency));
    const available=pv+discharge-charge;
    const pump=Math.min(available,powerAt(60,settings.route)*dt);
    const loss=charge*(1-efficiency)+discharge*(1/efficiency-1);
    return {hour,pv,charge,discharge,before,energy,pump,loss,unused:available-pump,
      rate:flowAt(pump/dt,settings.route)};
  });
}
export function profile(settings){
  return dispatch(settings).map(step=>step.rate);
}
