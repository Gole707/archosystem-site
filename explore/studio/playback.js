// With a fixed camera the same visible surfaces remain in front of the
// same pixels. Cache their lit colour and phase together in one depth-tested
// pass. Camera, size or selection changes invalidate both attachments.
export function playback(gl,scene,depthPass=false){
  const program=gl.createProgram();
  for(const [type,src] of [[gl.VERTEX_SHADER,`#version 300 es
    out vec2 uv;
    void main(){
      uv=vec2((gl_VertexID<<1)&2,gl_VertexID&2);
      gl_Position=vec4(uv*2.-1.,0.,1.);
    }`],[gl.FRAGMENT_SHADER,`#version 300 es
    precision highp float;
    in vec2 uv;
    uniform sampler2D colour,phaseMap;
    ${depthPass?'uniform sampler2D depthMap;':''}
    uniform vec2 phase;
    out vec4 pixel;
    void main(){
      pixel=texture(colour,uv);
      ${depthPass?'gl_FragDepth=texture(depthMap,uv).r;':''}
      vec4 m=texture(phaseMap,uv);
      if(m.a>.5) {
        float wave=dot(m.rg*2.-1.,phase);
        if(m.b>.75)pixel.rgb+=vec3(.55,.85,.95)*smoothstep(.78,1.,wave);
        else pixel.rgb+=vec3(.09,.16,.18)*wave*(.18+m.b);
      }
    }`]]){
    const shader=gl.createShader(type);
    gl.shaderSource(shader,src);
    gl.compileShader(shader);
    gl.attachShader(program,shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if(!gl.getProgramParameter(program,gl.LINK_STATUS))return null;
  const phase=gl.getUniformLocation(program,'phase');
  gl.useProgram(program);
  gl.uniform1i(gl.getUniformLocation(program,'colour'),1);
  gl.uniform1i(gl.getUniformLocation(program,'phaseMap'),2);
  if(depthPass)gl.uniform1i(gl.getUniformLocation(program,'depthMap'),3);
  gl.useProgram(scene);
  const fb=gl.createFramebuffer(),depth=depthPass?gl.createTexture():gl.createRenderbuffer();
  const textures=[gl.createTexture(),gl.createTexture()];
  let width=0,height=0;
  function begin(w,h){
    gl.bindFramebuffer(gl.FRAMEBUFFER,fb);
    if(w!==width||h!==height){
      width=w;height=h;
      textures.forEach((map,i)=>{
        gl.activeTexture(gl.TEXTURE1+i);
        gl.bindTexture(gl.TEXTURE_2D,map);
        gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,w,h,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
        for(const param of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])
          gl.texParameteri(gl.TEXTURE_2D,param,gl.LINEAR);
        gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0+i,gl.TEXTURE_2D,map,0);
      });
      if(depthPass){
        gl.activeTexture(gl.TEXTURE3);
        gl.bindTexture(gl.TEXTURE_2D,depth);
        gl.texImage2D(gl.TEXTURE_2D,0,gl.DEPTH_COMPONENT24,w,h,0,gl.DEPTH_COMPONENT,gl.UNSIGNED_INT,null);
        for(const param of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])
          gl.texParameteri(gl.TEXTURE_2D,param,gl.NEAREST);
        gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,depth,0);
      }else{
        gl.bindRenderbuffer(gl.RENDERBUFFER,depth);
        gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT24,w,h);
        gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,depth);
      }
      gl.activeTexture(gl.TEXTURE0);
      gl.drawBuffers([gl.COLOR_ATTACHMENT0,gl.COLOR_ATTACHMENT1]);
    }
    else{
      // Another scene may have populated the same texture units.
      for(const [i,map] of textures.entries()){
        gl.activeTexture(gl.TEXTURE1+i);
        gl.bindTexture(gl.TEXTURE_2D,map);
      }
      gl.activeTexture(gl.TEXTURE0);
    }
    if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)===gl.FRAMEBUFFER_COMPLETE)return true;
    gl.bindFramebuffer(gl.FRAMEBUFFER,null);
    return false;
  }
  function display(t){
    gl.bindFramebuffer(gl.FRAMEBUFFER,null);
    // Restore depth as well as colour before compositing moving geometry.
    if(depthPass)gl.depthFunc(gl.ALWAYS);
    else gl.disable(gl.DEPTH_TEST);
    gl.useProgram(program);
    gl.uniform2f(phase,Math.cos(t*2*Math.PI),Math.sin(t*2*Math.PI));
    gl.drawArrays(gl.TRIANGLES,0,3);
    gl.useProgram(scene);
    if(depthPass)gl.depthFunc(gl.LESS);
    else gl.enable(gl.DEPTH_TEST);
  }
  return {begin,display};
}
