// Quarter-hour volumes from the district register. Follow the delivery cohort
// for another 45 minutes so the last clinic volume reaches the inlet.
export const lags=[3,2,1];
export function collect(frames,fraction,limit,capacity){
  const queue=Array.from({length:28},()=>[0,0,0]);
  let delivered=0,arrived=0,stored=0,sent=0,excess=0,peak=0;
  return queue.map((volumes,i)=>{
    if(i>0&&i<=24){
      delivered=frames[i].delivered;
      frames[i].totals.forEach((v,j)=>{
        queue[i+lags[j]][j]=(v-frames[i-1].totals[j])*fraction;
      });
    }
    const incoming=volumes.reduce((a,b)=>a+b,0);
    arrived+=incoming;
    const feed=Math.min(stored+incoming,i?limit/4:0);
    const left=stored+incoming-feed;
    const spill=Math.max(0,left-capacity);
    stored=Math.min(capacity,left);
    peak=Math.max(peak,stored);
    sent+=feed;
    excess+=spill;
    return {volumes,incoming,feed,spill,arrived,stored,sent,excess,peak,delivered,
      outside:delivered*(1-fraction),transit:Math.max(0,delivered*fraction-arrived)};
  });
}

// Area of the circular segment to a specified water depth, all in metres.
export function wettedArea(diameter,depth){
  const r=diameter/2,a=Math.acos(Math.max(-1,Math.min(1,(r-depth)/r)));
  return r*r*(a-Math.sin(a)*Math.cos(a));
}

// Hypothetical bulk solids split. mg/L equals g/m³. No inferred downstream
// removal, gas yield or receiving-water concentration.
export function settling(volume,concentration,capture){
  const incoming=volume*concentration/1000;
  const settled=incoming*capture/100;
  return {incoming,settled,remaining:incoming-settled};
}
