// Rates in m³/h, time in hours. A full tank curtails the inlet. An empty
// tank can still pass through any water arriving during that interval.
export function supply(hours, outage, backup) {
  let stored=100, unmet=0, accepted=0;
  const demand=40;
  function interval(duration,rate) {
    const raw=stored+(rate-demand)*duration;
    accepted+=rate*duration-Math.max(0,raw-200);
    unmet+=Math.max(0,-raw);
    stored=Math.min(200,Math.max(0,raw));
  }
  interval(Math.min(hours,outage),backup);
  interval(Math.max(0,hours-outage),60);
  return {stored,unmet,accepted,delivered:hours*demand-unmet,online:hours>=outage};
}

export const equipment = [
  ['Fe','Transmission','Steel supports the conductors. Insulators separate the energized lines from the tower.'],
  ['Cu','Transformer','A changing magnetic field links insulated windings. A step-down transformer reduces voltage for the local circuit.'],
  ['Cu','Pump','A motor turns an impeller. The pump adds energy to water. The flow here is an assumed input, independent of pressure.'],
  ['Ca','Reservoir','Storage buys time. Once the usable volume runs out, deliveries cannot exceed incoming flow.']
];

export function experiment(update) {
  const q=id=>document.getElementById(id);
  const svgNode=(name,attrs)=>{
    const n=document.createElementNS('http://www.w3.org/2000/svg',name);
    for (const [key,value] of Object.entries(attrs))n.setAttribute(key,value);
    return n;
  };
  const plot=q('curve');
  function draw() {
    const outage=Number(q('duration').value);
    const hour=Number(q('elapsed').value);
    const rate=Number(q('backup').value);
    const current=supply(hour,outage,rate);
    const total=supply(6,outage,rate);
    q('duration-value').value=outage+' h';
    q('elapsed-value').value=hour+' h';
    q('power-state').textContent=current.online?'Grid available':rate?'Backup pumping':'Grid offline';
    q('stored').textContent=current.stored+' m³';
    q('missed').textContent=current.unmet+' m³';
    q('summary-grid').textContent='Over six hours, '+total.delivered+' of 240 m³ delivered. '+
      (total.unmet?'Restoring power refills storage. Earlier unmet demand stays in the total.':'Demand is met throughout the interval.');
    const x=t=>t*50, y=v=>90-v*.4;
    const points=Array.from({length:73},(_,i)=>[x(i/12),y(supply(i/12,outage,rate).stored)].join(',')).join(' ');
    plot.replaceChildren(
      svgNode('rect',{width:x(outage),height:90,fill:'#513928'}),
      ...[0,100,200].map(v=>svgNode('path',{d:'M0 '+y(v)+'h300',stroke:'#7392a2',opacity:.5})),
      svgNode('polygon',{points:'0,90 '+points+' 300,90',fill:'#339997',opacity:.32}),
      svgNode('polyline',{points,stroke:'#7fe8de',fill:'none','stroke-width':2}),
      svgNode('path',{d:'M'+x(hour)+' 0v90',stroke:'#fff','stroke-dasharray':'3 3'}),
      svgNode('circle',{cx:x(hour),cy:y(current.stored),r:4,fill:'#fff'})
    );
    update(current,rate);
  }
  for(const id of ['elapsed','duration','backup'])q(id).oninput=draw;
  return draw;
}
