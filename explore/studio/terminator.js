// Orthographic projection shared with geography.surfacePoint. Atmospheric
// color and ocean glint are visual cues. Only solar geometry enters the model.
const vertex=`#version 300 es
uniform float magnification;
out vec2 p;
void main(){
  vec2 v=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);
  gl_Position=vec4(v,0.,1.);
  p=v/(.915*magnification);
}`;
const fragment=`#version 300 es
precision highp float;
in vec2 p;
out vec4 pixel;
uniform sampler2D land,veil;
uniform vec2 eye;
uniform vec3 sun;
uniform float grid,magnification;
const float PI=3.14159265;
vec3 world(vec3 n){
  vec2 c=cos(eye),s=sin(eye);
  vec3 g=vec3(n.x,c.y*n.y+s.y*n.z,-s.y*n.y+c.y*n.z);
  return vec3(c.x*g.x+s.x*g.z,g.y,-s.x*g.x+c.x*g.z);
}
float line(float x,float w){
  return 1.-smoothstep(0.,w,abs(x));
}
void main(){
  float r=length(p);
  vec3 n=vec3(p,sqrt(max(0.,1.-r*r)));
  vec3 g=world(n);
  float mu=dot(g,sun);
  float haze=smoothstep(-.32,.34,mu);
  vec3 blue=vec3(.11,.52,1.);
  vec3 peach=vec3(1.,.52,.22);
  float edge=max(0.,r-1.);
  if(r>1.){
    float opacity=(.61*exp(-edge*135.)+.21*exp(-edge*38.))*(.19+.81*haze);
    pixel=vec4(mix(blue,peach,line(mu,.19)),opacity*(1.-smoothstep(.06,.09,edge)));
    return;
  }
  vec2 ll=vec2(atan(g.x,g.z),asin(clamp(g.y,-1.,1.)));
  vec2 uv=ll/vec2(2.*PI,PI)+.5;
  vec3 base=texture(land,uv).rgb;
  float water=smoothstep(.025,.16,base.b-base.r);
  float regional=smoothstep(1.,4.,magnification);
  float clouds=texture(veil,uv).a*(1.-.75*regional);
  // Project a short distance sunward on the sphere. Keep the lookup
  // continuous across the date line and soften the low-angle shadow.
  vec3 high=normalize(g+sun*(.005/max(.24,mu)));
  vec2 upwind=vec2(atan(high.x,high.z),asin(clamp(high.y,-1.,1.)))/vec2(2.*PI,PI)+.5;
  float shadow=texture(veil,upwind).a*(1.-.75*regional);
  float silver=max(0.,clouds-shadow);
  base=mix(base,vec3(.008,.125,.265)+base*.73,water*.78);
  base=mix(base*(1.-.52*shadow),vec3(.92,.955,1.)+silver*.24,clouds*.85);
  float noon=smoothstep(-.075,.14,mu);
  float day=sqrt(max(0.,mu));
  vec3 night=vec3(.006,.017,.042)+base*vec3(.11,.18,.26);
  vec3 c=mix(night,base*(.32+.87*day),noon);
  float glint=max(0.,dot(world(reflect(vec3(0,0,-1),n)),sun));
  c+=vec3(1.,.85,.6)*water*(1.-clouds)*(.18*pow(glint,18.)+.53*pow(glint,110.))*noon;
  float air=pow(1.-n.z,1.7)*haze;
  c=mix(c,vec3(.19,.54,.94),air*.49);
  c+=vec3(.34,.64,.92)*pow(glint,6.)*.13*water*noon;
  c+=peach*.42*line(mu-.04,.16)*(.25+clouds);
  c+=blue*pow(1.-n.z,3.)*(.2+.8*haze);
  c+=mix(blue,peach,line(mu,.22))*line(1.-r,.016)*(.14+.49*haze);
  if(grid>.5){
    vec2 d=abs(fract(ll*6./PI+.5)-.5);
    vec2 width=clamp(fwidth(ll)*6./PI,.006,.045);
    float lines=max(line(d.x,width.x)*cos(ll.y),line(d.y,width.y));
    c=mix(c,vec3(.6,.88,.94),lines*.32);
    c=mix(c,vec3(1.,.76,.42),.9*line(mu,clamp(fwidth(mu)*1.65,.004,.015)));
  }
  // Orthographic radial distance on a spherical Earth of mean radius 6371 km.
  float km=asin(min(1.,r))*6371.;
  float rings=min(abs(km-500.),abs(km-1000.));
  c=mix(c,vec3(.92,.86,.62),regional*.68*line(rings,max(2.,fwidth(km)*1.4)));
  pixel=vec4(c,1.);
}`;

export async function earthRenderer(canvas){
  const gl=canvas.getContext('webgl2',{alpha:true,premultipliedAlpha:false,antialias:false,depth:false});
  if(!gl)throw Error('WebGL unavailable');
  const program=gl.createProgram();
  for(const [kind,source] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]){
    const shader=gl.createShader(kind);
    gl.shaderSource(shader,source);
    gl.compileShader(shader);
    if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader));
    gl.attachShader(program,shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
  gl.useProgram(program);
  const uniform=name=>gl.getUniformLocation(program,name);
  await Promise.all(['earth-day.jpg','earth-clouds.png'].map(async(file,i)=>{
    const img=new Image();
    img.src=new URL('../../assets/'+file,import.meta.url);
    await img.decode();
    gl.activeTexture(gl.TEXTURE0+i);
    gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,img);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
    gl.uniform1i(uniform(i?'veil':'land'),i);
  }));
  const eye=uniform('eye'),sun=uniform('sun'),grid=uniform('grid');
  return ({longitude,latitude},hour,declination,lines,moving,scale=1)=>{
    const size=Math.min(moving?640:1440,Math.round(canvas.clientWidth*devicePixelRatio));
    if(!size)return;
    if(canvas.width!==size||canvas.height!==size){
      canvas.width=canvas.height=size;
      gl.viewport(0,0,size,size);
    }
    const r=Math.PI/180,l=(12-hour)*15*r,d=declination*r;
    gl.uniform2f(eye,longitude*r,latitude*r);
    gl.uniform3f(sun,Math.sin(l)*Math.cos(d),Math.sin(d),Math.cos(l)*Math.cos(d));
    gl.uniform1f(uniform("magnification"),scale);
    gl.uniform1f(grid,Number(lines));
    gl.drawArrays(gl.TRIANGLES,0,3);
    canvas.dataset.draws=String(Number(canvas.dataset.draws||0)+1);
  };
}
