// The plant meshes encode station and finish in the group slot. Keep the
// existing vertex format so scene switches retain the same GPU buffer.
export const finish={stone:0,steel:1,liquid:2,paint:3,foam:4,glass:5,leaf:6,cell:7};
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
uniform bool depthOnly,detail,plate;
uniform highp sampler2D studio,relief;
vec3 illuminate(vec3 n,vec3 pigment){
  vec3 s=sunSpace(world)*.5+.5;
  vec2 grad=vec2(dFdx(s.z),dFdy(s.z));
  s.z-=.0018+min(.008,length(grad)*.48);
  float lit=0.;
  if(daylight.w>0.||!detail)lit=texture(shade,s);
  else for(int i=-1;i<=1;i+=2)for(int j=-1;j<=1;j+=2)
    lit+=texture(shade,s+vec3(vec2(i,j)*.72/1536.,0.))*.25;
  vec3 key=normalize(rotate(daylight.w>0.?daylight.xyz:vec3(-.67,1.,.46)));
  float noon=daylight.w>0.?smoothstep(-.08,.35,daylight.y):1.;
  if(daylight.w>0.)lit*=smoothstep(0.,.12,daylight.y);
  // Screen depth is linear in this orthographic projection (50 units per depth range).
  float occlusion=0.,edge=0.;
  if(detail){
    vec2 texel=1./vec2(textureSize(relief,0));
    vec2 xy=gl_FragCoord.xy;
    float reach=clamp(float(textureSize(relief,0).x)/820.,.45,1.);
    const vec2 offsets[4]=vec2[4](vec2(1.,0.),vec2(-1.,0.),vec2(0.,1.),vec2(0.,-1.));
    for(int j=0;j<4;j++){
      vec2 dir=offsets[j];
      float nearZ=texture(relief,(xy+dir*(.62+.73*reach))*texel).r;
      edge=max(edge,reach*smoothstep(.045,.14,50.*(nearZ-gl_FragCoord.z)));
      float dz=(gl_FragCoord.z-texture(relief,(xy+dir*reach*4.5)*texel).r)*50.;
      occlusion+=reach*smoothstep(.025,.21,dz)*(1.-smoothstep(.25,.9,dz));
    }
  }
  float contact=1.-min(.52,.16*occlusion);
  float t=6.283185*clock;
  vec2 grain=fract((world.xz+world.y*vec2(.42,.87))*.64);
  float speck=textureLod(studio,grain,0.).a-.5;
  bool water=kind==2||kind==4;
  float up=dot(n,rotate(vec3(0.,1.,0.)));
  bool surfaceWater=water&&up>.94;
  if(surfaceWater){
    vec2 uv=world.xz;
    float warp=sin(uv.x*6.+uv.y*3.+t)+.42*cos(uv.x*11.-uv.y*7.-t);
    float chop=textureLod(studio,fract(uv*vec2(.045,.14)),1.).a-.5;
    float a=uv.x*7.+uv.y*46.+2.7*warp+t+chop*7.;
    float b=uv.x*19.-uv.y*71.+warp-t*2.;
    float wave=.55*sin(a)+.33*sin(b)+.12*cos(b*2.+4.*warp);
    n=normalize(n+rotate(vec3(.062*cos(a)+.055*sin(b),0.,wave*.13+chop*.17)));
    pigment*=.76+.14*wave;
    if(kind==4)pigment=mix(pigment,vec3(.89,.96,.92),smoothstep(.28,.82,wave*.72+speck));
  }
  if(kind==0)pigment+=speck*.105;
  float diffuse=max(0.,dot(n,key));
  float sky=clamp(dot(n,rotate(vec3(0.,1.,0.)))*.5+.5,0.,1.);
  float rim=pow(1.-abs(n.z),4.);
  bool metal=kind==1;
  float rough=metal?.31:surfaceWater?.34:water?.69:kind==5?.09:kind==3?.38:.86;
  vec3 env=textureLod(studio,n.xy*sign(n.z)*.5+.5,rough*6.).rgb*4.;
  env*=env;
  vec3 dye=pow(max(pigment,vec3(0.)),vec3(2.2));
  vec3 f0=metal?mix(dye,sqrt(dye),.24):vec3(water?.022:kind==5?.09:.04);
  vec3 fresnel=mix(f0,vec3(1.),rim);
  vec3 ambient=mix(vec3(.07,.105,.17),vec3(.38,.56,.79),sky);
  vec3 direct=vec3(1.47,1.24,.94)*diffuse*lit;
  vec3 c=dye*(ambient+direct)*(metal?.26:1.);
  float highlight=max(0.,dot(reflect(vec3(0,0,-1),n),key));
  c+=(kind==7?.12:1.)*fresnel*(env*(.32+.68*lit)+vec3(5.,4.,3.)*pow(highlight,96.)*lit)*(1.-rough*.95);
  if(surfaceWater){
    float swell=sin(t+world.x*2.+world.z);
    float sparkle=pow(max(0.,dot(reflect(vec3(0,0,-1),n),key)),24.);
    c+=vec3(.006,.076,.113)*(.28+.72*sky)*(1.+.35*swell);
    c+=vec3(.45,.71,.79)*sparkle*lit*.32;
  }
  else if(water)c+=vec3(.01,.064,.09);
  c*=contact*contact;
  // Soft shoulder on high radiances, with headroom for flow indicators.
  c=sqrt(c*1.18/(.88+c*.86));
  if(plate){
    float value=dot(c,vec3(.21,.72,.07));
    vec3 paper=mix(vec3(.14,.26,.32),vec3(.99,.98,.92),min(1.,value+.22));
    float color=water||tag.y!=0.||kind==3||metal?.81:.33;
    c=mix(mix(paper,c,color),vec3(.025,.117,.17),edge*.78);
  }
  if(selected>0. && tag.x>0.)c*=abs(selected-tag.x)<.1?1.15:.82;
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
