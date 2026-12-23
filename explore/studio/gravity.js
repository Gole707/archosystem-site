import {duty} from './hydraulics.js';

// Three independent laterals from a vented reservoir. Elevations in m,
// lengths in m, requested flows in m³/h. All sites are hypothetical.
export const zones=[
  {name:'Ridge clinic',elevation:19,length:450,demand:8},
  {name:'Hillside homes',elevation:12,length:800,demand:20},
  {name:'Harbour',elevation:4,length:1200,demand:12}
];
export const targetHead=10;
export function branches(diameter){
  return zones.map(zone=>({...zone,loss:duty(zone.demand,{rise:0,length:zone.length,diameter}).head}));
}

// At part service the fraction r satisfies r² = residual head / target.
// Pipe loss is also proportional to r², so the coupled solution is explicit.
export function service(stored,inlet,lines){
  const surface=24+stored/25;
  const outlets=lines.map(line=>{
    const drop=surface-line.elevation;
    const fraction=Math.min(1,Math.sqrt(drop/(targetHead+line.loss)));
    return {drop,fraction,rate:line.demand*fraction};
  });
  const possible=outlets.reduce((total,o)=>total+o.rate,0);
  const share=Math.min(1,(stored*60+inlet)/possible);
  outlets.forEach((o,i)=>{
    o.rate*=share;
    o.fraction*=share;
    o.loss=lines[i].loss*o.fraction**2;
    // Rationing is a volume allocation only. There may be no continuous
    // water column at the outlet, so do not report a pressure in that case.
    o.residual=share<1?null:o.drop-o.loss;
  });
  return {surface,outlets,rate:possible*share};
}

export function distribution(rates,diameter){
  const lines=branches(diameter),frames=[];
  const totals=[0,0,0];
  let stored=100,accepted=0,curtailed=0;
  for(let minute=0;minute<=360;minute++){
    const inlet=rates[Math.min(23,Math.floor(minute/15))];
    const s=service(stored,inlet,lines);
    if(minute%15===0){
      const delivered=totals.reduce((a,b)=>a+b,0);
      frames.push({...s,stored,inlet,accepted,curtailed,delivered,totals:[...totals],
        unmet:Math.max(0,minute*40/60-delivered)});
    }
    if(minute===360)break;
    const next=stored+(inlet-s.rate)/60;
    const excess=Math.max(0,next-200);
    accepted+=inlet/60-excess;
    curtailed+=excess;
    stored=Math.max(0,Math.min(200,next));
    s.outlets.forEach((o,i)=>totals[i]+=o.rate/60);
  }
  return frames;
}
