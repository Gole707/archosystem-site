// A small-screen lens on the same inputs. Never recompute a scenario here.
// Each row maps a source range to its short label and formatted reading.
const controls={
  rain:[['depth','Rain in 1 h','depth-value'],['sealed','Sealed area','sealed-value']],
  power:[['duration','Outage','duration-value'],['elapsed','Elapsed','elapsed-value']],
  sewer:[['buffer-size','Buffer','buffer-out'],['plant-limit','Inlet limit','limit-out'],
         ['return-share','Returned','return-out'],['sewer-diam','Diameter','sewer-diam-out']],
  water:[['inlet','Inlet','inlet-rate'],['outlet','Outlet','outlet-rate'],['linked-hour','Elapsed','linked-time']],
  works:[['parameter',null,'parameter-value'],['daily','Daily flow','flow-value'],
         ['batch-conc','Suspended solids','batch-conc-out'],['batch-split','Capture','batch-split-out']],
  battery:[['pack-size','Capacity','pack-label'],['pack-start','Initial charge','start-label']],
  solar:[['sun-tilt','Panel tilt','sun-degrees'],['sun-lat','Latitude','sun-place']],
  lift:[['rise','Rise','rise-out'],['pipe-run','Pipe length','run-out']]
};
const q=id=>document.getElementById(id);
const read=id=>q(id).textContent;
const results={
  rain:()=>'Basin '+read('basin')+'  ·  Overflow '+read('spilled'),
  power:()=>'Stored '+read('stored')+'  ·  Unmet '+read('missed'),
  lift:()=>'Route delivery '+read('lift-water'),
  water:()=>q('balance').hidden?'':read('balance-result'),
  works:()=>q('works-trial').hidden?'':read('result-name')+' '+read('works-result')
};

export function desk(study,engine){
  const plate=q('plate'),wide=q('wide'),deck=q('desk'),choice=q('variable'),slider=q('adjust');
  function toggle(button,on){
    button.setAttribute('aria-pressed',String(on));
    study.toggleAttribute('data-'+button.id,on);
  }
  plate.onclick=()=>{
    const on=!study.hasAttribute('data-plate');
    toggle(plate,on);
    engine()?.illustration(on);
  };
  wide.onclick=()=>{
    toggle(wide,!study.hasAttribute('data-wide'));
    study.scrollTop=0;
  };
  q('inspect-notes').onclick=()=>{
    q('study-title').focus({preventScroll:true});
    study.querySelector('.notes').scrollIntoView({block:'start'});
  };
  study.addEventListener('close',()=>toggle(wide,false));
  const small=matchMedia('(max-width:959px)');
  // Move the native selects, keeping a single value, label and event handler.
  function arrange(){
    if(small.matches){
      q('day-quick').append(q('world-launch'),q('trace-launch'));
      q('day-quick').prepend(q('day-reserve'));
      q('service-time').prepend(q('bore-line'));
    }else{
      q('day-sites').before(q('world-launch'),q('trace-launch'));
      q('day-summary').before(q('day-reserve'));
      q('service-period').before(q('bore-line'));
    }
  }
  arrange();
  small.addEventListener('change',arrange);
  let signature='';
  function sync(){
    if(!small.matches||!study.open)return;
    const view=study.dataset.view;
    const rows=(controls[view]||[]).filter(([id])=>q(id).getClientRects().length&&!q(id).disabled);
    deck.hidden=!rows.length;
    if(!rows.length)return;
    const key=rows.map(([id,name])=>id+(name||read('parameter-name'))).join('/');
    if(signature!==key){
      signature=key;
      choice.replaceChildren(...rows.map(([id,name])=>new Option(name||read('parameter-name'),id)));
    }
    const [id,label,output]=rows.find(([name])=>name===choice.value);
    const source=q(id);
    for(const prop of ['min','max','step','value'])slider[prop]=source[prop];
    slider.setAttribute('aria-label',label||read('parameter-name'));
    slider.setAttribute('aria-valuetext',read(output));
    q('reading').textContent=read(output);
    q('instant').textContent=results[view]?.()||'';
  }
  choice.onchange=sync;
  slider.oninput=()=>{
    const source=q(choice.value);
    source.value=slider.value;
    source.dispatchEvent(new Event('input',{bubbles:true}));
    sync();
  };
  const observer=new MutationObserver(sync);
  observer.observe(study.querySelector('.notes'),{subtree:true,childList:true,attributes:true,attributeFilter:['hidden','disabled']});
  observer.observe(study,{attributes:true,attributeFilter:['open','data-view','aria-busy']});
  small.addEventListener('change',sync);
}
