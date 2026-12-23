import { bindRotation } from './rotation.js';
const find = selector => document.querySelector(selector);
const orbit = find('#orbit');
const observation = find('.observation');
const layout = observation.parentElement;

function expand() {
  orbit.append(observation);
  orbit.showModal();
  orbit.scrollTop = 0;
  find('#ocean-layer-status').after(legend);
  syncLayers();
}
find('#expand').hidden = find('#launch-earth').hidden = false;
find('#expand').onclick = expand;
find('#launch-earth').onclick = () => {
  find('#globe').click();
  expand();
};
find('#collapse').onclick = () => orbit.close();
orbit.onclose = () => {
  if (orbit.open) return;
  find('#country-controls').append(legend);
  layout.prepend(observation);
  syncLayers();
};
document.addEventListener('archo-view-change', () => queueMicrotask(() => {
  const canvas = find('[data-earth-globe]');
  if (canvas) {
    bindRotation(canvas);
    layerObserver.observe(canvas,{attributes:true,attributeFilter:['data-ocean-layer','data-population-layer']});
  }
}));


// In the expanded view reuse the deck's layer controls and its source legend.
const layers = find('#layers');
const legend = find('#country-legend');
function syncLayers() {
  const canvas = find('[data-earth-globe]');
  layers.hidden = !orbit.open || find('#globe-frame').hidden;
  const ocean = canvas?.dataset.oceanLayer === 'active';
  const population = canvas?.dataset.populationLayer === 'active';
  find('#bare').setAttribute('aria-pressed', !population && !ocean && find('#field-guide').hidden);
  find('#seas').setAttribute('aria-pressed', ocean);
  find('#totals').setAttribute('aria-pressed', population);
  for (const button of layers.children) button.disabled = find('[data-metric=ocean]').disabled;
}
const layerObserver = new MutationObserver(syncLayers);
const initialCanvas = find('[data-earth-globe]');
if (initialCanvas) {
  bindRotation(initialCanvas);
  layerObserver.observe(initialCanvas,{attributes:true,attributeFilter:['data-ocean-layer','data-population-layer']});
}
layerObserver.observe(find('.metric-rail'), {attributes:true,attributeFilter:['data-reference-state']});
document.addEventListener('archo-view-change', () => queueMicrotask(syncLayers));
find('#seas').onclick = () => find('[data-metric=ocean]').click();
find('#totals').onclick = () => {
  find('[data-metric=population]').click();
  find('#country-show').click();
};
find('#bare').onclick = () => find('#metric-clear').click();

const finder = find('#finder');
const term = find('#term');
const results = find('#matches');
function destinations() {
  const items = [];
  const add = (group,label,go) => items.push({group,label,go});
  add('3D study','Wastewater treatment and recovery',()=>find('[data-study=waste]').click());
  add('3D study','Drinking water treatment and distribution',()=>find('[data-study=supply]').click());
  add('3D study','Water treatment and wastewater',() => find('.hero-actions [data-study=water]').click());
  add('3D study','Steel bridge and moving loads',()=>find('[data-scale-view=bridge]').click());
  add('3D study','Rain and stormwater runoff',() => find('[data-study=rain]').click());
  add('Experiment','Power outage and backup pumping',() => find('[data-study=power]').click());
  add('3D study','Water molecule H₂O',() => find('[data-study=H2O]').click());
  add('Experiment','Tank storage and flow',() => find('[data-study=storage]').click());
  add('Earth','Daylight and solar pumping',()=>find('#day-launch').click());
  add('Earth','Historical globe',() => find('#launch-earth').click());
  for (const a of document.querySelectorAll('[data-lens],.site-head nav a')) {
    add('Destination',a.textContent,() => a.click());
  }
  for (const button of document.querySelectorAll('[data-deck-realm]:enabled')) {
    add('Infrastructure',button.lastChild.textContent.trim(),() => button.click());
  }
  const select = find('#element-select');
  if (!select.disabled) for (const option of select.options) {
    const journey = find('[data-matter="' + option.value + '"]');
    add(journey ? 'Material journey' : 'Element',option.textContent,() => {
      select.value = option.value;
      select.dispatchEvent(new Event('change'));
      find('#element-catalog').open = !journey;
      find('[data-lens=materials]').click();
      if (!journey) select.focus();
    });
  }
  return items;
}
function render() {
  const query = term.value.trim().toLowerCase();
  const items = destinations().filter(item => item.label.toLowerCase().includes(query));
  const exact = item => item.label.toLowerCase().endsWith('('+query+')');
  const rank = item => exact(item) ? 2 : Number(item.label.toLowerCase()===query);
  items.sort((a,b) => rank(b)-rank(a));
  find('#count').textContent = items.length ? items.length+' results' : 'No match. Try an element symbol or a system name.';
  results.replaceChildren(...items.map(item => {
    const button = document.createElement('button');
    const group = document.createElement('small');
    group.textContent = item.group;
    button.append(item.label,group);
    button.onclick = () => {
      finder.close();
      item.go();
    };
    return button;
  }));
  results.scrollTop = 0;
}
find('#find').hidden = false;
find('#find').onclick = () => {
  term.value = '';
  render();
  finder.showModal();
};
find('#dismiss').onclick = () => finder.close();
term.oninput = render;
term.onkeydown = e => {
  if (e.key === 'Enter' && !e.isComposing) {
    e.preventDefault();
    results.firstElementChild?.click();
  }
};
document.addEventListener('keydown', e => {
  if (e.key === '/' && !e.ctrlKey && !e.metaKey && !e.altKey && !document.querySelector('dialog[open]') &&
      !e.target.closest('input,textarea,select,[contenteditable]')) {
    e.preventDefault();
    find('#find').click();
  }
});
new MutationObserver(() => { if (finder.open) render(); })
  .observe(find('#element-select'),{attributes:true,attributeFilter:['disabled']});
document.addEventListener('archo-references-ready', () => { if (finder.open) render(); });
