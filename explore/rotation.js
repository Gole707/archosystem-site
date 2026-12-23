import { surfacePoint } from './studio/geography.js';
import { apply } from './orientation.js';

const clamp = (v, limit) => Math.max(-limit, Math.min(limit, v));
const round = value => Math.round(value * 10) / 10;
let bound;

export function bindRotation(canvas) {
  if (!canvas || canvas === bound) return;
  bound = canvas;
  const coords = document.querySelector('#coordinates');
  const help = document.querySelector('#gesture-help');
  const data = canvas.dataset;
  let drag, frame, next;
  const center = () => [Number(data.earthLongitude), Number(data.earthLatitude)];
  function refresh() {
    const ready = data.earthRenderer === 'webgl' && data.earthState !== 'fallback' && Number(data.earthFrame) > 0;
    if (!canvas.hasAttribute('tabindex') || canvas.tabIndex !== (ready ? 0 : -1)) canvas.tabIndex = ready ? 0 : -1;
    if (coords.hidden !== !ready) coords.hidden = !ready;
    help.hidden = !ready || document.querySelector('#globe-frame').hidden;
    if (!ready) return;
    const [lon,lat] = center();
    const label = Math.abs(lat).toFixed(1) + '° ' + (lat < 0 ? 'S' : 'N') +
      '   /   ' + Math.abs(lon).toFixed(1) + '° ' + (lon < 0 ? 'W' : 'E');
    if (coords.textContent !== label) coords.textContent = label;
  }
  new MutationObserver(refresh).observe(canvas, {attributes:true,
    attributeFilter:['data-earth-state','data-earth-frame','data-earth-renderer']});
  document.addEventListener('archo-view-change', refresh);
  refresh();
  canvas.setAttribute('aria-label','Rotate historical Earth');
  canvas.setAttribute('aria-describedby','gesture-help coordinates');
  const move = (lon,lat) => [round(((lon + 180) % 360 + 360) % 360 - 180), round(clamp(lat,90))];
  canvas.onkeydown = event => {
    if(event.key==='Enter' && data.populationLayer==='active' && !coords.hidden) {
      event.preventDefault();
      document.querySelector('#locate').click();
      return;
    }
    const step = event.shiftKey ? 1 : 10;
    const delta = {ArrowLeft:[-step,0], ArrowRight:[step,0], ArrowUp:[0,step], ArrowDown:[0,-step]}[event.key];
    if (!delta || drag || coords.hidden) return;
    event.preventDefault();
    const [lon,lat] = center();
    apply(...move(lon + delta[0], lat + delta[1]));
  };
  canvas.onpointerdown = event => {
    if (coords.hidden || !event.isPrimary || event.button !== 0 || drag) return;
    const [lon,lat] = center();
    drag = {id:event.pointerId, x:event.clientX, y:event.clientY, lon,lat};
    if(data.populationLayer==='active' && document.querySelector('#orbit').open)
      drag.point=surfacePoint(event.clientX,event.clientY,canvas.getBoundingClientRect(),lon,lat,data.northUp?0:.12);
    canvas.setPointerCapture(drag.id);
    next = [lon,lat];
    window.ArchoGlobe.setOrientation(canvas,lon,lat);
    data.northUp="true";
  };
  canvas.onpointermove = event => {
    if (drag?.id !== event.pointerId) return;
    if (Math.hypot(event.clientX-drag.x,event.clientY-drag.y)<5 && drag.point)return;
    drag.point=null;
    const scale = 150 / canvas.clientHeight;
    next = move(drag.lon - (event.clientX-drag.x)*scale, drag.lat + (event.clientY-drag.y)*scale);
    if (!frame) frame = requestAnimationFrame(() => {
      frame = null;
      window.ArchoGlobe.setOrientation(canvas,...next);
    });
  };
  canvas.onpointerup=event=>{
    if (drag?.id!==event.pointerId || !drag.point)return;
    next=drag.point.map(round);
    canvas.dispatchEvent(new CustomEvent('archo-pick',{bubbles:true,detail:next}));
  };
  canvas.onlostpointercapture = event => {
    if (drag?.id !== event.pointerId) return;
    cancelAnimationFrame(frame);
    frame = drag = null;
    apply(...next);
  };
}
