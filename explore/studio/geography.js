// Match the site's orthographic globe shader, including its initial camera roll.
// CSS magnification is included in the displayed canvas bounding rectangle.
export function surfacePoint(clientX,clientY,rect,lon,lat,roll=0) {
  const r=rect.height*.915/2;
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
