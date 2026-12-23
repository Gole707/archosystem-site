import {geometry} from './geometry.js';

let mesh;
export const nodes=[[-4.35,2.4,0],[-1.6,1.1,.15],[1.4,.48,.4],[4.35,1.52,0]];
export function grid() {
  if (mesh) return mesh;
  const g=geometry(), iron=0xa1bccb, navy=0x243f50, copper=0xd97e49, gold=0xf2bd65;
  const rod=(a,b,r=.036,c=iron)=>g.tube(a,b,r,c,8);
  g.box([0,-1.18,0],[12.5,.36,4.1],0x162f41);
  g.box([0,-.96,0],[12.4,.09,4],0x345063);
  for(let j=-6;j<=6;j++)g.box([j,-.91,0],[.012,.01,4],0x617986);
  for(const [x] of nodes)g.box([x,-.83,0],[2.6,.16,2.9],0x627c85);

  // Tapered four-legged tower, cross braces, insulators and suspended leads.
  g.group(311);
  const foot=(side,k)=>{
    const w=.62-.095*k;
    return [-4.35+[1,1,-1,-1][side]*w,-.75+k*.6,[1,-1,-1,1][side]*w];
  };
  for(let side=0;side<4;side++)for(let k=0;k<5;k++){
    const next=(side+1)%4;
    rod(foot(side,k),foot(side,k+1),.049);
    rod(foot(side,k),foot(next,k+1),.023);
    rod(foot(next,k),foot(side,k+1),.023);
    rod(foot(side,k+1),foot(next,k+1),.025);
  }
  g.box([-4.35,2.21,0],[.19,.12,2.84],iron);
  for(const z of [-1.22,-.67,.67,1.22]){
    rod([-4.35,2.18,z],[-4.35,1.83,z],.065,navy);
    for(let j=0;j<4;j++)rod([-4.35,2.13-j*.08,z],[-4.35,2.09-j*.08,z],.105,0x82b2ae);
    const wire=t=>[-4.35+2.69*t,1.83-.82*t-.46*Math.sin(Math.PI*t),z*(1-.34*t)];
    for(let i=0;i<9;i++)rod(wire(i/9),wire((i+1)/9),.023,gold);
  }

  g.group(321);
  g.box([-1.65,-.58,0],[1.7,.25,2.25],navy);
  g.box([-1.65,.6,0],[1.7,.14,2.15],navy);
  for(const z of [-.55,.55]){
    g.box([-1.65,.01,z],[.55,1.15,.55],iron);
    for(let i=0;i<10;i++)g.tube([-1.65,-.42+i*.09,z],[-1.65,-.35+i*.09,z],.48,copper,24);
  }
  for(const z of [-.805,-.44,.44,.805])rod([-1.66,.65,z],[-1.66,1.03,z],.09,iron);
  for(let i=-4;i<=4;i++)g.box([-2.49,.05,i*.22],[.19,1.12,.065],iron);
  g.tube([-.92,-.32,0],[.51,-.32,0],.075,gold,14,2);

  g.group(331);
  g.box([1.38,-.59,0],[1.97,.26,1.44],navy);
  g.tube([.42,-.05,0],[1.57,-.05,0],.46,0x278b96);
  for(let i=0;i<9;i++)g.tube([.49+i*.104,-.05,0],[.53+i*.104,-.05,0],.5,0x4faab0);
  g.tube([1.54,-.05,0],[2.18,-.05,0],.62,iron);
  g.tube([1.89,-.05,1.87],[1.89,-.05,.38],.18,0x3dd2dc,20,1.5);
  g.tube([2.03,-.05,0],[3.53,-.05,0],.19,0x3dd2dc,20,2);
  for(const x of [2.43,3.11])g.tube([x,-.05,0],[x+.08,-.05,0],.29,iron);
  g.group(341);
  const cylinder=(a,b,r,c)=>g.tube([4.36,a,0],[4.36,b,0],r,c,44);
  cylinder(-.76,-.46,1.11,navy);
  cylinder(-.46,1.26,1,0xb4c8ce);
  for(let i=0;i<6;i++)cylinder(-.44+i*.33,-.405+i*.33,1.016,0x7294a3);
  cylinder(1.26,1.37,1.07,navy);
  cylinder(1.37,1.42,.96,iron);
  g.box([4.36,.4,1.01],[.56,1.75,.13],navy);
  g.group(10);
  g.box([4.36,.4,1.09],[.45,1.72,.04],0x39dbcd);
  mesh=g.finish();
  return mesh;
}
