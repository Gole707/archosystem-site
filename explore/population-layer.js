// Public-only, bounded administrative totals. No density or projection layer.
export let population;
export async function loadPopulation(){
 const r=await fetch('./data/population-country.json');if(!r.ok)throw Error('Population geography unavailable');
 const d=await r.json();if(d.schema_version!==1||d.features.length!==177)throw Error('Unexpected population package');
 population=d;return d;
}
export function populationMask(data,year,classes){
 if(!data.years.includes(year))throw Error('Year not admitted');
 const c=document.createElement('canvas');c.width=2048;c.height=1024;const ctx=c.getContext('2d');if(!ctx)throw Error('Raster context unavailable');
 for(const f of data.features){
  const v=f.values[year], color=v==null?'#727984':classes.find(x=>x.max===null||v<x.max).color;
  const polygons=f.geometry.type==='Polygon'?[f.geometry.coordinates]:f.geometry.type==='MultiPolygon'?f.geometry.coordinates:null;if(!polygons)throw Error('Unsupported geometry');
  ctx.fillStyle=color;
  for(const polygon of polygons){const p=new Path2D();for(const ring of polygon){for(let i=0;i<ring.length;i++){const [lon,lat]=ring[i];if(!Number.isFinite(lon)||!Number.isFinite(lat)||Math.abs(lon)>180||Math.abs(lat)>90)throw Error('Invalid coordinates');const x=(lon+180)/360*c.width,y=(90-lat)/180*c.height;i?p.lineTo(x,y):p.moveTo(x,y);}p.closePath();}ctx.fill(p,'evenodd');}
 }
 return c;
}
