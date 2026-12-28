(()=>{
  const id=s=>document.getElementById(s), browse=id('browse'), list=id('book-questions');
  const row=document.querySelector('#series .jackets'), dialog=document.querySelector('#series .series-dialog');
  if(!row || !browse || !list || typeof dialog?.showModal!=='function')return;
  const jackets=[...row.querySelectorAll('.jacket')];
  const volumes=[...list.querySelectorAll('.books li')];
  if(!volumes.length || volumes.length!==jackets.length)return;
  let current=0;
  function select(i) {
    current=(i+volumes.length)%volumes.length;
    const entry=volumes[current], number=jackets[current].dataset.volume;
    const opening=entry.querySelector('a');
    const retail=opening && id('book-'+number)?.querySelector('a.cover.book');
    id('volume-identifier').textContent='Archo Series  /  Book '+number;
    id('volume-title').textContent=entry.querySelector('h3').textContent.trim().replace(/^\d+\s*/, '');
    id('volume-question').textContent=entry.querySelector('p').textContent;
    id('volume-cover').src=jackets[current].querySelector('img').src;
    id('volume-edition').textContent=retail?'By Goran Kovačević · Kindle':'In development · Cover preview';
    id('volume-position').textContent=number+'  /  '+String(volumes.length).padStart(2,'0');
    id('book-links').hidden=!retail;
    if(retail){
      id('open-excerpt').href=opening.href;
      id('open-amazon').href=retail.href;
    }else{
      id('open-excerpt').removeAttribute('href');
      id('open-amazon').removeAttribute('href');
    }
  }
  row.hidden=false; browse.hidden=false; list.hidden=true;
  browse.addEventListener('click',()=>{
    list.hidden=!list.hidden;
    browse.setAttribute('aria-expanded', String(!list.hidden));
    browse.textContent=list.hidden?'Browse books':'Hide questions';
    if(!list.hidden)list.scrollIntoView({block:'nearest'});
  });
  jackets.forEach((el,i)=>el.addEventListener('click',()=>{select(i);dialog.showModal()}));
  id('close-book').addEventListener('click',()=>dialog.close());
  id('previous-book').addEventListener('click',()=>select(current-1));
  id('next-book').addEventListener('click',()=>select(current+1));
  dialog.addEventListener('keydown',event=>{
    if(event.key==='ArrowLeft'||event.key==='ArrowRight'){event.preventDefault();select(current+(event.key==='ArrowLeft'?-1:1));}
  });
  dialog.addEventListener('click',event=>{if(event.target===dialog)dialog.close()});
})();
