import {geometry} from './geometry.js';
import {groupCode} from './finish.js';

const navy=0x16304a,white=0xd2dedc,black=0x101e2a,rail=0x8797a1;
const copper=0xe18049,amber=0xff9c37,teal=0x39cdbb;
const metal=groupCode(0,'steel'),paint=groupCode(0,'paint');

// A teaching cutaway. Module count encodes capacity. Hardware proportions
// and the visible cell count carry no construction or wiring specification.
export function cabinet(capacity,open){
  const g=geometry();
  const box=(x,y,z,w,h,d,t)=>g.box([x,y,z],[w,h,d],t);
  function cable(points,r,t){
    for(let i=1;i<points.length;i++)g.tube(points[i-1],points[i],r,t,10);
    for(const point of points.slice(1,-1))g.sphere(point,r,t,6);
  }
  g.group(paint);
  box(0,-2.34,0,5.62,.24,2.85,black);
  box(0,-2.16,0,5.46,.12,2.69,rail);
  box(0,.12,-1.2,5.4,4.62,.13,navy);
  box(0,2.49,0,5.56,.15,2.76,white);
  for(const x of [-2.62,1,2.62]){
    box(x,.13,0,.14,4.6,2.51,white);
    box(x,.13,1.28,.12,4.55,.1,rail);
    for(let i=0;i<23;i++)box(x,-1.98+i*.19,1.34,.05,.078,.02,black);
  }
  // Power conversion enclosure with vent slots, meter and guarded rails.
  box(1.82,.12,.05,1.45,4.45,2.24,navy);
  box(1.82,1.55,1.2,1.3,1.3,.12,rail);
  box(1.82,1.61,1.28,1.14,1.01,.08,black);
  for(let i=0;i<3;i++)box(1.82,1.84-i*.21,1.34,.92,.08,.04,0x274254);
  // The shader clips this strip to the current usable fraction.
  g.group(503);
  box(1.82,1.84,1.38,.92,.08,.04,teal);
  g.group(paint);
  for(let i=0;i<12;i++)box(1.82,-.88-.086*i,1.2,1.11,.035,.075,rail);
  for(const x of [1.55,2.09]){
    g.tube([x,.44,1.17],[x,.44,1.35],.2,black);
    g.tube([x,.44,1.35],[x,.44,1.41],.15,x<2?amber:teal);
    cable([[x,-.02,1.19],[x,-.02,1.55],[x,-.42,1.55],[x-.36,-.64,1.32]],.052,x<2?amber:black);
  }
  for(let i=0;i<4;i++){
    const y=1.38-i*1.01;
    g.group(metal);
    box(-.81,y-.44,0,3.48,.07,2.43,rail);
    if(i>=capacity/5)continue;
    const slide=open&&i===0?2.25:0;
    g.group(paint);
    box(-.8,y-.32,slide,3.33,.13,2.29,black);
    for(const x of [-2.41,.81])box(x,y,slide,.08,.71,2.32,rail);
    box(-.8,y,slide+1.18,3.33,.77,.11,white);
    box(-.8,y,slide+1.25,1.46,.43,.06,navy);
    for(let j=0;j<6;j++)box(-1.36+j*.12,y,slide+1.29,.05,.21,.03,rail);
    for(const x of [-2.18,.58]){
      cable([[x,y-.2,slide+1.25],[x,y-.2,slide+1.48],[x,y+.2,slide+1.48],[x,y+.2,slide+1.25]],.048,black);
      g.tube([x+(x<0?.34:-.34),y,slide+1.24],[x+(x<0?.34:-.34),y,slide+1.33],.102,x<0?copper:black);
    }
    for(let j=0;j<8;j++){
      const x=-2.13+j*.38;
      box(x,y+.035,slide,.35,.64,1.93,0x24668b);
      box(x,y+.366,slide,.35,.039,1.92,white);
      for(const z of [-.67,.67]){
        g.tube([x,y+.38,slide+z],[x,y+.44,slide+z],.093,black,8);
        if(j<7&&((j%2===0)===(z>0)))box(x+.19,y+.46,slide+z,.38,.05,.132,copper);
      }
    }
  }
  return g.finish();
}

// Magnified porous separator between graphite planes and the positive
// phosphate host. Paths indicate charge transport, not atom trajectories.
export function cell(reverse){
  const g=geometry();
  const route=(a,b,r,t,n=1)=>g.tube(reverse?b:a,reverse?a:b,r,t,12,n);
  g.group(metal);
  for(const sign of [-1,1]){
    const x=sign*2.84;
    g.group(groupCode(sign<0?3:6,'steel'));
    const foil=sign<0?copper:0xb9c7d2;
    g.box([x,-.26,0],[.13,3.42,2.7],foil);
    g.box([x,1.68,0],[.12,.56,.64],foil);
    g.tube([x,1.91,0],[x,2.26,0],.135,foil);
    g.group(groupCode(sign<0?2:4,'paint'));
    for(let i=0;i<4;i++){
      const a=sign*(1.12+i*.45);
      if(sign<0){
        g.box([a,-.26,0],[.072,3.13,2.38],0x243958);
        for(let j=0;j<10;j++)g.box([a,-1.65+j*.31,1.2],[.11,.09,.05],0x587e98);
      }else{
        g.box([a,-.26,0],[.14,3.13,2.38],0x117d78);
        for(let j=0;j<8;j++)for(let k=0;k<6;k++)
          g.sphere([a-.07,-1.58+j*.38,-.96+k*.39],.162,(j+k)%2?0x50c3a0:0x248e88,6);
      }
    }
    g.group(metal);
  }
  g.group(paint);
  for(let i=0;i<=16;i++)g.box([0,-1.9+i*.205,0],[.06,.032,2.68],white);
  for(let i=0;i<=12;i++)g.box([0,-.26,-1.32+i*.22],[.06,3.31,.026],white);
  g.group(groupCode(1,'paint'));
  for(let j=0;j<5;j++){
    const y=-1.385+j*.615,z=(j%3-1)*.66+.11;
    route([-1.12,y,z],[1.12,y,z],.046,amber,2);
    for(const x of [-1.65,-2.1,1.65,2.1])
      g.sphere([x,y,1.24],.095,amber,10);
  }
  g.group(paint);
  route([-2.84,2.26,0],[2.84,2.26,0],.064,0x38bacb,5);
  for(const x of [-2.84,2.84])g.sphere([x,2.26,0],.13,teal,10);
  g.box([0,2.26,0],[.94,.55,.78],navy);
  for(let i=0;i<5;i++)g.box([-.32+i*.16,2.26,.41],[.08,.31,.05],teal);
  return g.finish();
}
