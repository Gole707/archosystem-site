// Match the site's orthographic globe shader, including its initial camera roll.
// CSS magnification is included in the displayed canvas bounding rectangle.
export function surfacePoint(clientX,clientY,rect,lon,lat,roll=0,scale=1) {
  const r=rect.height*.915*scale/2;
  const u=(clientX-rect.left-rect.width/2)/r;
  const v=(rect.top+rect.height/2-clientY)/r;
  if (u*u+v*v>=1) return null;
  const x=u*Math.cos(roll)+v*Math.sin(roll);
  const y=v*Math.cos(roll)-u*Math.sin(roll);
  const z=Math.sqrt(1-u*u-v*v);
  const rad=Math.PI/180, a=lat*rad;
  const longitude=lon+Math.atan2(x,z*Math.cos(a)-y*Math.sin(a))/rad;
  const north=y*Math.cos(a)+z*Math.sin(a);
  return [((longitude+540)%360)-180,Math.asin(Math.max(-1,Math.min(1,north)))/rad];
}

// Generalized WGS84 polygons, already split at the date line. Use the same
// even-odd rule for islands and holes as the local country color mask.
function contains(rings,x,y) {
  let inside=false;
  for(const ring of rings) {
    let prev=ring[ring.length-1];
    for(const p of ring) {
      if((prev[1]>y)!==(p[1]>y) &&
        x<(prev[0]-p[0])*(y-p[1])/(prev[1]-p[1])+p[0])inside=!inside;
      prev=p;
    }
  }
  return inside;
}
export function countryAt(features,x,y) {
  return features.find(({geometry:g})=>g.type==='Polygon' ?
    contains(g.coordinates,x,y):g.coordinates.some(p=>contains(p,x,y)));
}

// Project only on the settled regional view. Use the same eye and orthographic
// radius as the shader and the inverse hit test, including at the date line.
export function regionalLines(canvas,features,eye){
  const size=canvas.width=canvas.height=Math.min(1600,Math.round(canvas.clientWidth*2));
  const ctx=canvas.getContext('2d');
  if(!ctx||!size)return;
  const rad=Math.PI/180,s=Math.sin(rad*eye.latitude),c=Math.cos(rad*eye.latitude);
  function project([lon,lat]){
    const delta=(lon-eye.longitude)*rad;
    const x=Math.cos(lat*rad)*Math.sin(delta);
    const y=Math.sin(lat*rad),z=Math.cos(lat*rad)*Math.cos(delta);
    if(y*s+z*c<.8)return null;
    return [size*(.5+1.83*x),size*(.5-1.83*(y*c-z*s))];
  }
  ctx.beginPath();
  for(const {geometry:g} of features){
    for(const ring of g.type==='Polygon'?g.coordinates:g.coordinates.flat()){
      let pen=false;
      for(const ll of ring){
        const p=project(ll);
        if(p){
          if(pen)ctx.lineTo(...p);else ctx.moveTo(...p);
        }
        pen=!!p;
      }
    }
  }
  ctx.lineWidth=1.6;
  ctx.strokeStyle='rgba(189,238,237,.62)';
  ctx.stroke();
  const labels=[[size*.5-38,size*.5-38,76,76]];
  ctx.font='500 23px system-ui';
  ctx.textBaseline='middle';ctx.textAlign='center';
  ctx.strokeStyle='#051321';ctx.lineWidth=5;ctx.lineJoin='round';ctx.fillStyle='#effbff';
  for(const f of features){
    const pos=f.label_view&&project(f.label_view);
    if(!pos)continue;
    const [x,y]=pos,label=f.name.length>15?f.iso:f.name;
    const w=ctx.measureText(label).width+20;
    if(x<w/2||x>size-w/2||y<92||y>size-22)continue;
    if(labels.some(([a,b,l,h])=>x+w/2>a&&x-w/2<a+l&&y+18>b&&y-18<b+h))continue;
    labels.push([x-w/2,y-18,w,36]);
    ctx.strokeText(label,x,y);ctx.fillText(label,x,y);
  }
}
