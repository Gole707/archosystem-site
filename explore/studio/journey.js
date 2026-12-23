// The same navigation stays available on Earth and on the study canvas.
export function navigation(visit) {
  const bars=[];
  const country=document.getElementById('country-select');
  const year=document.getElementById('country-year');
  function refresh() {
    const guide=document.getElementById('field-guide');
    const day=document.getElementById('day-world');
    const text=day.open?document.getElementById('day-name').textContent+' · Daylight':!guide.hidden?document.getElementById('field-title').textContent:country.value ? country.selectedOptions[0].textContent+' · '+year.value : 'Global view';
    for (const {place} of bars) {
      place.textContent=text;
      place.title='Geographic context only · '+text;
    }
  }
  for (const id of ['study-nav','earth-nav']) {
    const host=document.getElementById(id);
    const nav=document.createElement('nav');
    nav.setAttribute('aria-label','Explore scales');
    const place=document.createElement('span');
    const brand=document.createElement('strong');
    brand.textContent='ARCHO';
    for (const [key,title] of Object.entries({earth:'Earth',rain:'Rain',water:'Water',power:'Power',bridge:'Bridge',matter:'Matter'})) {
      const button=document.createElement('button');
      button.textContent=title;
      button.dataset.scaleView=key;
      button.onclick=()=>{if (!button.hasAttribute('aria-current')) visit(key,button)};
      nav.append(button);
    }
    host.append(brand,nav,place);
    bars.push({nav,place});
  }
  new MutationObserver(refresh).observe(document.getElementById('country-reading'),{childList:true});
  new MutationObserver(refresh).observe(document.getElementById('field-guide'),{attributes:true,attributeFilter:['hidden'],childList:true,subtree:true});
  new MutationObserver(refresh).observe(document.getElementById('day-world'),{attributeFilter:['open']});
  refresh();
  return key=>{
    refresh();
    for (const [i,{nav}] of bars.entries()) for(const b of nav.children) {
      if(b.dataset.scaleView===(i?'earth':key))b.setAttribute('aria-current','page');
      else b.removeAttribute('aria-current');
    }
  };
}
