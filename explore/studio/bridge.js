import {members,truss,section,span,panel} from './truss.js';
import {crossing,splice,scale,joint} from './crossing.js';

const q=id=>document.getElementById(id);
const number=id=>Number(q(id).value);
const fmt=n=>Number(n.toFixed(2)).toLocaleString('en-US');
const state=f=>Math.abs(f)<1e-7?'zero':f>0?'tension':'compression';
const descriptions={
  river:['A truck crosses the river','Move the truck and watch the banks share its weight. At midspan the two supports carry equal loads. Follow one member to see what happens inside the bridge.'],
  force:['Which members pull?','In the side trusses, blue means tension and orange means compression. Select a bar in the diagram to highlight it in gold on the bridge.'],
  joint:['Inside the steel','Two flanges and a web form a welded I-section. Cover plates and bolts illustrate a web splice. Change the flange thickness to compare material use with axial stress.']
};
function svg(name,attrs){
  const el=document.createElementNS('http://www.w3.org/2000/svg',name);
  for(const [key,value] of Object.entries(attrs))el.setAttribute(key,value);
  return el;
}
export function bridgeStudy({engine,stop,element,iron,realm,link}){
  let view='river',system,pose,detailPose,exploded=false,frame,playing=false;
  let lines=[],pointer,mesh,peakX=0,position=0;
  function diagram(){
    const root=q('elevation');
    root.replaceChildren();
    const points=system.nodes.map(([x,y])=>[8*x,108-8*y]);
    lines=members.map(({i,j},index)=>{
      const [x1,y1]=points[i],[x2,y2]=points[j];
      const line=svg('line',{x1,y1,x2,y2});
      const hit=svg('line',{x1,y1,x2,y2,class:'target'});
      hit.onclick=()=>{q('member').value=index;inspect()};
      root.append(line,hit);
      return line;
    });
    for(const [cx,cy] of points)root.append(svg('circle',{cx,cy,r:3.6,fill:'#c8d7e1'}));
    pointer=svg('path',{d:'M-7 89h14l-7 12Z',fill:'#fff4c9'});
    root.append(pointer);
  }
  function refresh(){
    const x=playing?position:number('truck-x'), load=number('truck-load'), m=number('member');
    const {forces,left,right}=system.solve(x,load);
    q('distance').value=fmt(x)+' / 48 m';
    q('weight').value=load+' kN';
    q('height-value').value=number('truss-rise')+' m';
    q('reaction-a').textContent=fmt(left)+' kN';
    q('reaction-b').textContent=fmt(right)+' kN';
    pointer.setAttribute('transform','translate('+x*8+',0)');
    pointer.setAttribute('visibility',load?'visible':'hidden');
    lines.forEach((line,i)=>{
      line.setAttribute('class',state(forces[i])+(i===m?' chosen':''));
    });
    const f=forces[m],result=fmt(Math.abs(f))+' kN · '+state(f);
    q('member-force').textContent=result+' per side';
    const peak=system.influence[m].reduce((best,v,i)=>Math.abs(v)>Math.abs(best.v)+1e-10?{v,i}:best,{v:0,i:0});
    peakX=peak.i*panel;
    q('peak').disabled=load===0||!peak.v;
    q('peak-reading').textContent=q('peak').disabled?'Zero force throughout this crossing.':
      'Peak magnitude · '+fmt(Math.abs(load*peak.v))+' kN at '+peakX+' m';
    const curve=system.influence[m],height=v=>33-v*29/(Math.abs(peak.v)||1);
    q('influence-line').setAttribute('points',curve.map((v,i)=>[i*48,height(v)]).join(' '));
    q('influence-dot').setAttribute('cx',x*8);
    q('influence-dot').setAttribute('cy',load?height(f/load):33);
    q('influence').hidden=!load;
    if(view!=='joint'){
      engine()?.crossing((x-span/2)*scale,forces,view==='force',view==='force'?m:-1);
      return;
    }
    const thickness=number('flange');
    const {area,stress,mass}=section(f,system.lengths[m],thickness);
    q('plate-size').value=thickness+' mm';
    q('gross-area').textContent=fmt(area)+' mm²';
    q('normal-stress').textContent=fmt(stress)+' MPa';
    q('steel-mass').textContent=fmt(mass)+' kg';
    q('section-reading').textContent=members[m].name+' · '+fmt(system.lengths[m])+' m · '+result+
      '. Negative stress means compression. The example is 400 mm deep with 240 mm wide flanges and a 12 mm web.';
    q('explode').textContent=exploded?'Assemble parts':'Separate parts';
  }
  function build(preserve=false){
    const gl=engine();
    if(!gl)return;
    const part=view==='joint';
    const previous=preserve?gl.pose():part?detailPose:pose;
    if(part)gl.load(splice(number('flange'),exploded),[4.64,3.87,-.57,.36],true);
    else {
      mesh??=crossing(system.nodes);
      gl.load(mesh,[8.7,4.83,.43,.46],true);
    }
    if(previous)gl.resume(previous);
  }
  function changeHeight(){
    system=truss(number('truss-rise'));
    mesh=null;
    diagram();
    build(true);
    refresh();
  }
  function inspect(){
    stop();
    if(view!=='force')switchTo('force');
    q('study').scrollTop=0;
    const gl=engine(), member=members[number('member')];
    if(gl){
      const [x,y]=joint(system.nodes[member.i]),[u,v]=joint(system.nodes[member.j]);
      gl.reset();
      gl.focus(0,[(x+u)*.41,(y+v)*.45,.6,1.72]);
    }
    refresh();
  }
  function save(){
    if(!engine())return;
    if(view==='joint')detailPose=engine().pose();
    else pose=engine().pose();
  }
  function switchTo(next,enter=false){
    stop();
    const part=next==='joint',replace=enter||part!==(view==='joint');
    if(!enter)save();
    view=next;
    for(const id of Object.keys(descriptions))q(id+'-view').setAttribute('aria-pressed',id===view);
    q('truck-panel').hidden=q('truss-panel').hidden=q('animate').hidden=part;
    q('steel-panel').hidden=!part;
    q('span-caption').textContent=part?'Welded section   /   Steel':view==='river'?'River crossing   /   48 m span':'Member forces   /   Both trusses';
    q('study-type').textContent=part?'Matter   /   Structural steel':'Bridges   /   Pratt truss';
    [q('study-title').textContent,q('concept').textContent]=descriptions[view];
    q('model').setAttribute('aria-label',part?'Bolted web splice in a steel I-section':'Steel through truss carrying a truck over a river');
    q('forward').textContent=part?'Return to forces':view==='river'?'View forces →':'Inspect steel →';
    q('forward').onclick=()=>switchTo(part?'force':view==='river'?'force':'joint');
    q('study').scrollTop=0;
    if(replace)build();
    if(!enter&&view==='river')fit();
    if(!enter&&replace&&!matchMedia('(prefers-reduced-motion: reduce)').matches)
      q('model').animate([{opacity:.45,transform:'scale(.94)'},{opacity:1,transform:'none'}],{duration:350,easing:'ease-out'});
    refresh();
  }
  function play(on){
    cancelAnimationFrame(frame);
    const wasPlaying=playing;
    playing=on;
    q('animate').textContent=on?'Pause truck':'Drive truck';
    engine()?.play(on);
    if(!on){if(wasPlaying&&view!=='joint')refresh();return}
    let x=position=number('truck-x');
    if(x===span){x=position=0;q('truck-x').value=0;refresh()}
    let last;
    function tick(now){
      if(!playing)return;
      if(!document.hidden)x=Math.min(span,x+Math.min(250,now-(last??now))*.004);
      last=now;
      if(position!==x){
        position=x;
        q('truck-x').value=x;
        refresh();
      }
      if(x===span)stop();
      else frame=requestAnimationFrame(tick);
    }
    frame=requestAnimationFrame(tick);
  }
  function fit(){
    const gl=engine();
    if(gl){gl.reset();gl.focus(0,[0,0,0,1])}
  }
  function enter(){
    if(!system){system=truss(number('truss-rise'));diagram()}
    for(const id of ['span-view','bridge-notes','crystal-link','realm-link','map-link','case'])q(id).hidden=false;
    q('crystal-link').textContent='Iron in 3D';
    q('crystal-link').onclick=iron;
    element('Fe');
    q('realm-link').textContent='Bridges realm';
    q('realm-link').onclick=realm;
    const reference=q('field-guide').hidden?'':q('field-title').textContent;
    q('bridge-origin').hidden=!reference;
    q('bridge-origin').textContent=reference?'From '+reference+' to an independent teaching model. The dimensions and forces here do not describe that crossing.':'';
    q('model-limit').textContent='Illustrative static load study. The crossing is fictional and independent of the selected country. No rating or design approval.';
    q('case').replaceChildren(link('OpenStax · Static equilibrium','https://openstax.org/books/university-physics-volume-1/pages/12-1-conditions-for-static-equilibrium'));
    q('study-links').textContent='Pin-jointed side trusses carry the centreline load. The road, lateral bracing, truck proportions and splice are schematic. The iron lattice represents pure iron. Steel is an alloy with a processing-dependent microstructure.';
    switchTo(view,true);
  }
  function leave(){
    save();play(false);
    for(const id of ['span-view','bridge-notes','truck-panel'])q(id).hidden=true;
  }
  members.forEach(({name},i)=>q('member').add(new Option(name,i)));
  q('member').value=10;
  q('member').onchange=inspect;
  q('truck-x').oninput=()=>{stop();refresh()};
  q('truck-load').oninput=refresh;
  q('truss-rise').oninput=()=>{stop();changeHeight()};
  q('peak').onclick=()=>{stop();q('truck-x').value=peakX;inspect()};
  q('reset-span').onclick=()=>{
    stop();
    for(const id of ['truck-x','truck-load','truss-rise','flange'])q(id).value=q(id).defaultValue;
    q('member').value=10;
    exploded=false;detailPose=null;
    changeHeight();fit();
  };
  for(const id of Object.keys(descriptions))q(id+'-view').onclick=()=>switchTo(id);
  q('flange').oninput=()=>{build(true);refresh()};
  q('explode').onclick=()=>{exploded=!exploded;build(true);refresh();q('study').scrollTop=0};
  return {enter,leave,play,fit};
}
