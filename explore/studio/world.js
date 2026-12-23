// The plan combines the public study meshes at diagram scale. Flatten dynamic
// local tags here so a tank level cannot move unrelated geometry in the atlas.
import {geometry,crown} from './geometry.js';
import {groupCode} from './finish.js';
import {station} from './array.js';
import {districtModel} from './district-model.js';
import {street} from './sewer-model.js';
import {works} from './works-model.js';

export const sites=[
  ['Solar',0,[-3.35,1.25,-2.55],.48],
  ['Supply',1,[3.25,1.25,-2.55],.43],
  ['Sewer',2,[3.25,1.32,1.45],.43],
  ['Treatment',3,[-3.35,1.22,1.45],.46],
  ['River',6,[-1.7,.32,4.42]]
];

function assemble(ground,parts){
  const data=new Float32Array(parts.reduce((n,p)=>n+p.length,ground.length));
  data.set(ground);
  let offset=ground.length;
  parts.forEach((part,i)=>{
    const [,,[x,,z],scale]=sites[i];
    data.set(part,offset);
    for(let j=offset;j<offset+part.length;j+=11){
      data[j]=x+data[j]*scale;
      data[j+1]*=scale;
      data[j+2]=z+data[j+2]*scale;
      const code=data[j+9];
      data[j+9]=310+i*10+(code>=500?code===522||code===562?2:3:code%10);
      data[j+10]=0;
    }
    offset+=part.length;
  });
  return data;
}

function pipe(g,points,r){
  g.group(groupCode(5,'paint'));
  for(let i=1;i<points.length;i++){
    const a=points[i-1],b=points[i];
    g.tube(a,b,r,0x229a99,24);
    g.sphere(b,r,0x229a99,12);
    g.group(groupCode(5,'steel'));
    for(const t of [.14,.19,.81,.86]){
      const at=f=>a.map((v,j)=>v+(b[j]-v)*f);
      g.tube(at(t),at(t+.024),r*1.22,0xf6bc62,24);
    }
    g.group(groupCode(5,'paint'));
  }
}

export function district(settings){
  const g=geometry();
  g.group(300);
  g.box([0,-1.56,.18],[13.34,.32,10.05],0x4c6268);
  g.box([0,-1.28,-.65],[13.32,.24,8.38],0x658775);
  g.box([0,-.84,3.25],[13.32,.72,.59],0x658775);
  g.box([-3.35,-.77,-.65],[6.6,.78,8.32],0x658775);
  g.group(302);
  g.box([0,-1.03,4.39],[13.32,.74,1.73],0x16848f);
  for(let i=0;i<3;i++){
    const a=sites[i][2],b=sites[i+1][2];
    const edge=(p,q)=>[p[0]+Math.sign(q[0]-p[0])*2.72,.05,p[2]+Math.sign(q[2]-p[2])*1.23];
    pipe(g,[edge(a,b),edge(b,a)],.115);
  }
  pipe(g,[[-2.6,0,3],[-2.6,0,4.28],[-1.7,0,4.28]],.123);
  g.group(306);
  for(let i=0;i<16;i++)crown(g,.54+i*.37,-.45,3.23,.17+.05*Math.sin(i*8));
  return assemble(g.finish(),[station(settings),districtModel(false),street(),works('waste')]);
}

// Cut away the near side of the channel to reveal the distribution header.
// Ports have no assigned velocity. Their spacing and sizes are illustrative.
export function outfall(){
  const g=geometry();
  function box(p,d,c,m='stone'){g.group(groupCode(0,m));g.box(p,d,c)}
  box([0,-1.79,0],[12,.38,7.4],0x405562);
  box([0,-1.43,0],[12,.36,7.4],0xab956e);
  box([0,-.62,.5],[12,1.26,1.8],0x15879b,'liquid');
  box([0,-.19,-2.04],[12,2.12,3.32],0xaa9e88);
  box([0,.87,-2.1],[12,.1,3.2],0x72975f);
  box([0,.21,-.45],[12,1.64,.34],0xbbc6c2);
  box([0,1.06,-.45],[12,.14,.52],0xe4daca);
  for(let i=-5;i<=5;i++)box([i,-.02,-.24],[.17,1.99,.24],0x92a3a4);
  g.group(306);
  for(let i=0;i<17;i++)if(Math.abs(i-8)>2)crown(g,(i-8)*.68,.92,-2.8+.35*Math.sin(i*3),.42+.14*Math.cos(i*23));
  box([0,1.02,-2],[3,.24,2.85],0xd0cec0);
  pipe(g,[[0,1.6,-3.68],[0,1.6,.45],[0,-.85,.45],[0,-.85,2.55]],.31);
  pipe(g,[[-5.4,-.85,2.55],[5.4,-.85,2.55]],.27);
  for(const x of [-4.9,-3.6,-2.3,-1,1,2.3,3.6,4.9]){
    box([x,-1.16,2.55],[.52,.28,.86],0xc2bcaa);
    g.group(301);
    const at=t=>[x,-.82+t*.51,2.55+t*.49];
    g.tube(at(0),at(1),.145,0x83acbf,24);
    g.tube(at(.82),at(1),.19,0xe3a750,24);
    g.tube(at(1),at(1.01),.122,0x152c37,24);
    for(let j=0;j<8;j++){
      const a=j*Math.PI/4;
      g.sphere([x+.165*Math.sin(a),-.31+.114*Math.cos(a),3.04-.119*Math.cos(a)],.023,0xe5ece9,6);
    }
  }
  for(const x of [-1.34,1.34]){
    g.group(301);
    for(let i=0;i<5;i++)g.tube([x,1.14,-3.32+i*.65],[x,1.85,-3.32+i*.65],.028,0x485e69);
    for(const y of [1.5,1.85])g.tube([x,y,-3.32],[x,y,-.72],.028,0xe9b05e);
  }
  return g.finish();
}
