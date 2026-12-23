// Local apparent solar time. World axes east, up, south. Declination fixed
// over the day. An ideal direct beam isolates the incidence-angle effect.
const rad=Math.PI/180;
export function light({latitude,declination,tilt,area},hour){
  const p=latitude*rad,d=declination*rad,h=(hour-12)*15*rad;
  const east=-Math.cos(d)*Math.sin(h);
  const up=Math.sin(p)*Math.sin(d)+Math.cos(p)*Math.cos(d)*Math.cos(h);
  const south=Math.sin(p)*Math.cos(d)*Math.cos(h)-Math.cos(p)*Math.sin(d);
  const a=tilt*rad*(latitude<0?-1:1);
  const incidence=up>1e-8?Math.max(0,up*Math.cos(a)+south*Math.sin(a)):0;
  const kw=area*.8*.2*incidence;
  // 65% electrical-to-hydraulic efficiency, 30 m head, 60 m³/h cap.
  const rate=Math.min(60,kw*3600*.65/(9.81*30));
  return {sun:[east,up,south],altitude:Math.asin(Math.min(1,Math.max(-1,up)))/rad,kw,rate};
}
export function profile(settings){
  return Array.from({length:24},(_,i)=>light(settings,(settings.start??9)+(i+.5)/4).rate);
}
