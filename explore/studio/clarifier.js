import {geometry,color} from './geometry.js';
import {groupCode} from './finish.js';

// Radial section, Y up. Sweep a closed (radius, height) profile around the
// feed column. The front quadrant is open to expose the hopper and sludge.
export function clarifier(){
  const g=geometry(),tau=Math.PI*2,a=1.96;
  const steel=0x91a8b6,bronze=0xe8a250,navy=0x214054;
  const at=(r,y,t)=>[r*Math.cos(t),y,r*Math.sin(t)];
  const use=(id,kind)=>g.group(groupCode(id,kind));
  function shell(id,kind,hex,profile,start=a,end=tau+.20){
    use(id,kind);
    const tint=color(hex),count=96;
    for(let j=0;j<profile.length;j++){
      const [r,y]=profile[j],[s,z]=profile[(j+1)%profile.length];
      const d=Math.hypot(s-r,z-y);
      for(let i=0;i<count;i++){
        const t=start+(end-start)*i/count,u=t+(end-start)/count;
        const point=(x,h,v)=>g.vertex(at(x,h,v),at((z-y)/d,(r-s)/d,v),tint);
        point(r,y,t);point(s,z,t);point(r,y,u);
        point(r,y,u);point(s,z,t);point(s,z,u);
      }
    }
    // Profiles supplied here are convex. Section caps use a matte finish.
    use(id,'stone');
    for(const t of [start,end])for(let j=2;j<profile.length;j++)
      for(const k of [0,j-1,j])g.vertex(at(...profile[k],t),at(1,0,t+(t===start?-1:1)*Math.PI/2),tint);
  }
  const band=(id,k,col,r,s,y,z)=>shell(id,k,col,[[r,y],[s,y],[s,z],[r,z]]);
  band(2,'stone',0xd0c8b5,3.69,4,-1.17,1.12);
  band(2,'paint',navy,4,4.03,-1,-.91);
  band(2,'paint',0x247e86,4,4.03,.72,.86);
  shell(3,'stone',0x9ba6a4,[[.49,-2.08],[4,-1.43],[4,-1.17],[.49,-1.82]]);
  shell(3,'stone',0x906042,[[.49,-1.82],[3.68,-1.23],[3.68,-1.20],[.49,-1.47]]);
  shell(2,'liquid',0x2596a6,[[.49,-1.47],[3.68,-1.2],[3.68,.76],[.49,.76]]);
  band(2,'steel',steel,3.32,3.37,.42,.91);
  band(2,'steel',steel,3.32,3.69,.42,.46);
  band(1,'steel',0x677e92,.87,.93,-.35,1);
  band(1,'paint',bronze,.92,.95,.92,1.02);
  const tube=(u,v,r,c=steel,n=12)=>g.tube(u,v,r,c,n);
  use(1,'steel');
  tube([0,-2.33,0],[0,1.63,0],.47,navy,48);
  for(const h of [-2.28,-1.58,-.64,.9,1.47])g.ring(h,.46,.52,.08,bronze);
  tube([0,1.6,0],[0,1.94,0],.34,0x2b9398,36);
  tube([0,1.94,0],[0,2,0],.38,steel,36);
  use(3,'paint');
  tube([0,-2.25,0],[2.7,-2.25,0],.15,bronze);
  for(const x of [.6,2.4])tube([x,-2.25,0],[x+.08,-2.25,0],.21,navy);
  // Bridge, truss webs, handrails, rake and peripheral overflow teeth.
  for(const side of [-1,1]){
    use(1,'steel');
    g.box([0,1.26,side*.29],[8.1,.15,.085],navy);
    for(let j=0;j<=16;j++){
      const x=-4+j*.5;
      tube([x,1.31,side*.29],[x,1.89,side*.29],.021);
      if(j<16)tube([x,j%2?1.3:1.6,side*.29],[x+.5,j%2?1.6:1.3,side*.29],.021);
    }
    for(const h of [1.6,1.88])tube([-4,h,side*.29],[4,h,side*.29],.025,bronze);
  }
  use(3,'steel');
  for(const angle of [a-.06,.26]){
    tube([0,-1.19,0],at(3.55,-.9,angle),.048,steel);
    for(let j=1;j<=7;j++){
      const r=.34+j*.44,y=-1.39+.085*r;
      tube(at(r-.19,y,angle),at(r+.19,y+.03,angle),.072,bronze,8);
      tube(at(r,y,angle),at(r,y+.23,angle),.019,steel,8);
    }
  }
  // Fine suspended floc in the exposed face. Fixed, schematic distribution.
  use(2,'paint');
  for(let i=0;i<68;i++){
    const r=.75+2.7*((i*.618)%1),t=i%2?a-.012:.212;
    const y=-1.12+1.74*((i*.433)%1)**2;
    g.sphere(at(r,y,t),.012+.019*(.65-y),i%3?0xf2c17c:0xf6e2b4,5);
  }
  use(1,'stone');
  for(let i=0;i<67;i++)g.box([-3.96+i*.12,1.36,0],[.107,.05,.58],0xa3adb0);
  use(2,'steel');
  for(let i=0;i<100;i++){
    const t=a+i*(tau+.20-a)/99;
    tube(at(3.35,.9,t),at(3.35,.98,t),.028,steel,6);
  }
  return g.finish();
}
