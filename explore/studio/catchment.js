import {crown,geometry} from './geometry.js';

const pine=0x267764, lawn=0x63a878, soil=0x805e48, water=0x30b6d1;
const edge=0xc3c9ba, paving=0x5c7281, coal=0x203845;
export const landmarks=[[-3.55,1.55,-1.86],[-2.45,.54,1.52],[1.23,.42,.58],[4.42,.25,-1.3]];
export const sections=[[0,1.23,0],[0,.32,0],[0,-.54,0],[0,-1.28,0]];
function tree(g,x,y,z,h) {
  g.tube([x,y,z],[x,y+h*.63,z],.055,soil,7);
  crown(g,x,y+h*.72,z,h*.30);
}

export function landscape(sealed) {
  const g=geometry();
  g.box([0,-1.23,0],[11.9,.53,7.2],0x203442);
  g.box([0,-.93,0],[11.86,.11,7.17],0x9f8160);
  g.box([-.95,-.84,0],[9.96,.09,7.16],soil);
  // Central collector below a street, with an exposed section at the cut edge.
  g.box([-3.08,-.26,0],[5.68,1.07,7.14],soil);
  g.box([-3.08,.26,0],[5.69,.12,7.14],lawn);
  g.box([-3.08,.335,-.87],[5.68,.04,.75],coal);
  for(let i=0;i<10;i++)g.box([-5.63+.57*i,.36,-.87],[.29,.01,.032],edge);
  g.group(1);
  for (let i=0;i<4;i++) {
    const x=-5.2+i*1.36,h=[1.15,1.96,1.4,.84][i];
    g.box([x,.35+h/2,-2.34],[1.06,h,1.47],i%2?0xbac5c1:0xe1c89e);
    g.box([x,.36+h,-2.34],[1.13,.09,1.55],coal);
    g.box([x,.46+h,-2.34],[.84,.12,1.25],0x8fa6ab);
    // Parapet, roof drains and louvred mechanical housing.
    for(const side of [-1,1]){
      g.box([x+.45*side,.52+h,-2.34],[.04,.07,1.36],edge);
      g.box([x,.52+h,-2.34+.66*side],[.93,.07,.04],edge);
    }
    g.box([x-.14,.59+h,-2.53],[.4,.14,.47],paving);
    for(let j=0;j<6;j++)g.box([x-.14,.67+h,-2.71+.07*j],[.35,.012,.035],coal);
    for(let k=.6;k<h+.24;k+=.32) {
      g.box([x,k,-1.595],[.82,.135,.035],0x315269);
      for(const dx of [-.24,0,.24])g.box([x+dx,k,-1.57],[.024,.14,.027],edge);
      g.box([x-.54,k,-2.34],[.018,.135,1.07],0x3d6577);
    }
    g.tube([x+.49,.36+h,-1.54],[x+.49,.34,-1.54],.042,water,8,2);
  }
  g.group(2);
  for(let i=0;i<8;i++) {
    const x=-5.18+(i%4)*1.36,z=.52+Math.floor(i/4)*1.86;
    const hard=i<sealed/10-2;
    g.box([x,.35,z],[1.28,.09,1.69],hard?paving:0x7abd82);
    if(hard){
      for(let j=0;j<4;j++)g.box([x,.401,z-.61+j*.41],[1.22,.014,.018],0x9fb0ad);
      g.box([x+.34,.402,z],[.022,.012,1.66],edge);
    } else {
      tree(g,x-.23,.39,z-.21,.96);
      tree(g,x+.28,.39,z+.31,.7);
      g.box([x,.40,z+.67],[.98,.026,.085],pine);
    }
  }
  for(const z of [-.41,1.45,3.34]) {
    g.tube([-5.79,.339,z],[-.22,.339,z],.049,water,8,4);
    g.tube([-.22,.339,z],[.32,-.14,z*.69],.045,water,8,1);
  }
  g.group(3);
  // Basin bottom, retaining walls and a lowered rim on the river side.
  g.box([1.32,-.78,.42],[3.05,.12,5.85],0x667a7a);
  for(const z of [-2.43,3.27])g.box([1.32,-.3,z],[3.05,.9,.13],edge);
  for(const x of [-.14,2.77])g.box([x,-.29,.42],[.14,.92,5.8],edge);
  g.group(11);
  g.box([1.31,-.31,.42],[2.75,.82,5.54],water);
  g.group(3);
  g.box([1.32,-.32,-3],[2.98,.98,1.06],0x859286);
  g.box([1.71,.61,-2.94],[1.44,.94,.92],0xc2d1d0);
  g.box([1.71,1.09,-2.94],[1.57,.1,1.04],coal);
  for(let i=0;i<4;i++)g.box([1.43,.46+i*.11,-2.466],[.65,.046,.035],coal);
  g.tube([2.18,-.64,-1.92],[2.18,.45,-1.92],.125,0x7b9aa5,12);
  g.group(12);
  g.tube([2.18,.45,-1.92],[4.56,.45,-1.92],.115,water,14,3);
  g.tube([4.56,.45,-1.92],[4.56,-.62,-1.92],.115,water,14,1);
  g.group(4);
  g.box([3.26,-.4,0],[.83,.88,7.15],lawn);
  g.group(342);
  g.box([4.54,-.71,0],[1.74,.37,7.16],0x2581a4);
  g.group(4);
  g.box([5.66,-.42,0],[.55,.88,7.16],lawn);
  for(let j=0;j<9;j++){
    tree(g,5.63,0,-3.13+j*.78,.54+.33*Math.sin(j+1)**2);
    if(j%3===0)tree(g,3.22,.05,-3.02+j*.84,.75);
    g.box([4.53+.39*Math.sin(j*5),-.517,-3+j*.75],[.036,.018,.37],0x7dcacb);
  }
  g.group(13);
  g.box([3.33,.09,1.04],[1.32,.1,.54],0xec9956);
  g.box([3.96,-.21,1.04],[.1,.7,.54],0xec9956);
  g.group(14);
  // Seeded positions make the paused study reproducible.
  for(let i=0;i<260;i++){
    const x=-5.87+(i*127%263)*.021,z=-3.42+(i*193%269)*.0254;
    g.group(14+i);
    const y=0;
    g.box([x,y,z],[.012,.12,.012],0x9fe7fd);
  }
  return g.finish();
}

export function pavement() {
  const g=geometry();
  g.group(1);
  for(let row=0;row<5;row++) for(let col=0;col<4;col++) {
    const p=[-.93+col*.62,1.09,-.96+row*.48];
    g.box(p,[.565,.24,.43],(row+col)%2?0xe9c295:0xd5a176);
  }
  g.group(2);
  g.box([0,.43,0],[2.44,.18,2.38],0xb39168);
  for(let i=0;i<100;i++)g.box([i%10*.24-1.08,.55,Math.floor(i/10)*.234-1.055],[.20,.08+(i%3)*.019,.19],i%2?0xc6b096:0xa5907c);
  g.group(3);
  for(let i=0;i<4;i++)for(let j=0;j<8;j++)for(let k=0;k<7;k++) {
    const x=j*.305-1.07,z=k*.34-1.02;
    g.box([x+.023*Math.sin(k+i),-.69+i*.22,z+.03*Math.cos(i+j)],[.26,.19,.28], [0x819098,0x536877,0xabb2ad][(k+i+j)%3]);
  }
  g.group(4);
  g.box([0,-1.21,0],[2.5,.36,2.43],soil);
  for(let x of [-.62,.62])g.tube([x,1.32,.24],[x,-1.01,.24],.035,water,8,4);
  return g.finish();
}
