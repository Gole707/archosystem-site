// One six-hour supply cohort followed through the longest return delay.
// Never conflate an instantaneous rate, an interval volume and a cumulative mass.
import {dispatch} from './sunlight.js';
import {distribution} from './gravity.js';
import {collect,settling} from './returns.js';

export function flowline(settings){
  const {diameter,share,limit,buffer,concentration,capture}=settings;
  const energy=dispatch(settings);
  const taps=distribution(energy.map(s=>s.rate),diameter);
  const sewer=collect(taps,share/100,limit,buffer);
  let generated=0,pumping=0;
  return sewer.map((row,tick)=>{
    const interval=energy[tick-1];
    if(interval){generated+=interval.pv;pumping+=interval.pump}
    const supply=taps[Math.min(tick,24)];
    const solids=settling(row.sent,concentration,capture);
    return {tick,supply,row,solids,generated,pumping,
      charge:tick>=24?energy[23].energy:energy[tick].before,
      streams:[row.outside,row.transit,row.stored,row.excess,row.sent]};
  });
}
