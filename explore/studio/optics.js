// Texture 0 belongs to the sun, 1–3 to the playback cache.
export function optics(gl,u,refresh){
  const target=gl.TEXTURE_2D;
  function texture(unit,filter){
    gl.activeTexture(unit);
    const map=gl.createTexture();
    gl.bindTexture(target,map);
    for(const key of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(target,key,filter);
    for(const key of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(target,key,gl.CLAMP_TO_EDGE);
    return map;
  }
  gl.uniform1i(u.studio,4);
  gl.uniform1i(u.relief,5);
  const sky=texture(gl.TEXTURE4,gl.LINEAR);
  gl.texImage2D(target,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array([48,51,55,128]));
  const image=new Image();
  image.onload=()=>{
    if(gl.isContextLost())return;
    gl.activeTexture(gl.TEXTURE4);
    gl.bindTexture(target,sky);
    gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL,gl.NONE);
    gl.texImage2D(target,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,image);
    gl.generateMipmap(target);
    gl.texParameteri(target,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
    gl.activeTexture(gl.TEXTURE0);
    refresh();
  };
  image.src=new URL('./softbox.png',import.meta.url);
  const depth=texture(gl.TEXTURE5,gl.NEAREST),fb=gl.createFramebuffer();
  gl.bindFramebuffer(gl.FRAMEBUFFER,fb);
  gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,target,depth,0);
  gl.drawBuffers([gl.NONE]);
  gl.readBuffer(gl.NONE);
  gl.bindFramebuffer(gl.FRAMEBUFFER,null);
  gl.activeTexture(gl.TEXTURE0);
  let width,height;
  // Same camera and deformations as the colour pass. Keep MSAA on final output.
  return (count,w,h)=>{
    gl.activeTexture(gl.TEXTURE5);
    if(w!==width||h!==height){
      gl.texImage2D(target,0,gl.DEPTH_COMPONENT24,w,h,0,gl.DEPTH_COMPONENT,gl.UNSIGNED_INT,null);
      width=w;height=h;
    }
    gl.bindTexture(target,null);
    gl.bindFramebuffer(gl.FRAMEBUFFER,fb);
    gl.clear(gl.DEPTH_BUFFER_BIT);
    gl.uniform1i(u.depthOnly,1);
    gl.drawArrays(gl.TRIANGLES,0,count);
    gl.uniform1i(u.depthOnly,0);
    gl.bindFramebuffer(gl.FRAMEBUFFER,null);
    gl.bindTexture(target,depth);
    gl.activeTexture(gl.TEXTURE0);
  };
}
