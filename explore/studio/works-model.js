import {geometry} from './geometry.js';
import {groupCode} from './finish.js';

const concrete=0xc4c6bb, steel=0x778d99, ink=0x253e4c, brass=0xe9a34c;
const blue=0x1e91a8, teal=0x178b84, sand=0xac7853, moss=0x427466;
const tau=2*Math.PI;

// A shared fabrication kit. X and Z locate equipment on the site plan.
// The station code follows its parts through the lighting and picking passes.
function workshop() {
  const g=geometry();
  let station=0;
  function material(kind){g.group(groupCode(station,kind))}
  function site(id){station=id}
  function block(x,z,y,w,d,h,c=concrete,k='stone'){
    material(k);g.box([x,y,z],[w,h,d],c);
  }
  function post(x,z,y,r,h,c=steel,k='steel',sides=36){
    material(k);g.tube([x,y,z],[x,y+h,z],r,c,sides);
  }
  function line(points,r,c=steel,flow=false) {
    material(flow?'paint':'steel');
    if(flow)for(const p of points.slice(1,-1))g.sphere(p,r*1.045,c,8);
    points.slice(1).forEach((p,i)=>g.tube(points[i],p,r,c,10,flow?Math.max(1,Math.round(Math.hypot(...p.map((v,j)=>v-points[i][j]))*1.8)):0));
  }
  function rim(x,z,y,r,h,c=steel,k='steel',thickness=.038){
    material(k);g.ring(y,r-thickness,r,h,c,x,z);
  }
  function rail(x,z,y,w) {
    for(let i=0;i<=6;i++)block(x+w*(i/6-.5),z,y+.1,.018,.018,.2,ink,'paint');
    for(const h of [.1,.2])block(x,z,y+h,w,.019,.018,brass,'paint');
  }
  function clarifier(x,z,r,liquid){
    post(x,z,0,r+.08,.13,ink,'stone',64);
    post(x,z,.12,r,.61,concrete,'stone',64);
    post(x,z,.73,r-.05,.025,liquid,'liquid',64);
    rim(x,z,.76,r,.14,concrete,'stone',.07);
    rim(x,z,.77,r-.17,.06);
    post(x,z,.75,.21,.35);
    rim(x,z,.83,.32,.16,brass,'paint');
    block(x,z,.94,2*r+.24,.26,.085,ink,'paint');
    for(const sign of [-1,1])rail(x,z+sign*.12,.98,2*r+.24);
    block(x,z,1.12,.31,.25,.23,teal,'paint');
    for(let i=0;i<12;i++){
      const a=i*tau/12;
      post(x+(r-.09)*Math.cos(a),z+(r-.09)*Math.sin(a),.81,.018,.07,ink,'paint',6);
    }
  }
  function channels(x,z,w,d,n,c,aerated=false){
    block(x,z,.35,w,d,.7);
    block(x,z,.71,w-.12,d-.12,.025,c,aerated?'foam':'liquid');
    for(let j=0;j<=n;j++)block(x+w*(j/n-.5),z,.76,.075,d,.18);
    for(const sign of [-1,1]){
      block(x,z+sign*d/2,.76,w,.085,.18);
      rail(x,z+sign*d/2,.84,w);
    }
    for(let i=0;i<n;i++){
      const u=x+w*((i+.5)/n-.5);
      line([[u,.15,z-d*.5-.18],[u,.91,z-d*.5-.18],[u,.91,z-d*.31],[u,.68,z-d*.31]],.045);
      if(aerated)for(let j=0;j<19;j++)post(u+.14*Math.sin(j*52),z+.31*d*Math.cos(j*7),.72,.023+.012*Math.cos(j),.04,0xd6f4df,'foam',6);
    }
    block(x,z+.17,.88,w+.24,.15,.06,steel,'steel');
  }
  function tank(x,z,r,h,dome){
    post(x,z,0,r+.13,.13,ink,'stone',64);
    post(x,z,.13,r,h,dome?0x427d80:0xa1bfca,'paint',64);
    for(let j=0;j<6;j++)rim(x,z,.17+j*h/5,r+.02,.045);
    if(dome){
      for(let j=0;j<13;j++)post(x,z,h+.13+j*.034,r*Math.sqrt(1-(j/13)**2),.04,steel,'steel',48);
    }else post(x,z,h+.13,r+.045,.09,concrete,'stone',64);
    post(x,z,h+(dome?.53:.22),.13,.15,brass,'paint');
    for(const s of [-1,1])block(x+.105*s,z+r+.06,h*.5+.22,.025,.025,h+.4,brass,'paint');
    for(let j=.18;j<h+.43;j+=.125)block(x,z+r+.06,j,.23,.032,.027,brass,'paint');
    line([[x+.38,h+.22,z+.08],[x+r+.17,h+.22,z+.08],[x+r+.17,.14,z+.08]],.052);
  }
  function hall(x,z,w,d,h){
    block(x,z,h/2,w,d,h,0x9babad);
    block(x,z,h*.7,w+.025,d+.025,h*.26,ink,'glass');
    for(let i=0;i<9;i++)block(x+w*(i/8-.5),z+d*.5,h*.5,.038,.07,h,concrete);
    block(x,z,h,w+.17,d+.17,.07,ink,'paint');
    for(let i=0;i<4;i++){
      const u=x+w*(i-1.5)/4.4;
      block(u,z,h+.058,w*.21,d*.8,.05,0x233f59,'glass');
      for(let j=-1;j<=1;j++)block(u,z+j*d*.2,h+.087,w*.21,.01,.005,steel);
    }
    block(x,z+d*.5+.05,.26,.34,.04,.52,ink);
  }
  function stone(x,z,y,r,seed){
    material('stone');
    const mesh=geometry();
    mesh.sphere([0,0,0],r,6);
    const data=mesh.finish();
    for(let i=0;i<data.length;i+=11){
      const [a,b,c]=data.subarray(i,i+3);
      const k=.94+.2*Math.sin(a*21+b*24+c*17+seed);
      g.vertex([x+a*k,y+b*k,z+c*k],data.subarray(i+3,i+6),[.78,.72,.6]);
    }
  }
  return {site,block,post,line,rim,rail,clarifier,channels,tank,hall,stone,finish:g.finish};
}
export const plans={
  waste:[[-4.8,.92,1.7],[-2.36,1.12,1.75],[.02,.95,-.98],[1.46,1.2,1.68],[4.41,.82,.8],[-3.83,2.35,-1.8]],
  supply:[[4.64,.86,-1.5],[1.63,1.12,-1.56],[1.36,1.,1.63],[-1.34,1.1,1.62],[-2.9,2.53,-1.57],[-4.79,1.3,1.3]]
};
export function works(type) {
  const kit=workshop(),{site,post,block,line,rim,channels,tank,clarifier,hall}=kit;
  // Layered section through the riverbank and operating deck.
  block(0,0,-.57,12.8,8,.38,ink);
  block(-1,0,-.22,10.8,8,.34,0x8b7566);
  block(-1,0,-.035,10.8,8,.08,0x879493);
  block(5.4,0,-.26,2,7.99,.24,0x124f68,'liquid');
  block(4.34,0,.01,.12,8,.16,concrete);
  for(let z=-3.6;z<4;z+=.44)block(4.34,z,.04,.14,.026,.13,ink);
  for(let j=0;j<3;j++){
    const z=[-3.42,.05,3.41][j];
    block(-1,z,.012,10.51,.53,.012,0x364954);
    for(let i=0;i<24;i++)block(-6.08+i*.44,z,.023,.22,.023,.006,0xf3daa2);
  }
  for(let i=0;i<27;i++){
    const x=-6.12+i*.38,z=i%2?3.84:-3.86,h=.29+.34*Math.sin(i*29)**2;
    post(x,z,0,.034,.27,ink,'stone',6);
    for(let j=0;j<3;j++)post(x,z,.18+j*h*.26,h*(.37-.085*j),h*.41,j===2?0x86ad7c:moss,'leaf',9);
  }
  if(type==='waste'){
    site(1);channels(-4.98,1.78,1.45,2.13,3,0x715849);
    for(let j=0;j<10;j++)block(-5.6+j*.14,1.33,.83,.047,.61,.1,steel,'steel');
    line([[-6.4,.34,2.4],[-5,.34,2.4],[-5,.34,3.01],[-2.36,.34,3.01],[-2.36,.34,2.66]],.13,sand,true);
    site(2);clarifier(-2.36,1.75,1.18,0x8e7357);
    line([[-1.37,.35,1.75],[-.9,.35,1.75],[-.9,.35,-.94]],.095,sand,true);
    site(3);channels(.02,-1.32,3.16,1.8,4,0x408e91,true);
    hall(.02,-2.73,3.06,.64,.89);
    for(let j=0;j<3;j++)line([[1.5,.38+j*.135,-1.2],[1.92,.38+j*.135,-1.2],[1.92,.38+j*.135,.92]],.058,teal,true);
    site(4);clarifier(1.46,1.68,1.32,0x278e97);
    line([[.42,.36,1.68],[-.18,.36,1.68],[-.18,.36,-.66]],.065,sand,true);
    site(5);channels(3.58,1.6,.98,2.1,2,blue);
    line([[2.6,.42,1.67],[3.21,.42,1.67]],.11,blue,true);
    line([[3.93,.37,.93],[5.14,.37,.93],[5.14,-.13,.93]],.14,blue,true);
    for(let i=1;i<=3;i++)rim(5.14,.93,-.135,.17+i*.16,.008,0x71bbbd,'liquid',.017);
    site(6);hall(3.09,-1.61,1.93,2.18,.94);tank(-5.07,-1.71,.91,1.66,true);tank(-2.83,-1.71,.91,1.66,true);
    line([[-2.36,.44,.85],[-2.36,.44,-1.45]],.082,sand,true);
    // Gas header and protected riser to the energy building.
    line([[-2.83,2.37,-2.84],[-2.83,2.37,-3.02],[-2.83,.23,-3.02],[2.94,.23,-3.02],[2.94,.23,-2.35]],.046,brass,true);
    for(let j=0;j<3;j++)post(2.46+j*.23,-2.17,.95,.074,.61,steel);
    line([[-5.07,2.37,-1.71],[-5.07,2.37,-2.84],[-2.83,2.37,-2.84]],.044,brass,true);
    line([[-2.83,2.37,-1.71],[-2.83,2.37,-2.84]],.044,brass,true);
  } else {
    site(1);channels(3.65,-1.61,.96,1.95,3,0x266d7b);
    line([[5.56,-.19,-1.47],[5.56,.49,-1.47],[2.44,.49,-1.47]],.14,blue,true);
    site(2);clarifier(1.63,-1.56,1.18,0x6d9d96);
    line([[1.63,.4,-.48],[1.63,.4,.8]],.12,blue,true);
    site(3);channels(1.62,1.63,3.47,2.15,5,blue);
    site(4);channels(-1.35,1.63,1.64,2.15,4,0x30a3b1);
    line([[.14,.41,1.71],[-1.34,.41,1.71],[-1.34,.41,-1.49],[-2.41,.41,-1.49]],.12,blue,true);
    site(5);tank(-2.9,-1.57,1.24,2.16,false);tank(-5.15,-1.62,.84,1.65,false);
    line([[-2.9,.29,-.58],[-2.9,.29,.87],[-4.82,.29,.87]],.14,blue,true);
    site(6);hall(-4.75,1.29,2.59,1.29,1.21);
    for(let i=0;i<3;i++){
      const x=-5.6+i*.83;
      post(x,2.44,0,.23,.65,teal,'paint');
      line([[x,.47,1.68],[x,.47,2.8],[x,.14,2.8]],.094,blue,true);
    }
    line([[-4,.14,2.8],[-6.4,.14,2.8]],.122,blue,true);
  }
  return kit.finish();
}

// Exploded reinforced pipe. The cage extends above the cut concrete so
// its circular ties and longitudinal bars remain inspectable.
export function casting(){
  const kit=workshop(),{site,rim,post,block}=kit;
  site(1);
  block(-3.45,0,-1.45,3.32,2.5,.19,ink);
  for(let i=0;i<54;i++){
    const a=i*2.4,r=.78*Math.sqrt(i/54);
    kit.stone(-4.14+r*Math.cos(a),.25+r*Math.sin(a),-.84-r*.49,.19+.09*Math.sin(i)**2,i);
  }
  site(2);
  // Cutaway rotary kiln, with a refractory lining, tyres and drive rollers.
  const axis=z=>[-2.64,.24-.12*z,z];
  const barrel=(a,b,r,c)=>kit.line([axis(a),axis(b)],r,c);
  barrel(-1.81,1.31,.54,0x506371);
  for(let i=0;i<8;i++)barrel(-1.55+i*.37,-1.53+i*.37,.553,ink);
  for(const z of [-1.11,.77]){
    barrel(z-.09,z+.09,.61,steel);
    block(-2.64,z,-.95,1.23,.54,.81,concrete);
    for(const sign of [-1,1])kit.line([[-2.64+sign*.45,-.42-.12*z,z-.14],[-2.64+sign*.45,-.42-.12*z,z+.14]],.21,steel);
  }
  barrel(1.31,1.38,.55,0xc06f37);
  barrel(1.38,1.39,.43,0xffb748);
  barrel(1.39,1.4,.35,0xd44f21);
  barrel(1.4,1.41,.27,ink);
  block(-2.64,-1.8,-.08,1.25,.48,2.52,0x6e888f);
  post(-2.64,-1.81,1.15,.36,.63,steel);
  rim(-2.64,-1.81,1.75,.4,.14,brass,'paint');
  kit.rail(-2.64,-1.42,1.17,1.43);
  block(-2.64,-1.55,1.14,1.51,.55,.08,ink);
  site(3);
  for(let i=0;i<24;i++){
    const a=i*tau/24;
    post(Math.cos(a)*1.26,Math.sin(a)*1.26,-.52,.026,2.62,0xb4794b,'steel',8);
  }
  for(let i=0;i<11;i++)rim(0,0,-.46+i*.238,1.31,.036,steel,'steel',.031);
  site(4);rim(0,0,-.67,1.49,1.7,concrete,'stone',.46);
  rim(0,0,-1.51,1.58,.28,0x9badb0,'stone',.55);
  rim(0,0,-1.65,1.56,.055,ink,'paint',.12);
  return kit.finish();
}
