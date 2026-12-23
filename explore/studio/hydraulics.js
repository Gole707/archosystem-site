// Open reservoirs. The same volumetric flow passes through every fitting.
// The 30 m reference has no pipe losses. All rates are m³/h, powers kW.
const g=9.81, efficiency=.65;
export const flowPerKW=3600*efficiency/(g*30);
export function duty(rate,route){
  const flow=rate/3600,d=route.diameter/1000;
  const speed=4*flow/(Math.PI*d*d),velocityHead=speed*speed/(2*g);
  const friction=.02*route.length/d*velocityHead,local=3*velocityHead;
  const head=route.rise+friction+local;
  return {speed,friction,local,head,kw:g*flow*head/efficiency};
}
export const powerAt=(rate,route)=>route?duty(rate,route).kw:rate/flowPerKW;
export function flowAt(kw,route){
  if(!route)return Math.min(60,kw*flowPerKW);
  if(kw<=0)return 0;
  // P = aQ + bQ³ is strictly increasing for positive rise.
  const a=g*route.rise/(3600*efficiency),maximum=powerAt(60,route);
  if(kw>=maximum)return 60;
  const b=(maximum-60*a)/60**3;
  let lo=0,hi=60;
  for(let i=0;i<36;i++){
    const mid=(lo+hi)/2;
    if(mid*(a+b*mid*mid)<kw)lo=mid;
    else hi=mid;
  }
  return (lo+hi)/2;
}
export let activeRoute=null;
export function applyRoute(route){activeRoute=route}
export const routeLabel=()=>activeRoute?
  ' · '+activeRoute.rise+' m rise · '+activeRoute.length+' m pipe · '+activeRoute.diameter+' mm bore':'';
