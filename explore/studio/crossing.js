import {geometry,color} from './geometry.js';
import {groupCode} from './finish.js';
import {members} from './truss.js';

const dark=0x213344, zinc=0x9aabb4, red=0xca5732, cream=0xf3dec0;
const concrete=0xc1b5a0, black=0x16232c;
export const scale=.19;
export const joint=([x,y])=>[(x-24)*scale,.47+y*scale];

// A low-poly riparian landscape. Seeded variation holds still on re-entry.
function landscape(g){
  let seed=851;
  const random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
  function triangle(a,b,c,tint){
    const [x,y,z]=a.map((v,i)=>v-b[i]),[u,v,w]=c.map((r,i)=>r-b[i]);
    const n=[y*w-z*v,z*u-x*w,x*v-y*u];
    const len=Math.hypot(...n);
    for(const p of [a,b,c])g.vertex(p,n.map(k=>k/len),color(tint));
  }
  function tree(x,y,z,h){
    g.group(groupCode(0,'stone'));
    g.tube([x,y,z],[x,y+h*.74,z],.038,0x634332,6);
    g.group(groupCode(0,'leaf'));
    const palette=random()<.28?[0x864824,0xc1682e,0xe29e48]:[0x163e3e,0x245c51,0x548269];
    for(let k=0;k<3;k++){
      const a=y+h*(.18+k*.23),b=a+h*.45,r=h*(.28-.046*k);
      const edge=j=>[x+r*Math.sin(j*Math.PI/4),a,z+r*Math.cos(j*Math.PI/4)];
      for(let j=0;j<8;j++)triangle(edge(j),[x,b,z],edge(j+1),palette[k]);
    }
  }
  g.group(groupCode(0,'stone'));
  g.box([0,-1.7,0],[14.6,.46,8.5],dark);
  g.box([0,-1.43,0],[14.55,.105,8.45],0x876454);
  g.group(groupCode(0,'liquid'));
  g.box([0,-1.24,0],[10.6,.29,8.37],0x115970);
  for(const sign of [-1,1]){
    g.group(groupCode(0,'stone'));
    g.box([sign*6.02,-.65,0],[2.5,1.48,8.4],0x775948);
    g.box([sign*6.02,.108,0],[2.5,.14,8.4],0x79905c);
    let last;
    for(let j=0;j<=28;j++){
      const z=-4.2+.3*j, k=Math.sin(z*2)*.24+random()*.35;
      const row=[[sign*(3.18+k),-1.24,z],[sign*(3.6+k),-.87+random()*.25,z],
        [sign*(4.15+k*.4),-.48+random()*.3,z],[sign*4.86,.18,z]];
      if(last)for(let i=0;i<3;i++){
        const hues=[0x997c62,0x786857,0x536049,0x75804c];
        const tint=hues[i+Math.round(random())];
        for(const tri of [[last[i],row[i],last[i+1]],[row[i],row[i+1],last[i+1]]]){
          if(sign===1)tri.reverse();
          triangle(...tri,tint);
        }
      }
      if(j===0||j===28)for(let i=0;i<3;i++){
        const low=p=>[p[0],-1.39,z];
        triangle(row[i],low(row[i]),row[i+1],0x806351);
        triangle(low(row[i]),low(row[i+1]),row[i+1],0x806351);
      }
      last=row;
    }
    for(let i=0;i<42;i++){
      const x=sign*(4.88+random()*2.13),z=(i%2?1:-1)*(1.29+random()*2.64);
      tree(x,.17,z,.37+random()*.96);
    }
    g.group(groupCode(0,'stone'));
    for(let i=0;i<20;i++)g.sphere([sign*(3.3+random()*.54),-1.09,random()*8-4],.055+.16*random(),0x766d60,5);
  }
}

function truck(g){
  // 600–606 use the same finishes as the site, translated by the live load.
  g.group(603);
  g.box([0,.565,0],[1.59,.12,.42],dark);
  g.box([-.23,.934,0],[1.17,.55,.46],cream);
  g.box([.61,.86,0],[.38,.51,.44],0xf19628);
  g.group(605);
  g.box([.63,1.025,0],[.36,.17,.45],0x1b4259);
  g.group(601);
  g.box([.805,.79,0],[.036,.19,.27],dark);
  g.box([.825,.63,0],[.055,.065,.48],zinc);
  for(let j=0;j<4;j++)g.box([.827,.73+.04*j,0],[.014,.012,.25],zinc);
  for(const side of [-1,1]){
    g.box([.819,.716,side*.18],[.03,.055,.068],0xfff0ae);
    for(let i=0;i<14;i++)g.box([-.76+.08*i,.94,side*.232],[.012,.45,.009],concrete);
    g.box([-.23,.69,.235*side],[1.17,.034,.013],red);
    for(const x of [-.65,-.39,.27,.64]){
      g.group(603);
      g.tube([x,.574,side*.15],[x,.574,side*.247],.111,black,16);
      g.group(601);
      g.tube([x,.574,side*.248],[x,.574,side*.26],.064,zinc,12);
    }
  }
}

export function crossing(nodes){
  const g=geometry();
  landscape(g);
  g.group(groupCode(0,'stone'));
  g.box([0,.341,0],[14.56,.17,1.86],concrete);
  g.box([0,.439,0],[14.56,.042,1.61],0x34414b);
  for(const side of [-1,1]){
    g.box([side*5.96,.21,0],[2.62,.15,1.91],concrete);
    g.box([side*4.64,-.66,0],[.52,1.49,2.46],concrete);
    g.box([side*4.64,.097,0],[.74,.17,2.61],0x998d7c);
    for(const z of [-.86,.86]){
      g.box([side*4.56,.219,z],[.33,.083,.37],black);
      g.box([side*4.56,.262,z],[.38,.035,.4],zinc);
    }
    g.box([0,.467,side*.6],[14.52,.012,.032],0xf5d397);
    g.box([0,.53,side*.742],[14.53,.14,.072],0xc5c4b9);
    g.box([0,.688,side*.742],[14.53,.039,.046],zinc);
    for(let i=0;i<47;i++)g.box([i*.31-7.12,.638,side*.742],[.025,.12,.03],zinc);
  }
  const points=nodes.map(joint);
  const top=points[9][1];
  for(let i=0;i<9;i++){
    const x=points[i][0];
    g.group(groupCode(0,'paint'));
    g.box([x,.267,0],[.118,.15,1.98],dark);
    if(i===0||i===8)continue;
    g.box([x,top,0],[.103,.135,1.84],red);
    if(i<7)for(const side of [-1,1])
      g.tube([x,top,side*.88],[x+1.14,top,-side*.88],.024,zinc,6);
  }
  for(const side of [-1,1]){
    members.forEach(({i,j},index)=>{
      const [a,b]=points[i],[c,d]=points[j],angle=Math.atan2(d-b,c-a);
      const len=Math.hypot(c-a,d-b),h=index<14||index===21||index===22?.145:.098;
      g.group(400+index);
      g.box([(a+c)/2,(b+d)/2,side*.898],[len,h,.042],red,angle);
      for(const sign of [-1,1])g.box([(a+c)/2-sign*h*.48*Math.sin(angle),(b+d)/2+sign*h*.48*Math.cos(angle),side*.898],[len,.028,.123],red,angle);
    });
    points.forEach(([x,y])=>{
      g.group(groupCode(0,'paint'));
      g.box([x,y,side*.971],[.235,.228,.036],0x71362c);
      g.group(groupCode(0,'steel'));
      for(const u of [-.072,.072])for(const v of [-.071,.071])
        g.tube([x+u,y+v,side*.987],[x+u,y+v,side*1.015],.023,zinc,6);
    });
  }
  truck(g);
  return g.finish();
}

// Tile a perforated plate into rectangular cells. Each cell contains a
// circular bore, with the front and back faces joined by a cylindrical wall.
function bored(g,x,y,z,halfWidth,halfHeight,depth,tint,edges){
  const rgb=color(tint);
  const quad=(a,b,c,d,n)=>{for(const v of [a,b,c,a,c,d])g.vertex(v,n,rgb)};
  const point=(i,bore,side)=>{
    const t=i*Math.PI/8,cs=Math.cos(t),sn=Math.sin(t);
    const m=Math.max(Math.abs(cs),Math.abs(sn));
    return [x+cs*(bore?.106:halfWidth/m),y+sn*(bore?.106:halfHeight/m),z+side*depth/2];
  };
  for(let j=0;j<16;j++){
    for(const side of [-1,1])quad(point(j,true,side),point(j+1,true,side),point(j+1,false,side),point(j,false,side),[0,0,side]);
    const t=(j+.5)*Math.PI/8;
    quad(point(j,true,-1),point(j+1,true,-1),point(j+1,true,1),point(j,true,1),[-Math.cos(t),-Math.sin(t),0]);
    const edge=Math.round((j+.5)/4)%4;
    if(edges.includes(edge))quad(point(j,false,-1),point(j+1,false,-1),point(j+1,false,1),point(j,false,1),
      [[1,0,0],[0,1,0],[-1,0,0],[0,-1,0]][edge]);
  }
}

// 1 unit per 100 mm. Cut both web halves and the two cover plates to the
// same hole pattern. Bolts stay on one side and nuts on the opposite side.
export function splice(thickness,exploded){
  const g=geometry(),t=thickness/100,offset=exploded?.68:0;
  for(const side of [-1,1]){
    g.group(groupCode(1,'paint'));
    g.box([side*2.48,0,0],[2.24,4-2*t,.12],0x55788f);
    for(const d of [-1,1]){
      g.box([side*.70,d*(1.75-t/2),0],[1.32,.5-t,.12],0x55788f);
      g.group(groupCode(2,'paint'));
      g.box([side*1.82,d*(2-t/2+offset),0],[3.56,t,2.4],red);
      g.group(groupCode(1,'paint'));
    }
    for(const x of [.37,1.03])for(const y of [-1,0,1])
      bored(g,side*x,y,0,.33,.5,.12,0x55788f,x===.37?[side===1?2:0]:[]);
    g.group(groupCode(3,'steel'));
    const z=side*(.125+offset*1.7);
    g.box([0,0,z],[.08,3,.13],0x8495a0);
    for(const x of [-1.03,-.37,.37,1.03])for(const y of [-1,0,1]){
      const edges=[];
      if(Math.abs(x)>1)edges.push(x>0?0:2);
      if(y)edges.push(y>0?1:3);
      bored(g,x,y,z,.33,.5,.13,0x8495a0,edges);
      const p=side*(.19+offset*2.9);
      g.tube([x,y,p],[x,y,p+side*.04],.18,0x435567,20);
      g.tube([x,y,p+side*.04],[x,y,p+side*.175],.15,0xc4cbd0,6);
      if(side===1)g.tube([x,y,p],[x,y,p-.62],.091,zinc,16);
    }
  }
  return g.finish();
}
