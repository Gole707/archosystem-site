import {geometry,color} from './geometry.js';
import {groupCode} from './finish.js';

// A schematic pumping station, with one rack per 10 m² of collector.
// A local frame tilts the cell grid, rails and glass together.
export function station({latitude,tilt,area}){
  const g=geometry(), steel=0xbecbd1, dark=0x263c49, ochre=0xe18c37;
  const finish=k=>g.group(groupCode(0,k));
  const a=(latitude<0?-1:1)*tilt*Math.PI/180,s=Math.sin(a),c=Math.cos(a);
  finish('stone');
  g.box([0,-.68,0],[12,.7,8],0x754d39);
  g.box([0,-.34,0],[12.04,.09,8.04],0xbb8051);
  g.box([0,-.15,0],[12,.3,8],0xbba57c);
  g.box([-1.9,.015,0],[7.65,.03,7.52],0x817e62);
  // Service walk, cable runs and a perimeter safety rail.
  for(let i=0;i<16;i++){
    g.box([1.91,.036,(i-7.5)*.46],[.39,.07,.43],0xcabda5);
  }
  finish('steel');
  for(const z of [-3.87,3.87]){
    for(let j=0;j<=10;j++)g.box([-5.8+j*.76,.21,z],[.048,.42,.048],steel);
    for(const y of [.17,.39])g.box([-2,y,z],[7.65,.031,.03],steel);
  }
  for(const x of [-5.8,1.75]){
    g.tube([x,.092,-3.69],[x,.092,3.69],.046,dark,8);
  }
  for(let row=0;row<area/10;row++){
    const z=(row-(area/10-1)/2)*1.84;
    const at=(x,v,h=0)=>[x,.89-v*s+h*c,z+v*c+h*s];
    finish('steel');
    for(const x of [-5,-3,-1,1]){
      g.box([x,.42,z],[.085,.84,.085],steel);
      g.box([x,.075,z],[.38,.15,.36],0xc4bab0);
      for(const k of [-1,1])g.tube([x,.38,z],at(x,k*.44,-.06),.032,dark,8);
    }
    for(const v of [-.43,.43])g.tube(at(-5.5,v,-.06),at(1.6,v,-.06),.048,steel,8);
    for(let j=0;j<6;j++){
      const x=-5.53+j*1.2;
      finish('paint');
      function sheet(l,r,b,t,h,tint){
        for(const [u,v] of [[l,b],[r,b],[r,t],[r,t],[l,t],[l,b]])
          g.vertex(at(u,v,h),[0,c,s],color(tint));
      }
      sheet(x,x+1.17,-.72,.72,0,steel);
      for(let m=0;m<6;m++)for(let n=0;n<8;n++){
        const l=x+.019+m*.19,b=-.702+n*.176;
        sheet(l,l+.182,b,b+.168,.009,(m+n+j)%3===0?0x174281:0x102f66);
        sheet(l+.088,l+.092,b,b+.168,.012,0x598fc5);
      }
      finish('steel');
      for(const k of [0,1.17])g.tube(at(x+k,-.72),at(x+k,.72),.018,steel,6);
    }
  }
  // Circular covered storage with stiffening rings, radial seams and access.
  finish('stone');
  g.box([3.94,.065,0],[3.66,.13,7.6],0xd6c9ad);
  finish('paint');
  g.tube([3.92,.14,-1.92],[3.92,2.12,-1.92],1.54,0x44878d,64);
  finish('steel');
  for(let i=0;i<=6;i++)g.ring(.18+i*.32,1.53,1.565,.047,steel,3.92,-1.92);
  g.tube([3.92,2.11,-1.92],[3.92,2.17,-1.92],1.58,0x9ea9ac,64);
  for(let i=0;i<16;i++){
    const b=i*Math.PI/8;
    g.tube([3.92,2.17,-1.92],[3.92+1.55*Math.cos(b),2.17,-1.92+1.55*Math.sin(b)],.013,steel,6);
  }
  g.tube([3.92,2.18,-1.92],[3.92,2.29,-1.92],.36,dark);
  for(const x of [3.68,4.16])g.box([x,1.34,-.26],[.04,2.4,.04],ochre);
  for(let j=0;j<11;j++)g.box([3.92,.28+j*.22,-.26],[.49,.034,.04],ochre);
  // Twin motor skids, manifolds and drive cabinets.
  for(const x of [3.24,4.71]){
    g.box([x,.23,1.97],[1.12,.18,2.25],dark);
    finish('paint');
    g.tube([x,.73,1.68],[x,.73,2.74],.39,0x16687a);
    for(let j=0;j<9;j++)g.tube([x,.73,1.81+j*.095],[x,.73,1.85+j*.095],.415,0x278697);
    g.box([x,1.16,2.24],[.47,.18,.53],dark);
    g.tube([x,.73,1.25],[x,.73,1.67],.51,ochre);
    g.tube([x,.73,-.6],[x,.73,1.25],.135,0x27adbc);
    for(const z of [.13,.9,1.26])g.tube([x,.73,z],[x,.73,z+.07],.21,steel);
    g.box([x,.6,3.49],[.89,.96,.4],0xe4dfcd);
    g.box([x,.81,3.7],[.42,.17,.04],dark);
    for(let i=0;i<4;i++)g.box([x,.32+.056*i,3.7],[.58,.026,.04],0x505e67);
  }
  return g.finish();
}

// Peel away overlying layers for an unobstructed view of the chosen part.
// The cover and encapsulants are drawn as edge frames to keep cells visible.
export function laminate(depth){
  const g=geometry();
  function frame(y,w,h,hex){
    for(const sign of [-1,1]){
      g.box([0,y,sign*(1.85-w/2)],[5.5,h,w],hex);
      g.box([sign*(2.75-w/2),y,0],[w,h,3.7-2*w],hex);
    }
  }
  g.group(groupCode(4,'paint'));
  g.box([0,-1.48,0],[5.5,.1,3.7],0xa2aaa9);
  g.box([0,-1.72,0],[1.42,.41,.88],0x233343);
  for(const sign of [-1,1]){
    const end=sign*2.16;
    g.tube([0,-1.72,0],[end,-1.72,0],.052,0x27343f);
    g.tube([end,-1.72,0],[end,-1.72,2.16],.052,0x27343f);
    for(let i=0;i<5;i++)g.tube([end,-1.72,2+i*.07],[end,-1.72,2.05+i*.07],.11,sign===1?0xe77637:0x152028);
  }
  if(depth<4){
    g.group(groupCode(2,'paint'));
    frame(-.89,.085,.05,0xf0bb76);
    g.group(groupCode(3,'paint'));
    for(let r=0;r<4;r++)for(let i=0;i<6;i++){
      const x=(i-2.5)*.89,z=(r-1.5)*.89;
      g.box([x,0,z],[.85,.066,.85],(r+i)%3===0?0x194b91:0x153779);
      for(let j=-9;j<=9;j++)g.box([x,.036,z+j*.043],[.819,.006,.006],0x80acce);
      for(const sign of [-1,1])g.box([x+sign*.19,.045,z],[.025,.015,.89],0xffcc7d);
    }
    for(const sign of [-1,1])g.box([0,.047,sign*1.79],[4.9,.02,.034],0xd69951);
  }
  if(depth<3){
    g.group(groupCode(2,'paint'));
    frame(.89,.085,.05,0xf0bb76);
  }
  if(depth<2){
    g.group(groupCode(1,'glass'));
    frame(1.55,.18,.12,0x9be4f6);
    for(let j=-1;j<=1;j++)g.box([j*.1-1.55,1.55,0],[.042,.012,3.36],0x95cfde);
  }
  return g.finish();
}
