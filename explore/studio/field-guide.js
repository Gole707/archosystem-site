import {apply} from '../orientation.js';

const q=id=>document.getElementById(id);
const sites=[
  {
    short:'California',title:'Golden Gate Bridge',lon:-122.478,lat:37.82,
    type:'Suspension',note:'The deck hangs from vertical suspenders. The main cables carry tension over the towers to anchorages on land. The towers carry compression toward the foundations.',
    main:'M0 56Q46 36 64 9Q160 91 256 9Q274 36 320 56 M64 76V5 M256 76V5',
    lines:Array.from({length:23},(_,i)=>{
      const t=(i+1)/24;
      return 'M'+(64+192*t)+' 59V'+(9+164*t*(1-t));
    }).join(' '),
    source:'Golden Gate Bridge District',url:'https://www.goldengate.org/bridge/history-research/'
  },
  {
    short:'Scotland',title:'Forth Bridge',lon:-3.388,lat:56,
    type:'Cantilever',note:'Three steel cantilevers carry a railway across the Firth of Forth. Arms extend from the piers and support shorter connecting spans. Compare those arms with the end supports of a simple truss.',
    main:[48,160,272].map(x=>'M'+(x-46)+' 59L'+(x-9)+' 9H'+(x+9)+'L'+(x+46)+' 59L'+(x+9)+' 74H'+(x-9)+'Z').join(' '),
    lines:[48,160,272].map(x=>'M'+(x-9)+' 76V9L'+(x+9)+' 74V9L'+(x-9)+' 74 M'+(x-9)+' 74L'+(x-26)+' 32V66L'+(x-9)+' 9 M'+(x+9)+' 9L'+(x+26)+' 66V32L'+(x+9)+' 74').join(' '),
    source:'UNESCO · The Forth Bridge',url:'https://whc.unesco.org/en/list/1485/'
  },
  {
    short:'Australia',title:'Sydney Harbour Bridge',lon:151.211,lat:-33.852,
    type:'Through arch',note:'The deck hangs below the crown of a steel arch. The arch carries compression and pushes outward at its feet. The abutments must resist both vertical and horizontal forces.',
    main:'M28 74Q160 -56 292 74 M44 74Q160 -27 276 74 M22 75V37H36V75 M284 75V37H298V75',
    lines:Array.from({length:19},(_,i)=>{
      const t=(i+1)/20;
      return 'M'+(44+232*t)+' 59V'+(74-202*t*(1-t));
    }).join(' '),
    source:'Transport for NSW · Harbour Bridge',url:'https://www.transport.nsw.gov.au/operations/roads-and-waterways/communities/heritage/sydney-harbour-bridge'
  }
];

// Invert the north-up orthographic coordinates of the globe. Hide markers
// on the far hemisphere, even if their projection falls inside the disc.
export function project(site,lon,lat){
  const rad=Math.PI/180,a=(site.lon-lon)*rad,b=site.lat*rad,c=lat*rad;
  const x=Math.cos(b)*Math.sin(a),y=Math.sin(b),z=Math.cos(b)*Math.cos(a);
  if(y*Math.sin(c)+z*Math.cos(c)<=0)return null;
  return [x,y*Math.cos(c)-z*Math.sin(c)];
}

export function crossings(zoom){
  const guide=q('field-guide'),marker=q('site-pin'),view=q('globe-frame');
  const buttons=[];
  let canvas;
  let index=0,frame=0;
  function pin(){
    marker.hidden=true;
    if(guide.hidden||!q('orbit').open||!canvas||canvas.dataset.earthRenderer!=='webgl'||!canvas.dataset.northUp)return;
    const point=project(sites[index],Number(canvas.dataset.earthLongitude),Number(canvas.dataset.earthLatitude));
    if(!point)return;
    const r=canvas.getBoundingClientRect().height*.915/2;
    marker.style.transform='translate(-50%,-50%) translate('+point[0]*r+'px,'+(-point[1]*r)+'px)';
    marker.hidden=false;
  }
  function cancel(){cancelAnimationFrame(frame)}
  function locate(i){
    cancel();
    index=i;
    if(matchMedia('(max-width:959px)').matches){
      const bar=q('earth-nav').getBoundingClientRect().bottom;
      q('orbit').scrollTop+=view.getBoundingClientRect().top-bar-8;
    }
    const site=sites[i];
    q('field-title').textContent=site.title;
    q('site-location').textContent=site.type+' · '+Math.abs(site.lat)+'° '+(site.lat>0?'N':'S')+' · '+Math.abs(site.lon)+'° '+(site.lon>0?'E':'W');
    q('site-note').textContent=site.note;
    q('profile-lines').setAttribute('d',site.lines);
    q('profile-main').setAttribute('d',site.main);
    q('site-reading').textContent=site.source+' ↗';
    q('site-reading').href=site.url;
    buttons.forEach((b,j)=>b.setAttribute('aria-pressed',i===j));
    if(!canvas){
      canvas=view.querySelector('canvas');
      if(!canvas)return;
      new MutationObserver(()=>{if(!guide.hidden)pin()}).observe(canvas,{attributes:true,attributeFilter:['data-earth-frame']});
      new ResizeObserver(pin).observe(canvas);
    }
    const start=performance.now(),lon=Number(canvas.dataset.earthLongitude),lat=Number(canvas.dataset.earthLatitude);
    const delta=((site.lon-lon+540)%360)-180;
    const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
    function fly(now){
      if(guide.hidden||!q('orbit').open)return;
      const t=reduced?1:Math.max(0,Math.min(1,(now-start)/1250));
      const u=t*t*(3-2*t);
      if(!canvas.dataset.earthFrame&&now-start<7000){
        frame=requestAnimationFrame(fly);
        return;
      }
      if(t===1||!Number.isFinite(delta)){
        apply(site.lon,site.lat);
        pin();
        return;
      }
      canvas.dataset.northUp='true';
      window.ArchoGlobe?.setOrientation(canvas,(lon+delta*u+540)%360-180,lat+(site.lat-lat)*u);
      frame=requestAnimationFrame(fly);
    }
    fly(start);
  }
  sites.forEach((site,i)=>{
    const b=document.createElement('button');
    b.textContent=site.short;
    b.onclick=()=>locate(i);
    buttons.push(b);
    q('site-choices').append(b);
  });
  function hide(){
    cancel();marker.hidden=true;guide.hidden=true;
    q('crossings').setAttribute('aria-pressed','false');
  }
  q('crossings').onclick=()=>{
    q('bare').click();
    guide.hidden=false;
    q('bare').setAttribute('aria-pressed','false');
    q('crossings').setAttribute('aria-pressed','true');
    zoom(0);
    locate(index);
  };
  for(const id of ['bare','totals','seas','cinema','geography'])q(id).addEventListener('click',hide);
  q('orbit').addEventListener('close',hide);
  view.addEventListener('pointerdown',cancel);
  view.addEventListener('keydown',cancel);
  for(const id of ['orientation-controls','globe-tools','earth-nav','field-guide'])
    q(id).addEventListener('click',e=>{
      if(!q('site-choices').contains(e.target))cancel();
    },true);
}
