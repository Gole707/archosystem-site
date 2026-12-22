// Exact Natural Earth 1:50m geometry; cartographic overlay, not the NASA area calculation.
const SOURCE='./data/ne_50m_ocean.geojson';
export async function buildOceanMask(){
 const response=await fetch(SOURCE);if(!response.ok)throw Error('Ocean geometry unavailable');
 const data=await response.json();
 if(data.type!=='FeatureCollection'||data.features.length!==1||data.features[0].geometry.type!=='MultiPolygon')throw Error('Unexpected geometry');
 const polygons=data.features[0].geometry.coordinates;
 if(polygons.length!==2||polygons[0].length!==6||polygons[1].length!==1405)throw Error('Unexpected source structure');
 // The separate small polygon is the inland Caspian Sea; omit it for global ocean scope.
 const world=polygons[1], mask=document.createElement('canvas');mask.width=2048;mask.height=1024;
 const ctx=mask.getContext('2d',{willReadFrequently:true});if(!ctx)throw Error('Mask renderer unavailable');
 ctx.fillStyle='#000';ctx.fillRect(0,0,mask.width,mask.height);
 const path=new Path2D();
 for(const ring of world){
  if(ring.length<4||ring[0][0]!==ring.at(-1)[0]||ring[0][1]!==ring.at(-1)[1])throw Error('Invalid ring');
  ring.forEach(([lon,lat],i)=>{if(!Number.isFinite(lon)||!Number.isFinite(lat)||Math.abs(lon)>180||Math.abs(lat)>90)throw Error('Invalid coordinate');const x=(lon+180)/360*mask.width,y=(90-lat)/180*mask.height;i?path.lineTo(x,y):path.moveTo(x,y);});path.closePath();
 }
 ctx.fillStyle='#fff';ctx.fill(path,'evenodd');
 const samples=[[-150,0,1],[-35,25,1],[80,-25,1],[0,85,1],[0,-89,0],[20,10,0],[-100,40,0],[135,-25,0],[179.8,0,1],[-179.8,0,1],[51,42,0]];
 for(const [lon,lat,expected] of samples){const x=Math.floor((lon+180)/360*mask.width),y=Math.floor((90-lat)/180*mask.height);if((ctx.getImageData(x,y,1,1).data[0]>127?1:0)!==expected)throw Error('Ocean mask control point failed: '+lon+','+lat);}
 return mask;
}
