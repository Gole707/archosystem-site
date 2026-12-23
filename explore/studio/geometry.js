// Positions in local model space, Y up. Build a single interleaved triangle list.
const tau = 2 * Math.PI;
const add = (a,b) => a.map((v,i) => v+b[i]);
const scale = (a,s) => a.map(v => v*s);
const cross = ([x,y,z],[u,v,w]) => [y*w-z*v,z*u-x*w,x*v-y*u];
const unit = a => scale(a,1/Math.hypot(...a));
export const color = hex => [16,8,0].map(n => ((hex >> n) & 255)/255);

export function geometry() {
  let buffer = new Float32Array(65536), cursor=0;
  let group = 0;
  function vertex(p,n,c,t=0) {
    if (cursor+11 > buffer.length) {
      const next=new Float32Array(buffer.length*2);
      next.set(buffer);
      buffer=next;
    }
    for (let i=0;i<3;i++) buffer[cursor++]=p[i];
    for (let i=0;i<3;i++) buffer[cursor++]=n[i];
    for (let i=0;i<3;i++) buffer[cursor++]=c[i];
    buffer[cursor++]=group;
    buffer[cursor++]=t;
  }
  function quad(a,b,c,d,normal,tint) {
    for (const p of [a,b,c,a,c,d]) vertex(p,normal,tint);
  }
  function box(center,size,hex,angle=0) {
    const c=Math.cos(angle),s=Math.sin(angle);
    const turn=([x,y,z])=>[x*c-y*s,x*s+y*c,z];
    for (let i=0;i<3;i++) for (const sign of [-1,1]) {
      const normal = [0,0,0];
      normal[i] = sign;
      const corner = (a,b) => add(center,turn(size.map((v,j)=>v*.5*(i===j?sign:(i+1)%3===j?a:b))));
      quad(corner(-1,-1),corner(1,-1),corner(1,1),corner(-1,1),turn(normal),color(hex));
    }
  }
  function tube(a,b,r,hex,segments=20,flow=0) {
    const axis = unit(add(b,scale(a,-1)));
    const u = unit(cross(axis,Math.abs(axis[1])>.9 ? [1,0,0] : [0,1,0]));
    const v = cross(axis,u), tint = color(hex);
    const normal = t => add(scale(u,Math.cos(t)),scale(v,Math.sin(t)));
    for (let i=0;i<segments;i++) {
      const n = normal(tau*i/segments), m = normal(tau*(i+1)/segments);
      const p = add(a,scale(n,r)), q = add(a,scale(m,r));
      const s = add(b,scale(n,r)), t = add(b,scale(m,r));
      for (const [point,norm,dist] of [[p,n,0],[q,m,0],[s,n,1],[s,n,1],[q,m,0],[t,m,1]])
        vertex(point,norm,tint,flow ? .01+dist*flow : 0);
      for (const point of [a,p,q]) vertex(point,scale(axis,-1),tint);
      for (const point of [b,s,t]) vertex(point,axis,tint);
    }
  }
  function sphere(center,r,hex,steps=24) {
    const tint = color(hex);
    const points=[];
    for(let i=0;i<=steps;i++) for(let j=0;j<=steps;j++) {
      const a = tau*i/steps, b = Math.PI*(j/steps-.5);
      const n = [Math.cos(a)*Math.cos(b),Math.sin(b),Math.sin(a)*Math.cos(b)];
      points.push([add(center,scale(n,r)),n]);
    }
    const at=(i,j)=>{
      const [p,n]=points[i*(steps+1)+j];
      vertex(p,n,tint);
    };
    for (let i=0;i<steps;i++) for (let j=0;j<steps;j++) {
      at(i,j); at(i+1,j); at(i,j+1);
      at(i+1,j); at(i+1,j+1); at(i,j+1);
    }
  }
  function ring(y,inner,outer,height,hex,x=0,z=0) {
    const tint=color(hex), steps=64;
    const at=(a,r,h)=>[x+Math.cos(a)*r,y+h,z+Math.sin(a)*r];
    for(let i=0;i<steps;i++) {
      const a=tau*i/steps,b=tau*(i+1)/steps;
      for(const sign of [-1,1]) {
        const h=sign*height/2,r=sign>0?outer:inner;
        quad(at(a,inner,h),at(b,inner,h),at(b,outer,h),at(a,outer,h),[0,sign,0],tint);
        quad(at(a,r,h),at(b,r,h),at(b,r,-h),at(a,r,-h),[sign*Math.cos((a+b)/2),0,sign*Math.sin((a+b)/2)],tint);
      }
    }
  }
  return {vertex,box,tube,sphere,ring,group:id => group=id,finish:() => buffer.slice(0,cursor)};
}
