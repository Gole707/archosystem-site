// A conceptual 1 ha balance. Millimetres over a hectare convert to 10 m³.
// The storm lasts 60 minutes. Split the balance at soil saturation, pump
// restart and the end of rainfall so results do not depend on graph sampling.
export function runoff({depth, sealed, outage}, minute) {
  const area=10, limit=25, capacity=150, discharge=120;
  const saturation=depth>limit ? 60*limit/depth : 60;
  const restart=outage*60;
  const times=[0,saturation,60,restart,minute].filter(t=>t<=minute).sort((a,b)=>a-b);
  let basin=0,pumped=0,spill=0;
  for(let i=1;i<times.length;i++) {
    const t=times[i-1], hours=(times[i]-t)/60;
    const inflow=t>=60?0:depth*area*(t<saturation?sealed/100:1);
    const available=basin+inflow*hours;
    const removed=t<restart?0:Math.min(available,discharge*hours);
    pumped+=removed;
    spill+=Math.max(0,available-removed-capacity);
    basin=Math.min(capacity,available-removed);
  }
  const mm=depth*Math.min(1,minute/60);
  const rain=mm*area, held=Math.min(limit,mm)*area*(100-sealed)/100;
  return {rain,held,runoff:rain-held,basin,pumped,spill,capacity,
    raining:minute<60 && depth>0,online:minute>=restart};
}
