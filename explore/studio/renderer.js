import {optics} from './optics.js';
import {playback} from './playback.js';
import {lightSpace,surface,sunMap} from './finish.js';
// Orthographic camera keeps distances comparable as the model rotates.
const vertex = travel => `#version 300 es
${travel?'#define TRAVEL':''}
layout(location=0) in vec3 pos;
layout(location=1) in vec3 normal;
layout(location=2) in vec3 tint;
layout(location=3) in vec2 meta;
uniform vec2 angles, scaleXY;
uniform vec3 center;
uniform float volume,clock;
uniform vec3 weather,coverage;
uniform float vehicle,axial[29];
uniform int inspected;
uniform bool coloured;
out vec3 N,base;
#ifdef TRAVEL
out vec3 light;
#endif
out vec2 tag;
out vec3 world;
flat out int kind;
uniform bool baking;
${lightSpace}
vec3 rotate(vec3 p) {
  vec2 c=cos(angles),s=sin(angles);
  float z=p.z*c.x-p.x*s.x;
  return vec3(p.x*c.x+p.z*s.x,p.y*c.y-z*s.y,p.y*s.y+z*c.y);
}
void main(){
  vec3 local=pos,norm=normal;
  if(meta.x==511.){
    float a=6.2831853*clock;
    mat2 spin=mat2(cos(a),sin(a),-sin(a),cos(a));
    local.xy=spin*local.xy;norm.xy=spin*norm.xy;
  }
  float id=meta.x;
  if(id==522.)local.y*=volume;
  if(id==562.)local.y=(local.y+2.32)*volume-2.32;
  if(id==503.)local.x=1.36+(local.x-1.36)*volume;
  if(id==9. || id==10.) local.y=(local.y+.46)*volume-.46;
  if(id==11.) local.y=(local.y+.72)*volume-.72;
  if(id>=14. && id<300.) {
    float seed=id-14.;
    local.y+=.47+3.28*fract(seed*.37743-clock*2.);
    if(seed>=weather.x*260.)local.y=-100.;
  }
  if(id==13. && weather.z<.5)local.y=-100.;
  if(id>=600.)local.x+=vehicle;
  vec3 p=rotate(local-center);
  gl_Position=vec4(p.xy*scaleXY,-p.z*.04,1.);
  N=rotate(norm); base=tint; tag=meta;
  if(id==9. || id==10.)tag=vec2(id-6.,0.);
  if(id==11.)tag=vec2(3.,0.);
  if(id==12.) {
    // Negative phase keeps the pumped outlet independent of surface runoff.
    tag=vec2(3.,-tag.y);
    if(weather.y<.5){base=vec3(.22,.31,.35); tag.y=0.;}
  }
  if(id==13.)tag.x=4.;
  if(id>=14.)tag.x=0.;
  world=local;
#ifdef TRAVEL
  float day=max(0.,dot(normal,normalize(vec3(-.67,1.,.46))));
  light=vec3(day,normal.y,pow(1.-abs(N.z),3.));
#endif
  kind=id==9.||id==10.||id==11.?2:meta.y!=0.?3:0;
  if(id<300. && baking)gl_Position=id>=9.?vec4(2.,2.,2.,1.):vec4(sunSpace(pos),1.);
  if(id>=300.) {
    tag.x=floor((id-300.)/10.);
    kind=int(mod(id,10.));
    if(id==511.)tag.x=2.;
    if(id==562.){
      tag.x=2.;
      if(volume<.00001)gl_Position=vec4(2.,2.,2.,1.);
    }
    if(id==573.||id==583.||id==593.){
      int path=int((id-573.)/10.);
      tag.x=float(path+1);
      if(coverage[path]<.00001){base=vec3(.32,.39,.45);tag.y=0.;}
    }
    if(id==522.){
      tag.x=4.;
      if(volume<.00001)gl_Position=vec4(2.,2.,2.,1.);
    }
    if(id==533.||id==543.||id==553.){
      int branch=int((id-533.)/10.);
      tag.x=float(branch+1);
      float ratio=coverage[branch];
      if(ratio<.99999)base=mix(vec3(.94,.43,.15),vec3(1.,.78,.32),ratio);
      if(ratio<.00001){base=vec3(.34,.41,.47);tag.y=0.;}
    }
    if(baking)gl_Position=(id==511.||id==522.||id==562.||id>=600.)?vec4(2.,2.,2.,1.):vec4(sunSpace(pos),1.);
    if(id>=400. && id<429.){
      int member=int(id)-400;
      float f=axial[member];
      kind=3;
      if(coloured){
        vec3 dye=f<0.?vec3(1.,.39,.16):vec3(.08,.88,.95);
        base=abs(f)<.0001?vec3(.46,.55,.6):dye*(.67+.33*min(1.,abs(f)/120.));
      }
      if(inspected==member+1)base=mix(base,vec3(1.,.92,.52),.79);
    }
  }
}`;
// During travel the vehicle and stressed members change on every frame.
// Use a single hardware-filtered depth lookup and interpolate sun lighting.
const travelFragment=`#version 300 es
precision highp float;
in vec3 world,base,light,N;
in vec2 tag;
uniform float selected;
uniform highp sampler2D studio;
flat in int kind;
uniform highp sampler2DShadow shade;
uniform float clock;
uniform bool baking;
out vec4 pixel;
${lightSpace}
void main(){
  if(baking){pixel=vec4(1.);return;}
  vec3 s=sunSpace(world)*.5+.5;
  float lit=texture(shade,s-vec3(0.,0.,.003));
  vec3 rgb=base*(vec3(.36,.43,.51)+light.y*.18+vec3(.74,.61,.43)*light.x*lit);
  if(kind==2){
    float t=6.283185*clock;
    float ripple=sin(world.z*46.+world.x*7.+t+3.*sin(world.x*6.+world.z*3.+t));
    rgb+=vec3(.03,.07,.09)*ripple;
  }
  if(kind==1){
    vec3 box=textureLod(studio,N.xy*.5+.5,2.).rgb;
    rgb=mix(rgb,base*box*3.4,.53);
  }
  if(selected>0.&&tag.x>0.)rgb*=abs(selected-tag.x)<.1?1.15:.82;
  pixel=vec4(rgb+light.z*vec3(.045,.09,.12),1.);
}`;
const fragment = plant => `#version 300 es
precision highp float;
in vec3 N,base;
in vec2 tag;
uniform float clock,selected,feed;
layout(location=0) out vec4 pixel;
${plant?`uniform vec2 angles;
vec3 rotate(vec3 p) {
  vec2 c=cos(angles),s=sin(angles);
  float z=p.z*c.x-p.x*s.x;
  return vec3(p.x*c.x+p.z*s.x,p.y*c.y-z*s.y,p.y*s.y+z*c.y);
}
layout(location=1) out vec4 motion;
uniform bool caching;
${surface}` : ''}
void main(){
${plant?`
  motion=vec4(0);
  if(baking||depthOnly){pixel=vec4(1);return;}
  vec3 c=illuminate(normalize(N),base);
` : `  vec3 n=normalize(N), light=normalize(vec3(-.55,.84,.56));
  float spec=pow(max(dot(n,normalize(light+vec3(0,0,1))),0.),36.);
  float rim=pow(1.-abs(n.z),3.);
  vec3 c=base*(.48+.62*max(dot(n,light),0.)+.11*n.y)+spec*.36+rim*vec3(.08,.16,.19);
  if(selected>0. && tag.x>0.) c*=abs(selected-tag.x)<.1?1.2:.67;
`}
  float speed=tag.y<0.?1.:feed;
${plant?`  if(caching){
    bool pipe=tag.y>0.;
    if(pipe || kind==2 || kind==4) {
      float a=pipe?6.283185*tag.y:world.z*42.+world.x*7.+3.*sin(world.x*9.+world.z*4.);
      motion=vec4(.5+.5*cos(a),.5+.5*sin(a),pipe?1.:kind==4?.65:.27,1.);
    }
  }
  else` : ''}
  if(tag.y!=0. && speed==0.) c=vec3(.24,.29,.32);
  else if(tag.y!=0.) c+=vec3(.55,.85,.95)*smoothstep(.78,1.,cos(6.283*(abs(tag.y)-clock*speed)));
  pixel=vec4(c,1.);
}`;

export function renderer(canvas, onError) {
  const gl = canvas.getContext('webgl2',{alpha:true,antialias:true,powerPreference:'low-power'});
  if (!gl) throw Error('WebGL 2 unavailable');
  // Compile the lightweight playback variants on first use.
  const variants=new Map();
  function compile(plant) {
    const program = gl.createProgram();
    for (const [type,src] of [[gl.VERTEX_SHADER,vertex(plant==='travel')],
                             [gl.FRAGMENT_SHADER,plant==='travel'?travelFragment:fragment(plant)]]) {
      const shader = gl.createShader(type);
      gl.shaderSource(shader,src);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader,gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(shader));
      gl.attachShader(program,shader);
      gl.deleteShader(shader);
    }
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program,gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program));
    const u = Object.fromEntries(['studio','relief','depthOnly','plate','detail','daylight','scaleXY','angles','center','clock','selected','volume','feed','weather','coverage','baking','caching','vehicle','axial[0]','inspected','coloured'].map(k=>[k,gl.getUniformLocation(program,k)]));
    if(plant==='travel'){
      gl.useProgram(program);
      gl.uniform1i(u.studio,4);
    }
    variants.set(plant,{program,u});
  }
  let program,u,bake,traffic,depth,plate=false;
  function activate(key){
    if(!variants.has(key))compile(key);
    ({program,u}=variants.get(key));
    gl.useProgram(program);
  }
  function vehicle(position,forces,coloured,inspected){
    gl.uniform1f(u.vehicle,position);
    gl.uniform1fv(u['axial[0]'],forces);
    gl.uniform1i(u.inspected,inspected+1);
    gl.uniform1i(u.coloured,Number(coloured));
  }
  gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
  for(let i=0;i<4;i++) {
    gl.vertexAttribPointer(i,i===3?2:3,gl.FLOAT,false,44,i*12);
    gl.enableVertexAttribArray(i);
  }
  gl.enable(gl.DEPTH_TEST);
  let coverage=[1,1,1],weather=[0,0,0], feed=1, volume=.425, pins=[], dirty=true;
  let count=0, span, pitch, yaw, zoom, target, focus, selection, moving=false, visible=false;
  const caches=new Map();
  let rotor=false,staticCount,facility=false,ready=false,dynamic=false;
  let pendingSun=null,solar=false;
  let request=0, last=0, phase=0, lost=false;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  function paint(now) {
    request=0;
    if (!visible || document.hidden || lost || !count || !program) return;
    const elapsed=Math.min(200,now-last);
    const tween = !reduce.matches && focus.some((v,i)=>Math.abs(v-target[i])>.002);
    if (moving || tween) schedule();
    if (moving && !tween && elapsed<29) return;
    last=now;
    if (moving) phase=(phase+elapsed*.00065)%1;
    focus = target.map((v,i)=>reduce.matches || !tween ? v : focus[i]+(v-focus[i])*(1-Math.exp(-elapsed/118)));
    if(pendingSun){
      gl.uniform4fv(u.daylight,[...pendingSun,1]);
      bake(count,640);
      pendingSun=null;
    }
    const aspect=canvas.width/canvas.height;
    const k=zoom*focus[3]/Math.max(span[0],span[1]*aspect);
    if (dirty || tween) {
      ready=false;
      for (const {element,point} of pins) {
        const [x,y,z]=point.map((v,i)=>v-focus[i]);
        const u=x*Math.cos(yaw)+z*Math.sin(yaw);
        const v=y*Math.cos(pitch)-(z*Math.cos(yaw)-x*Math.sin(yaw))*Math.sin(pitch);
        const left=50+50*u*k,top=50-50*v*k*aspect;
        element.hidden=left<0||left>100||top<0||top>100;
        element.style.left='clamp(16px, '+left+'%, 100% - 16px)';
        element.style.top='clamp(16px, '+top+'%, 100% - 16px)';
      }
      dirty=tween;
    }
    // Reuse the interpolated travel shader during orbit. Keep dynamic sun,
    // inspection colours, motion cache and illustration on their own paths.
    const orbit=!moving&&!dynamic&&!solar&&!plate&&(drag||settle||tween);
    if(orbit)activate('travel');
    const cacheable=facility&&!dynamic&&moving;
    if(cacheable&&!caches.has(rotor))caches.set(rotor,playback(gl,program,rotor));
    const cache=caches.get(rotor);
    const reuse=cacheable&&cache&&!tween;
    if(!reuse||!ready){
      ready=!!reuse&&cache.begin(canvas.width,canvas.height);
      gl.uniform1i(u.caching,Number(ready));
      gl.uniform1f(u.volume,volume);
      gl.uniform1f(u.feed,feed);
      gl.uniform3f(u.weather,...weather);
      gl.uniform3f(u.coverage,...coverage);
      gl.viewport(0,0,canvas.width,canvas.height);
      gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
      gl.uniform2f(u.scaleXY,k,k*aspect);
      gl.uniform2f(u.angles,yaw,pitch);
      gl.uniform3f(u.center,...focus.slice(0,3));
      gl.uniform1f(u.clock,phase);
      gl.uniform1f(u.selected,selection);
      const detail=!moving&&!tween&&!drag&&!settle;
      gl.uniform1i(u.detail,Number(detail));
      gl.uniform1i(u.plate,Number(plate));
      if(detail)depth(count,canvas.width,canvas.height);
      gl.drawArrays(gl.TRIANGLES,0,ready?staticCount:count);
    }
    if(ready){
      cache.display(phase);
      if(rotor){
        gl.uniform1i(u.caching,0);
        gl.uniform1f(u.clock,phase);
        gl.drawArrays(gl.TRIANGLES,staticCount,count-staticCount);
      }
    }
    if(orbit)activate(true);
    canvas.dataset.frame=String(Number(canvas.dataset.frame||0)+1);
  }
  function schedule() {
    if (!request && visible && !document.hidden && !lost) request=requestAnimationFrame(paint);
  }
  let cssW,cssH;
  function resize() {
    const w=canvas.clientWidth,h=canvas.clientHeight;
    if (!w || !h) return;
    cssW=w;cssH=h;
    dirty=true;
    const d=Math.min(devicePixelRatio,1.75,(moving?(dynamic?640:rotor?720:facility?880:640):1600)/Math.max(w,h));
    const width=Math.round(w*d),height=Math.round(h*d);
    if(canvas.width!==width)canvas.width=width;
    if(canvas.height!==height)canvas.height=height;
    schedule();
  }
  new ResizeObserver(()=>{
    if(canvas.clientWidth!==cssW||canvas.clientHeight!==cssH)resize();
  }).observe(canvas);
  new IntersectionObserver(([e])=>{visible=e.isIntersecting; schedule()}).observe(canvas);
  document.addEventListener('visibilitychange',schedule);
  canvas.addEventListener('webglcontextlost',()=>{lost=true; onError()});
  const clamp = (x,min,max)=>Math.max(min,Math.min(max,x));
  // Skip the camera depth pass for a stream of orbit or zoom inputs. A
  // single refinement follows the last input, including keyboard rotation.
  let settle=0;
  function adjust(x,y,z=1) {
    clearTimeout(settle);
    settle=setTimeout(()=>{settle=0;schedule()},180);
    dirty=true;
    yaw+=x;
    pitch=clamp(pitch+y,-1.48,1.48);
    zoom=clamp(zoom*z,.6,2.4);
    schedule();
  }
  let drag;
  canvas.onpointerdown=e=>{
    if (!e.isPrimary || e.button!==0) return;
    canvas.setPointerCapture(e.pointerId);
    drag=e;
  };
  canvas.onpointermove=e=>{
    if (drag?.pointerId!==e.pointerId) return;
    adjust((e.clientX-drag.clientX)*.009,(e.clientY-drag.clientY)*.009);
    drag=e;
  };
  canvas.onlostpointercapture=()=>{drag=null;schedule()};
  canvas.onkeydown=e=>{
    const d={ArrowLeft:[-.15,0],ArrowRight:[.15,0],ArrowUp:[0,-.12],ArrowDown:[0,.12],'+':[0,0,1.15],'-':[0,0,.87]}[e.key];
    if (d) {e.preventDefault();adjust(...d)}
  };
  function reset() {
    dirty=true;
    yaw=span[2];pitch=span[3];zoom=1;
    schedule();
  }
  return {
    load(mesh,view,sun=false,light=null,turn=false) {
      clearTimeout(settle);
      settle=0;
      gl.bufferData(gl.ARRAY_BUFFER,mesh,gl.STATIC_DRAW);
      count=mesh.length/11;
      staticCount=count;
      if(turn)while(staticCount&&mesh[(staticCount-1)*11+9]===511)staticCount--;
      pendingSun=null;
      solar=!!light;facility=sun;dynamic=false;rotor=turn;
      activate(true);
      depth??=optics(gl,u,()=>{dirty=true;schedule()});
      gl.uniform4fv(u.daylight,light?[...light,1]:[0,0,0,0]);
      bake??=sunMap(gl,u);
      bake(count,light?640:1536);
      if(!sun&&moving&&!plate)activate(false);
      span=view;
      selection=0;
      target=focus=[0,0,0,1];
      reset();
      resize();
    },
    sunlight(direction) {
      pendingSun=direction;
      dirty=true;
      schedule();
    },
    crossing(position,forces,coloured,inspected) {
      dynamic=true;
      traffic=[position,forces,coloured,inspected];
      vehicle(...traffic);
      schedule();
    },
    focus(id,point) {dirty=true;selection=id;target=point; schedule()},
    illustration(value){
      plate=value;
      if(moving&&!facility)activate(plate);
      dirty=true;schedule();
    },
    play(value) {
      if(moving===value)return;
      moving=value;
      if(!facility && program)activate(!moving||plate);
      if(dynamic){
        activate(moving?'travel':true);
        vehicle(...traffic);
      }
      resize();
    },
    distribution(fraction,ratios){
      volume=fraction;coverage=ratios;
      dirty=true;schedule();
    },
    weather(intensity,pumping,spill) {weather=[intensity,Number(pumping),Number(spill)];schedule()},
    feed(rate) {feed=rate;schedule()},
    pose() {return {yaw,pitch,zoom,selection,target}},
    resume(pose) {({yaw,pitch,zoom,selection,target}=pose);focus=target;dirty=true;schedule()},
    level(value) {volume=value; schedule()},
    markers(items) {pins=items;dirty=true;schedule()},
    adjust,reset
  };
}
