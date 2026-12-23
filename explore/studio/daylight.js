import {profile,light} from './sunlight.js';
import {supply} from './supply.js';

export const wrap=(n,period)=>((n%period)+period)%period;
export const meridian=lon=>wrap(lon+180,360)-180;
export const clock=hour=>{
  const mins=wrap(Math.round(hour*60),1440);
  return [Math.floor(mins/60),mins%60].map(n=>String(n).padStart(2,'0')).join(':');
};
export function duration(latitude,declination){
  const r=Math.PI/180;
  if(declination===0)return Math.abs(latitude)===90?0:12;
  const threshold=-Math.tan(latitude*r)*Math.tan(declination*r);
  return Math.acos(Math.max(-1,Math.min(1,threshold)))*24/Math.PI;
}
// One Greenwich apparent solar time for all sites. Use whole minutes for the
// engineering handoff so both views integrate identical midpoints.
export function evaluate(site,greenwich,config){
  const {latitude,longitude}=site;
  const hour=wrap(Math.round((greenwich+longitude/15)*60),1440)/60;
  const settings={...config,latitude,start:hour};
  const rates=profile(settings);
  return {hour,rates,...light(settings,hour),duration:duration(latitude,config.declination),
    ...supply(6,6,rates)};
}

// Subsolar location in the camera's east, north and facing basis.
export function overhead({latitude,longitude},hour,declination){
  const r=Math.PI/180,p=latitude*r,d=declination*r;
  const l=((12-hour)*15-longitude)*r;
  const x=Math.cos(d)*Math.sin(l),z=Math.cos(d)*Math.cos(l);
  return [x,Math.cos(p)*Math.sin(d)-Math.sin(p)*z,Math.sin(p)*Math.sin(d)+Math.cos(p)*z];
}
