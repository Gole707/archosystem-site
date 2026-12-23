import {geometry,color} from './geometry.js';
import {groupCode} from './finish.js';

const tau=Math.PI*2,teal=0x197586,glass=0x245067,stone=0xc9d1c6,steel=0x9eb7bf,
  white=0xf1e7d3,ink=0x193345,amber=0xffb450,roof=0xc86847;
export const sites=[[-1.95,-.8,-.82],[1.25,-1.52,.2],[4.32,-2.18,1.15]];

// Radial section, open toward the viewer. Water scales vertically from y=0.
function reservoir(g,x,z,detail){
  const {box,tube,ring}=g;
  const point=(a,r,y)=>[x+r*Math.cos(a),y,z+r*Math.sin(a)];
  const finish=kind=>g.group(groupCode(4,kind));
  finish('stone');
  tube([x,-.56,z],[x,-.08,z],1.36,0x919c94,64);
  finish('steel');
  tube([x,-.08,z],[x,0,z],1.31,ink,64);
  const start=detail?2.75:2.24,end=detail?6.6:7.04;
  for(let i=0;i<48;i++){
    const a=start+(end-start)*(i+.5)/48;
    finish('paint');
    const step=(end-start)/48;
    for(const side of [-1,1]){
      const radius=1.185+side*.06;
      for(const [offset,y] of [[0,0],[1,0],[1,2],[0,0],[1,2],[0,2]]){
        const angle=start+(i+offset)*step;
        g.vertex(point(angle,radius,y),[side*Math.cos(angle),0,side*Math.sin(angle)],color(teal));
      }
    }
    if(i%3===0){
      finish('steel');
      tube(point(a,1.25,0),point(a,1.25,2.24),.023,steel,6);
    }
  }
  finish('steel');
  for(const h of [.04,1.96,2.03,2.23])ring(h,1.17,1.27,.032,h>2?amber:steel,x,z);
  for(const a of [start,end])tube(point(a,1.18,0),point(a,1.18,2),.053,amber,10);
  for(let i=0;i<11;i++){
    const h=.12+i*.17;
    box([x+.17,h,z+1.19],[i%5===0?.26:.15,.023,.04],white);
  }
  box([x,.93,z+1.19],[.035,1.86,.035],steel);
  for(const a of [2.95,3.18])tube(point(a,1.36,-.32),point(a,1.36,2.23),.022,amber,8);
  for(let i=0;i<15;i++)tube(point(2.95,1.36,-.24+i*.17),point(3.18,1.36,-.24+i*.17),.018,steel,7);
  const cap=detail?2.79:2.03;
  tube([x,cap,z],[x,cap+.065,z],1.27,0xd6dcca,64);
  tube([x,cap+.065,z],[x,cap+.18,z],.23,teal);
  for(let i=0;i<16;i++)tube(point(i*tau/16,.24,cap+.08),point(i*tau/16,1.24,cap+.08),.012,steel,5);
  g.group(522);
  tube([x,0,z],[x,1.9,z],1.12,0x18bcd3,64);
  if(detail){
    finish('paint');
    for(const [a,h,col] of [[2.65,2.18,teal],[.6,.4,amber]]){
      const elbow=point(a,1.57,h);
      tube(point(a,1.57,-.85),elbow,.085,col);
      tube(elbow,point(a,.84,h),.085,col);
      g.sphere(elbow,.085,col,10);
      for(const y of [-.35,-.24])tube(point(a,1.57,y),point(a,1.57,y+.05),.14,steel);
    }
  }
}

export function districtModel(detail){
  const g=geometry(),{box,tube,sphere}=g;
  const finish=(i,kind)=>g.group(groupCode(i,kind));
  if(detail){reservoir(g,0,0,true);return g.finish()}
  const terraces=[[-6.65,-3.56,-.55],[-3.56,-.36,-.8],[-.36,2.85,-1.52],[2.85,5.63,-2.18]];
  for(const [l,r,h] of terraces){
    const x=(l+r)/2,w=r-l;
    finish(0,'stone');
    box([x,(h-3.18)/2,0],[w,h+3.18,6.44],0x475157);
    for(const [depth,col] of [[.35,0x876957],[.22,0xb28a62],[.09,0x739661]])
      box([x,h-depth,0],[w+.003,.17,6.45],col);
    box([x,h,-1.98],[w,.04,.68],0x3b4750);
    for(let j=l+.2;j<r;j+=.43)box([j,h+.024,-1.98],[.21,.012,.025],white);
    for(let j=-3;j<3;j+=.45)box([r-.06,h-.26,j],[.12,.55,.42],0x909b92);
    for(let i=0;i<11;i++){
      const tx=l+.18+(i*.83)%(w-.38),tz=i<7?-2.78+.16*Math.sin(i*23):2.82;
      const size=.14+.08*Math.sin(i*4)**2;
      finish(0,'leaf');
      tube([tx,h,tz],[tx,h+.39,tz],.033,0x674331,6);
      sphere([tx,h+.42,tz],size,i%2?0x427b54:0x266044,7);
      sphere([tx+.05,h+.58,tz],size*.71,0x78a951,6);
    }
  }
  // Flights between the three terrace levels behind the buildings.
  finish(0,'stone');
  for(let i=0;i<3;i++){
    const [,edge,upper]=terraces[i],lower=terraces[i+1][2];
    for(let j=0;j<8;j++){
      const height=(upper-lower)*(8-j)/8;
      box([edge+.065+.13*j,lower+height/2,-1.98],[.13,height+.06,.68],stone);
    }
    for(const z of [-2.3,-1.66]){
      tube([edge,upper+.17,z],[edge+1.04,lower+.17,z],.022,amber,6);
      for(let j=0;j<=4;j++){
        const x=edge+j*.26,y=upper+(lower-upper)*j/4;
        tube([x,y,z],[x,y+.17,z],.016,steel,6);
      }
    }
  }
  reservoir(g,-5.08,-.2,false);
  // Clinic with a sheltered entry, continuous glazing and roof equipment.
  finish(1,'stone');
  box([-1.98,-.73,-.8],[2.65,.14,1.72],stone);
  for(let i=0;i<3;i++){
    const y=-.64+i*.56;
    finish(1,'paint');
    box([-2,y+.25,-.83],[2.19,.5,1.32],white);
    box([-2,y+.52,-.83],[2.45,.08,1.53],stone);
    finish(1,'glass');
    for(let j=0;j<8;j++)box([-2.94+j*.27,y+.29,-.158],[.23,.28,.04],glass);
    box([-.9,y+.28,-.83],[.04,.3,1.15],glass);
  }
  finish(1,'paint');
  box([-2.56,.31,-.1],[.59,1.91,.21],teal);
  for(const [w,h] of [[.36,.11],[.11,.36]])box([-2.56,.94,.02],[w,h,.06],white);
  for(let i=0;i<3;i++)box([-2.59+i*.53,1.14,-.95],[.43,.17,.55],steel);
  box([-1.86,-.14,.06],[1.5,.07,.54],white);
  for(const x of [-2.5,-1.25])tube([x,-.7,.25],[x,-.14,.25],.032,steel,8);
  // Long pitched roofs run along Z.
  for(let i=0;i<6;i++){
    const x=.21+(i%3)*1.04,z=i<3?-.99:.49,y=-1.52;
    finish(2,'paint');
    box([x,y+.52,z],[.81,1.04,1.06],i%2?white:0xe4c59b);
    for(const sign of [-1,1]){
      box([x+sign*.22,y+1.15,z],[.54,.075,1.2],i%3?roof:0x365d6e,-sign*.54);
      for(const h of [.27,.77])box([x+sign*.2,y+h,z+.54],[.18,.26,.036],glass);
      for(const h of [.27,.77])box([x+sign*.41,y+h,z],[.02,.23,.65],glass);
    }
    box([x+.25,y+1.35,z-.3],[.12,.42,.15],stone);
    box([x,y+.22,z+.56],[.15,.44,.04],teal);
  }
  finish(0,'liquid');
  box([6.19,-2.82,0],[1.12,.72,6.45],0x15778a);
  finish(3,'paint');
  for(let i=0;i<3;i++){
    const z=-1.26+i*.67;
    box([4.14,-1.76,z],[1.68,.84,.62],white);
    box([4.14,-1.3,z],[1.8,.09,.65],teal);
    for(let j=0;j<5;j++)box([3.5+j*.31,-1.73,z+.315],[.27,.6,.045],ink);
  }
  for(let i=0;i<4;i++)box([3.7+i*.37,-1.98,1.64],[.31,.4,.75],i%2?roof:teal);
  finish(3,'steel');
  for(const z of [-1.3,.16]){
    for(const dx of [-.32,.32])tube([5.27+dx,-2.19,z],[5.28,-.23,z],.054,amber,8);
    tube([4.77,-.52,z],[6.5,-.52,z],.067,amber,8);
    tube([5.28,-.23,z],[6.48,-.52,z],.025,steel,6);
    tube([6.35,-.52,z],[6.35,-1.47,z],.014,ink,6);
    box([6.35,-1.48,z],[.1,.15,.08],amber);
  }
  box([6.13,-2.36,-.61],[.62,.24,2.55],ink);
  box([6.13,-2.2,-.61],[.63,.1,2.52],white);
  box([6.13,-1.99,.26],[.52,.36,.45],teal);
  for(let j=0;j<5;j++)box([6.13,-2,-1.57+j*.34],[.53,.29,.3],j%2?roof:amber);
  // Three pipes start at the storage manifold. Vertical elbows follow
  // terrace edges. Separate shader tags encode the branch service state.
  sites.forEach(([x,h],i)=>{
    const z=1.45+i*.44;
    const start=-5.56+i*.44;
    const path=[[start,-.25,.76],[start,-.25,z]];
    for(let j=0;j<=i;j++){
      const edge=terraces[j][1]+.13;
      path.push([edge,terraces[j][2]+.3,z],[edge,terraces[j+1][2]+.3,z]);
    }
    path.push([x,h+.3,z],[x,h+.3,[.3,1.09,2.08][i]],[x,h,[.3,1.09,2.08][i]]);
    path.forEach((p,k)=>{
      g.group(533+i*10);
      sphere(p,.087,0x3bd9ed,8);
      if(!k)return;
      const a=path[k-1],len=Math.hypot(...p.map((v,j)=>v-a[j]));
      tube(a,p,.085,0x3bd9ed,12,Math.ceil(len));
      finish(i+1,'steel');
      const at=t=>p.map((v,j)=>a[j]+(v-a[j])*t);
      for(let s=.14;s<len-.04;s+=.78)tube(at(s/len),at((s+.052)/len),.114,amber,10);
    });
  });
  return g.finish();
}
