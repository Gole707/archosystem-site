// The plant meshes encode station and finish in the group slot. Keep the
// existing vertex format so scene switches retain the same GPU buffer.
export const finish={stone:0,steel:1,liquid:2,paint:3,foam:4,glass:5,leaf:6};
export const groupCode=(station,kind)=>300+10*station+finish[kind];

export const lightSpace=`
uniform vec4 daylight;
vec3 sunSpace(vec3 p){
  if(daylight.w>0.){
    vec3 axis=daylight.xyz;
    vec3 right=normalize(cross(axis,abs(axis.y)>.97?vec3(0,0,1):vec3(0,1,0)));
    return vec3(dot(right,p),dot(cross(axis,right),p),-dot(axis,p))/8.;
  }
  return vec3((p.x+.67*p.y)/9.,(p.z-.46*p.y)/8.,-p.y/6.);
}`;

export const surface=`
in vec3 world;
flat in int kind;
uniform highp sampler2DShadow shade;
uniform bool baking;
${lightSpace}
float noise3(vec3 p){
  p=fract(p*.1031);
  p+=dot(p,p.yxz+33.33);
  return fract((p.x+p.y)*p.z);
}
vec3 illuminate(vec3 n,vec3 pigment){
  vec3 s=sunSpace(world)*.5+.5;
  vec2 grad=vec2(dFdx(s.z),dFdy(s.z));
  s.z-=.0018+min(.008,length(grad)*.48);
  float lit=0.;
  if(daylight.w>0.)lit=texture(shade,s);
  else for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++)
    lit+=texture(shade,s+vec3(vec2(i,j)/1536.,0.))/9.;
  vec3 key=normalize(rotate(daylight.w>0.?daylight.xyz:vec3(-.67,1.,.46)));
  float noon=daylight.w>0.?smoothstep(-.08,.35,daylight.y):1.;
  if(daylight.w>0.)lit*=smoothstep(0.,.12,daylight.y);
  float t=6.283185*clock;
  float speck=noise3(floor(world*128.))-.5;
  if(kind==2 || kind==4){
    vec2 uv=world.xz;
    float warp=sin(uv.x*6.+uv.y*3.+t)+.42*cos(uv.x*11.-uv.y*7.-t);
    float a=uv.x*7.+uv.y*46.+2.7*warp+t;
    float b=uv.x*19.-uv.y*71.+warp-t*2.;
    float wave=.55*sin(a)+.33*sin(b)+.12*cos(b*2.3+4.*warp);
    float shimmer=smoothstep(.55,1.,wave)*(.45+.55*cos(uv.x*3.+uv.y*5.));
    pigment+=vec3(.26,.36,.39)*shimmer;
    if(kind==4)pigment=mix(pigment,vec3(.89,.96,.92),smoothstep(.37,1.2,wave*.72+speck));
    n=normalize(n+rotate(vec3(.056*cos(a),0.,wave*.105)));
    pigment+=vec3(.012,.036,.043)*wave;
  }
  if(kind==0)pigment+=speck*.04;
  float diffuse=max(0.,dot(n,key));
  float sky=clamp(dot(n,rotate(vec3(0.,1.,0.)))*.5+.5,0.,1.);
  vec3 ambient=mix(vec3(.18,.23,.29),vec3(.53,.63,.74),sky);
  vec3 c=pigment*(ambient+vec3(.74,.61,.43)*diffuse*lit);
  vec3 r=reflect(vec3(0,0,-1),n);
  float elevation=dot(r,rotate(vec3(0.,1.,0.)));
  float stripe=smoothstep(.62,.99,cos(8.*elevation+1.5*r.x));
  float rim=pow(1.-abs(n.z),3.);
  float gloss=kind==0||kind==6?.035:kind==3?.15:kind==2?.24:.44;
  c+=gloss*(vec3(.4,.68,.88)*(.23*stripe+.67*rim)+
    vec3(1.,.91,.71)*pow(max(0.,dot(r,key)),50.)*lit);
  if(kind==1)c+=vec3(.22,.23,.25)*stripe;
  if(kind==5)c=mix(c,vec3(.21,.48,.61),.42*sky+.21*stripe);
  if(selected>0. && tag.x>0.)c*=abs(selected-tag.x)<.1?1.09:.76;
  if(daylight.w>0.){
    c*=mix(vec3(.23,.37,.63),vec3(1.),noon);
    c+=vec3(.5,.16,.03)*lit*diffuse*(1.-noon);
  }
  return c;
}`;

// Static sun depth atlas. Rebuild on geometry or daylight changes. Flow and water
// highlights are shading effects, so they never invalidate the shadow map.
export function sunMap(gl,u) {
  const map=gl.createTexture(), fb=gl.createFramebuffer(), target=gl.TEXTURE_2D;
  gl.bindTexture(target,map);
  // A complete sampler is required even when the shader skips shadows.
  gl.texImage2D(target,0,gl.DEPTH_COMPONENT24,1,1,0,gl.DEPTH_COMPONENT,gl.UNSIGNED_INT,null);
  let allocated=0;
  for(const key of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(target,key,gl.LINEAR);
  for(const key of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(target,key,gl.CLAMP_TO_EDGE);
  gl.texParameteri(target,gl.TEXTURE_COMPARE_MODE,gl.COMPARE_REF_TO_TEXTURE);
  gl.bindFramebuffer(gl.FRAMEBUFFER,fb);
  gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,target,map,0);
  gl.drawBuffers([gl.NONE]);
  gl.readBuffer(gl.NONE);
  gl.bindFramebuffer(gl.FRAMEBUFFER,null);
  return (count,size=1536)=>{
    if(allocated!==size){
      gl.texImage2D(target,0,gl.DEPTH_COMPONENT24,size,size,0,gl.DEPTH_COMPONENT,gl.UNSIGNED_INT,null);
      allocated=size;
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER,fb);
    gl.bindTexture(target,null);
    gl.viewport(0,0,size,size);
    gl.clear(gl.DEPTH_BUFFER_BIT);
    gl.uniform1i(u.baking,1);
    gl.drawArrays(gl.TRIANGLES,0,count);
    gl.uniform1i(u.baking,0);
    gl.bindFramebuffer(gl.FRAMEBUFFER,null);
    gl.bindTexture(target,map);
  };
}
