import {geometry,color} from './geometry.js';
import {groupCode} from './finish.js';

const gold=0xffb34e,steel=0x98b4c4,navy=0x173145,teal=0x13778d,water=0x38d8ed;
const tau=2*Math.PI;
export function valley({rise,diameter}){
  const g=geometry(),{box,tube,ring,sphere}=g;
  const finish=kind=>g.group(groupCode(0,kind));
  let seed=321;
  const random=()=>((seed=seed*16807%2147483647)/2147483647);
  const floor=-1.62,top=floor+.4+rise*.058;
  const grade=x=>floor+(top-floor)*Math.max(0,Math.min(1,(x+2.6)/5.6));
  const ground=(x,z)=>grade(x)+Math.max(0,Math.abs(z)-1.45)*(.22+.2*Math.sin(1.6*x+z)+.13*Math.cos(3*z+x));
  finish('stone');
  function triangle(a,b,c,hex){
    const [x,y,z]=a,[u,v,w]=b,[p,q,r]=c;
    const n=[(v-y)*(r-z)-(w-z)*(q-y),(w-z)*(p-x)-(u-x)*(r-z),(u-x)*(q-y)-(v-y)*(p-x)];
    const size=Math.hypot(...n);
    const normal=n.map(k=>k/size),tint=color(hex);
    for(const point of [a,b,c])g.vertex(point,normal,tint);
  }
  function wall(a,b){
    let l=a,r=b;
    for(const [depth,hex] of [[.13,0x7c9168],[.4,0x97755a],[.47,0xc19369],[.85,0x66564e],[.93,0x866e58],[8,0x39414a]]){
      const down=([x,y,z])=>[x,Math.max(-2.85,y-depth),z];
      const m=down(a),n=down(b);
      if(l[1]>m[1])triangle(l,m,r,hex);
      if(r[1]>n[1])triangle(r,m,n,hex);
      l=m;r=n;
    }
  }
  const point=(i,j)=>{
    const z=j*.3-3.3,x=-4.65+i*.25+Math.max(0,1-i/4)*.32*Math.sin(z*1.4);
    return [x,ground(x,z),z];
  };
  for(let i=0;i<45;i++)for(let j=0;j<22;j++){
    const a=point(i,j),b=point(i+1,j),c=point(i+1,j+1),d=point(i,j+1);
    const grass=()=>[0x71885a,0x7d9260,0x819865,0x768e60][Math.floor(random()*4)];
    triangle(a,d,c,grass());triangle(a,c,b,grass());
    if(!i)wall(a,d);
    if(!j)wall(b,a);
    if(i===44)wall(c,b);
    if(j===21)wall(d,c);
  }
  box([0,-2.86,0],[13.2,.05,6.6],navy);
  box([-5.25,-2.57,0],[2.7,.56,6.6],0x164357);
  finish('liquid');
  box([-5.25,-2.11,0],[2.7,.38,6.6],0x138697);
  for(let i=0;i<100;i++){
    const z=6.3*random()-3.15,x=-4.8+.32*Math.sin(z*1.4)+random()*.4;
    finish('stone');sphere([x,-1.89,z],.08+random()*.25,random()<.5?0x777d72:0xa9a68d,6);
  }
  finish('leaf');
  for(let i=0;i<108;i++){
    const x=random()*10.3-4,z=(random()<.58?-1:1)*(1.62+random()*1.48),y=ground(x,z)-.09;
    const h=.36+random()*.76;
    tube([x,y,z],[x,y+h*.5,z],.03,0x604a39,5);
    for(let j=0;j<3;j++){
      const radius=h*(.235-j*.046),a=y+h*(.21+.2*j);
      for(let k=0;k<7;k++){
        const p=t=>[x+radius*Math.sin(t),a,z+radius*Math.cos(t)];
        triangle(p(k*tau/7),p((k+1)*tau/7),[x,a+.48*h,z],[0x174a42,0x226349,0x3b8058][j]);
      }
    }
  }
  finish('stone');
  box([-3.45,floor+.08,0],[1.8,.16,2.7],0xbdc4bb);
  box([4.6,top+.08,0],[2.9,.16,2.9],0xcad2ca);
  finish('paint');
  box([-3.46,floor+.72,-.68],[1.55,1.16,1.06],0xede2cc);
  for(let i=0;i<6;i++)box([-4.05+i*.23,floor+.9,-.14],[.19,.57,.03],0x245069);
  box([-3.46,floor+1.35,-.68],[1.77,.12,1.27],navy);
  for(let i=0;i<6;i++)for(let j=0;j<4;j++)
    box([-4.15+i*.277,floor+1.43,-1.12+j*.29],[.26,.035,.272],0x325b86);
  tube([-4,floor+.45,.45],[-3.24,floor+.45,.45],.23,teal);
  for(let i=0;i<10;i++)ring(top+.25+i*.15,1.13,1.15,.15,i===8?gold:0x327d91,4.63,0);
  finish('steel');
  for(let i=0;i<32;i++){
    const x=4.63+1.15*Math.cos(tau*i/32),z=1.15*Math.sin(tau*i/32);
    tube([x,top+.15,z],[x,top+1.73,z],.017,steel,5);
    if(i%2===0)tube([x,top+1.73,z],[x,top+2,z],.014,gold,6);
  }
  for(const y of [.22,1,1.7,1.88,2])ring(top+y,1.14,1.18,.035,y>1.7?gold:steel,4.63,0);
  tube([4.63,top+1.7,0],[4.63,top+1.75,0],1.18,0xd9e1dc,64);
  tube([4.63,top+1.75,0],[4.63,top+1.89,0],.22,teal);
  for(let i=0;i<12;i++)box([4.63,top+.22+i*.145,1.22],[.27,.022,.04],steel);
  for(const x of [4.49,4.77])box([x,top+1.08,1.22],[.024,1.86,.04],gold);
  for(let i=0;i<7;i++){
    const x=-2.2+i*.8;
    box([x,grade(x)+.15,.45],[.18,.44,.48],navy);
  }
  const path=[[-5.76,-2.17,.45],[-5.76,floor+.45,.45],[-4,floor+.45,.45],[-3.22,floor+.45,.45],[-2.6,floor+.45,.45],[3,top+.45,.45],[3.26,top+.45,.45],[3.26,top+1.48,.45],[3.7,top+1.48,.45]];
  const radius=.075+diameter*.00048;
  path.forEach((p,i)=>{
    sphere(p,radius,gold,10);
    if(!i)return;
    const a=path[i-1],len=Math.hypot(...p.map((v,j)=>v-a[j]));
    const at=t=>p.map((v,j)=>a[j]+t*(v-a[j]));
    tube(a,p,radius,water,16,Math.ceil(len));
    for(let j=.1;j<len;j+=.79)tube(at(j/len),at((j+.07)/len),radius+.035,gold,16);
  });
  return g.finish();
}

// Sectioned motor, shaft, exposed runner and separated suction flange.
// Shaft lies on Z. Group 511 rotates in the vertex shader with the shaft.
export function pump(){
  const g=geometry(),{tube,box}=g;
  const polar=(a,r,z)=>[r*Math.cos(a),r*Math.sin(a),z];
  const disc=(a,b,r,c)=>tube([0,0,a],[0,0,b],r,c,80);
  const band=(z,r,w,c,start=0,end=tau)=>{
    for(let j=0;j<64;j++){
      const point=i=>polar(start+(end-start)*i/64,r,z);
      tube(point(j),point(j+1),w,c,8);
    }
  };
  g.group(groupCode(1,'paint'));
  disc(-4.3,-3.98,1.24,teal);
  disc(-4,-3.82,1.42,navy);
  disc(-3.82,-1.77,.82,0x465666);
  for(let i=0;i<36;i++){
    const a=i*tau/36;
    if(Math.cos(a)<-.25||Math.sin(a)<-.34){
      box(polar(a,1.33,-2.87),[.22,.21,1.95],teal,a);
      box(polar(a,1.5,-2.87),[.2,.055,1.95],0x498e9f,a);
    }
  }
  g.group(groupCode(1,'steel'));
  for(let i=0;i<16;i++){
    const a=i*tau/16;
    for(let j=0;j<4;j++){
      const p=(sign,z)=>polar(a+sign*(.085+j*.022),.96+j*.06,z);
      const path=[p(-1,-3.76),p(-1,-1.68),polar(a,1+j*.06,-1.5),p(1,-1.68),p(1,-3.76)];
      for(let k=1;k<path.length;k++)tube(path[k-1],path[k],.047,0xf48740,9);
    }
  }
  g.group(groupCode(2,'paint'));
  disc(-.48,-.17,1.82,teal);
  disc(-.17,-.11,1.68,navy);
  tube([1.52,.06,-.13],[1.52,2.23,-.13],.32,teal);
  tube([1.52,2.16,-.13],[1.52,2.29,-.13],.5,steel);
  tube([1.52,2.29,-.13],[1.52,2.3,-.13],.25,navy);
  band(.04,1.7,.15,teal,.72,5.55);
  g.group(groupCode(3,'steel'));
  band(1.58,1.61,.14,steel);
  band(1.58,1.42,.045,gold);
  for(let i=0;i<16;i++){
    const a=i*tau/16;
    tube(polar(a,1.61,1.69),polar(a,1.61,1.84),.072,navy,6);
    if(i%4===0)tube(polar(a,1.44,1.58),polar(a,.62,2.15),.06,teal,8);
  }
  for(const z of [2.15,3.44])band(z,.68,.13,teal);
  for(let j=0;j<12;j++){
    const a=j*tau/12;
    tube(polar(a,.66,2.15),polar(a,.66,3.44),.028,steel,6);
    if(j%2===0)tube(polar(a,.46,4.1),polar(a,.46,.55),.037,water,8,3);
  }
  // Keep spinning triangles contiguous at the end for depth compositing.
  g.group(511);
  disc(-1.83,.55,.22,steel);
  disc(-.1,.04,1.41,0x42738b);
  disc(.04,.42,.38,steel);
  disc(.42,.49,.29,gold);
  for(let i=0;i<7;i++){
    const edge=t=>polar(i*tau/7-.8*t*t,.38+t*1.03,.24);
    for(let j=0;j<16;j++){
      const a=edge(j/16),b=edge((j+1)/16);
      box(a.map((v,k)=>(v+b[k])/2),[Math.hypot(b[0]-a[0],b[1]-a[1])+.025,.083,.39],0xf2bb60,Math.atan2(b[1]-a[1],b[0]-a[0]));
    }
  }
  return g.finish();
}
