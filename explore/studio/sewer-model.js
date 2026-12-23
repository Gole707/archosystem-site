import {geometry,color} from './geometry.js';
import {groupCode} from './finish.js';
const tau=2*Math.PI;
const ivory=0xefe3ca,steel=0xb6c7c8,amber=0xffae42,cyan=0x3ddad6,
  slate=0x243946,glass=0x285572,teal=0x197581,concrete=0xa7aaa2;

// Cylindrical sectors along X, with cut faces at both ends.
function shell(g,a,b,r,R,start,end,paint){
  const tint=color(paint);
  const point=(x,s,t)=>[x,s*Math.sin(t),s*Math.cos(t)];
  const face=(u,v,w,z,n)=>{for(const p of [u,v,w,u,w,z])g.vertex(p,n,tint)};
  const n=64;
  for(let i=0;i<n;i++){
    const t=start+(end-start)*i/n,h=t+(end-start)/n;
    for(const sign of [-1,1]){
      const s=sign>0?R:r,x=sign>0?b:a;
      if(s)face(point(a,s,t),point(a,s,h),point(b,s,h),point(b,s,t),
        [0,sign*Math.sin((t+h)/2),sign*Math.cos((t+h)/2)]);
      face(point(x,r,t),point(x,R,t),point(x,R,h),point(x,r,h),[sign,0,0]);
    }
  }
  if(end-start<tau)for(const sign of [-1,1]){
    const t=sign>0?end:start;
    face(point(a,r,t),point(b,r,t),point(b,R,t),point(a,R,t),[0,sign*Math.cos(t),-sign*Math.sin(t)]);
  }
}

export function conduit(fill){
  const g=geometry();
  const arc=(r,t,x)=>[x,r*Math.sin(t),r*Math.cos(t)];
  g.group(groupCode(1,'stone'));
  shell(g,-3.6,-2.85,1.48,2.04,0,tau,concrete);
  shell(g,-2.85,-1.93,1.48,1.83,0,tau,0xc3bcae);
  shell(g,-1.93,.98,1.48,1.83,.94,5.19,concrete);
  shell(g,.98,3.25,1.48,1.56,.94,5.19,ivory);
  g.group(groupCode(2,'steel'));
  for(let j=0;j<22;j++){
    const t=.94+j*(5.19-.94)/21;
    g.tube(arc(1.68,t,.98),arc(1.68,t,3.13),.035,steel,8);
  }
  for(let j=0;j<7;j++)shell(g,1.03+j*.32,1.08+j*.32,1.71,1.76,.94,5.19,0xc68255);
  g.group(groupCode(1,'paint'));
  shell(g,-3.47,-3.35,2.04,2.08,0,tau,teal);
  shell(g,-3.09,-2.98,2.04,2.08,0,tau,teal);
  g.group(groupCode(3,'liquid'));
  const r=1.47,h=(2*fill-1)*r,angle=Math.acos(1-2*fill);
  if(fill>0){
    const tint=color(0x269ca4);
    for(let i=0;i<64;i++){
      const t=-Math.PI/2-angle+i*2*angle/64,u=t+2*angle/64;
      for(const x of [-3.58,3.24]){
        for(const p of [[x,h,0],arc(r,t,x),arc(r,u,x)])g.vertex(p,[Math.sign(x),0,0],tint);
      }
      for(const p of [[-3.58,t],[3.24,t],[3.24,u],[-3.58,t],[3.24,u],[-3.58,u]])
        g.vertex(arc(r,p[1],p[0]),[0,Math.sin(t),Math.cos(t)],tint);
    }
    if(fill<1)g.box([-.17,h,0],[6.82,.008,2*r*Math.sin(angle)],0x46d2d7);
  }
  return g.finish();
}

export function street(){
  const g=geometry(),{tube,box,sphere,ring}=g;
  const finish=(stage,kind)=>g.group(groupCode(stage,kind));
  finish(0,'stone');
  box([0,-2.61,0],[13.8,.5,5.6],0x334555);
  for(const [y,height,col] of [[-1.95,.82,0x6c5850],[-1.37,.34,0xa57b5f],[-.87,.66,0x84644e],[-.48,.12,0xb19470],[-.15,.54,0x605249]]){
    box([-2.78,y,-.75],[8.24,height,4.1],col);
    box([4.12,y,-1.85],[5.56,height,1.9],col);
  }
  box([-2.78,.14,0],[8.24,.19,5.6],0xbfbeb2);
  box([-2.78,.25,.84],[8.24,.05,1.52],0x344553);
  for(let i=0;i<15;i++)box([-6.7+i*.54,.28,.84],[.29,.02,.04],ivory);
  // Roofline, individual recessed windows, shopfronts and canopies.
  for(let i=0;i<5;i++){
    const x=-6.01+i*1.58,n=[3,2,4,3,2][i];
    const wall=[ivory,0xc77c55,0xe5cb9c,0x659597,ivory][i];
    for(let j=0;j<n;j++){
      const y=.26+j*.63;
      finish(1,'stone');
      box([x,y+.3,-1.37],[1.46,.63,2.08],wall);
      box([x,y+.61,-1.37],[1.54,.065,2.18],ivory);
      finish(1,'glass');
      for(let k=-1;k<=1;k++){
        box([x+k*.44,y+.32,-.32],[.33,.38,.045],j?glass:teal);
        box([x+.735,y+.31,-1.36+k*.6],[.025,.31,.34],glass);
      }
    }
    finish(1,'paint');
    const y=.26+.63*n;
    box([x,y,-1.37],[1.43,.065,2],slate);
    box([x+.28,y+.15,-1.68],[.53,.28,.72],steel);
    for(let k=0;k<5;k++)box([x-.45,y+.09,-2.05+k*.34],[.47,.08,.31],glass);
    box([x,.91,-.18],[1.46,.065,.48],i%2?teal:amber);
    if(!i)for(const [w,h] of [[.16,.52],[.52,.16]])box([x,1.78,-.23],[w,h,.1],ivory);
  }
  for(let i=0;i<6;i++){
    const x=-6.56+i*1.4;
    finish(0,'leaf');
    tube([x,.24,2.17],[x,.95,2.17],.045,0x664631,7);
    for(let j=0;j<3;j++)sphere([x+Math.sin(j*3.7)*.15,.96+j*.14,2.17],.28,[0x386544,0x4e8860,0x7caa51][j],7);
    finish(1,'steel');
    tube([x,.23,.03],[x,1.29,.03],.023,slate,7);
    box([x,1.29,.16],[.09,.06,.35],steel);
  }
  // Expose the buried trunk through the front wall.
  finish(1,'stone');
  for(const [a,b] of [[-6.9,-6.26],[-5.62,-3.52],[-2.88,-.81],[-.17,1.34]]){
    box([(a+b)/2,-.27,2.56],[b-a,.81,.5],0x8a684f);
    box([(a+b)/2,-.56,2.56],[b-a,.09,.51],0xb48c65);
  }
  box([-2.78,-2.18,2.56],[8.24,.35,.5],0x725643);
  for(const x of [-5.94,-3.2,-.49]){
    const y=-1.06-(x+6)*.085;
    finish(1,'steel');
    tube([x,.212,1.89],[x,y,1.89],.238,slate);
    for(let j=0;j<4;j++)ring(.04-j*.35,.225,.27,.055,steel,x,1.89);
    tube([x,.24,1.89],[x,.26,1.89],.32,slate);
    for(let j=0;j<6;j++)box([x,.27,1.69+j*.08],[.42,.014,.03],steel);
    g.group(573);
    tube([x,-.04,2.12],[x,y,2.12],.081,amber,12,2);
  }
  const y=x=>-1.06-(x+6)*.085;
  finish(1,'steel');
  for(let x=-6.44;x<1.34;x+=.62)
    tube([x,y(x),1.95],[x+.09,y(x+.09),1.95],.29,steel,16);
  g.group(573);
  tube([-6.46,y(-6.46),1.95],[1.75,y(1.75),1.95],.215,amber,20,8);
  // Open-sided buffer with level scale, bridge, guard rails and pump.
  finish(2,'stone');
  box([3.21,-2.35,.85],[3.73,.06,3.73],concrete);
  for(const x of [1.46,4.97])box([x,-1.06,.86],[.2,2.62,3.72],concrete);
  box([3.21,-1.06,-.89],[3.6,2.62,.23],concrete);
  g.group(562);
  box([3.22,-1.17,.88],[3.29,2.3,3.27],0x368b94);
  finish(2,'steel');
  box([3.24,.23,.45],[3.78,.16,.85],slate);
  for(let j=0;j<22;j++)box([1.55+j*.16,.32,.46],[.12,.025,.76],steel);
  for(const z of [.06,.85]){
    for(let j=0;j<9;j++)box([1.55+j*.42,.56,z],[.033,.51,.033],amber);
    for(const h of [.55,.8])box([3.24,h,z],[3.43,.03,.03],amber);
  }
  for(let i=0;i<=10;i++)box([4.72,-2.3+i*.23,2.59],[i%5?.21:.37,.024,.045],ivory);
  box([4.84,-1.15,2.58],[.045,2.39,.05],steel);
  finish(3,'paint');
  box([5.97,-1.04,.15],[1.77,2.64,2.21],slate);
  for(let j=0;j<7;j++)box([5.25+j*.24,-1.1,1.27],[.12,2.38,.06],steel);
  box([4.12,.87,-1.86],[5.56,1.36,1.84],ivory);
  box([4.12,1.61,-1.86],[5.67,.13,1.96],teal);
  for(let j=0;j<14;j++)box([1.6+j*.39,.96,-.93],[.32,.67,.05],glass);
  for(let j=0;j<3;j++){
    const x=2.31+j*1.8;
    tube([x,1.67,-1.92],[x,1.86,-1.92],.44,steel);
    ring(1.87,.34,.45,.05,slate,x,-1.92);
    for(let k=0;k<6;k++)box([x,1.89,-2.17+k*.1],[.51,.025,.034],slate);
  }
  tube([3.78,-2.23,1.68],[3.78,-1.49,1.68],.33,teal);
  for(let j=0;j<4;j++)ring(-2.18+j*.19,.32,.38,.056,steel,3.78,1.68);
  for(const [id,col,path] of [
    [583,cyan,[[3.78,-1.49,1.68],[3.78,.78,1.68],[5.83,.78,1.68],[5.83,.78,-.95]]],
    [593,0xff7652,[[4.62,-.06,2.31],[6.19,-.06,2.31],[6.19,-.06,2.86]]]
  ]){
    g.group(id);
    path.forEach((p,i)=>{
      sphere(p,.124,col,10);
      if(i)tube(path[i-1],p,.124,col,16,3);
    });
  }
  return g.finish();
}
