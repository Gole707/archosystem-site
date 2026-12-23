import {geometry} from './geometry.js';

export const crystals = {
  Fe: ['Iron','Body-centered cubic',0x9ab7cc,'At room temperature, pure α-iron has an atom at the center of the cube. Eight corner sites contribute one atom in total. The center contributes another.','A steel beam contains more than iron. Carbon content, heat treatment and section geometry all influence its behavior.'],
  Cu: ['Copper','Face-centered cubic',0xe88a50,'Eight shared corners contribute one atom. Each of six face sites contributes half, giving four atoms per conventional cell.','Mobile electrons carry current. The crystal pattern alone cannot predict winding temperature. Resistance, current and cooling all matter.'],
  Ca: ['Calcium','Face-centered cubic',0x81cbb5,'Metallic calcium at ambient conditions shares the same cubic arrangement as copper. Counting the shared corners and faces gives four atoms per cell.','A concrete pipe contains calcium compounds. When cement reacts with water, hydration products bind the aggregate. The metal lattice shown here is absent from the pipe.'],
  Si: ['Silicon','Diamond cubic',0x9e9be7,'Start with a face-centered cube and add four internal sites. Each internal atom has four nearest neighbors in a tetrahedral arrangement. The conventional cell contains eight atoms.','Window glass contains silicon bonded to oxygen. Ordinary glass lacks the long-range periodicity of this elemental crystal.']
};
export function crystal(symbol,showFrame) {
  const g=geometry();
  const tint=crystals[symbol][2];
  const corners=[],faces=[],inside=[];
  for (const x of [-1,1]) for (const y of [-1,1]) for (const z of [-1,1]) corners.push([x,y,z]);
  for (let i=0;i<3;i++) for (const s of [-1,1]) {
    const p=[0,0,0];p[i]=s;faces.push(p);
  }
  if (symbol==='Fe') inside.push([0,0,0]);
  if (symbol==='Si') for (const p of corners)
    if (p[0]*p[1]*p[2]<0) inside.push(p.map(v=>v*.5));
  const outer = symbol==='Fe' ? corners : [...corners,...faces];
  if (showFrame) {
    for (const a of corners) for (const b of corners)
      if (a.filter((v,i)=>v<b[i]).length===1 && a.every((v,i)=>v<=b[i])) g.tube(a,b,.012,0x85a4ba,8);
    if (symbol==='Si') for (const p of inside) for (const q of outer)
      if (p.every((v,i)=>Math.abs(v-q[i])===.5)) g.tube(p,q,.032,0xb3b0e3,10);
  }
  g.group(301);
  for(const p of [...outer,...inside]) g.sphere(p,symbol==='Si'?.155:.23,tint,36);
  return g.finish();
}
export function molecule() {
  const g=geometry();
  g.group(303);
  const a=52.25*Math.PI/180;
  for (const sign of [-1,1]) {
    const h=[sign*Math.sin(a)*1.65,.36-Math.cos(a)*1.65,0];
    g.tube([0,.36,0],h,.115,0xb0c2d5);
    g.sphere(h,.39,0xe0ecf6,36);
  }
  g.sphere([0,.36,0],.68,0xf06b4d,48);
  return g.finish();
}

export const stations=[[-4,-1.75],[0,-1.75],[4,-1.75],[4,1.75],[0,1.75],[-4,1.75]];
let cached;
export function district() {
  if(cached) return cached;
  const g=geometry();
  const base=0x26465a, steel=0x8aabb9, white=0xc3d4d4, aqua=0x27afc6, amber=0xf2ae59;
  const pipe=(x,z,r,h,c,y=-.65)=>g.tube([x,y,z],[x,y+h,z],r,c,32);
  g.box([0,-1.04,0],[11.7,.33,6.95],0x183347);
  g.box([0,-.85,0],[11.55,.09,6.8],0x345060);
  for (let i=-5;i<=5;i++) g.box([i,-.80,0],[.014,.01,6.8],0x486475);
  for (let i=-3;i<=3;i++) g.box([0,-.80,i],[11.55,.01,.014],0x486475);
  stations.forEach(([x,z],i)=>{
    g.group(i+1);
    g.box([x,-.73,z],[3.15,.18,2.7],base);
    g.box([x,-.63,z],[3,.04,2.55],0x51717c);
    if (i===0 || i===5) {
      g.box([x,-.53,z],[2.95,.21,2.5],i===0?0x247497:0x267e83);
      for(let j=0;j<7;j++) {
        g.box([x+Math.sin(j*5)*.47,-.42,z-1+j*.31],[.8,.016,.025],0x77c4ce);
        const a=x-1.19+(j%2)*.2,b=z-1+j*.31;
        pipe(a,b,.07,.47,0x835740,-.43);
        g.sphere([a,.08+j%3*.09,b],.21,0x3d9376,8);
      }
      g.box([x+.97,-.19,z],[.63,.53,.85],white);
      g.box([x+.97,.1,z],[.72,.1,.94],steel);
      for(let j=-2;j<=2;j++)g.box([x+.64,-.16,z+j*.13],[.06,.34,.045],base);
    }
    if(i===1 || i===4) {
      for (const dx of [-.72,.72]) {
        pipe(x+dx,z-.36,.66,.86,white);
        pipe(x+dx,z-.36,.58,.025,i===1?aqua:0x5b9180,.212);
        pipe(x+dx,z-.36,.1,.3,steel,.22);
        g.box([x+dx,.38,z-.36],[1.3,.095,.09],base);
      }
      for (let j=0;j<4;j++) {
        g.box([x-1.04+.69*j,-.29,z+.79],[.61,.68,.57],steel);
        g.box([x-1.04+.69*j,.06,z+.79],[.51,.02,.48],i===1?0x247da4:0x52766a);
      }
    }
    if (i===2) {
      pipe(x,z,1.12,.18,base);
      pipe(x,z,1,1.74,white,-.48);
      for(let j=0;j<6;j++) pipe(x,z,1.013,.034,steel,-.42+.32*j);
      pipe(x,z,1.04,.11,base,1.25);
      pipe(x,z,.91,.05,steel,1.36);
      pipe(x,z,.19,.13,white,1.4);
      for(const dx of [-.16,.16])pipe(x+dx,z+1.01,.032,2.1,amber,-.61);
      g.box([x-.54,.4,z+.93],[.27,1.75,.14],base);
      g.group(9);
      g.box([x-.54,.4,z+1.01],[.19,1.72,.045],0x35dbe9);
      g.group(3);
      for(let j=0;j<11;j++)g.box([x,-.48+j*.18,z+1.03],[.34,.033,.03],amber);
    }
    if (i===3) for(let j=0;j<6;j++) {
      const a=x+(j%3-1)*.93,b=z+(j<3?-.54:.54),h=[1.3,2.2,1.65,.94,1.46,.72][j];
      g.box([a,h/2-.6,b],[.76,h,.84],j%2?steel:white);
      g.box([a,h-.57,b],[.8,.09,.89],base);
      for(let k=.26;k<h-.06;k+=.34) {
        g.box([a,k-.61,b+.423],[.59,.135,.02],base);
        g.box([a-.381,k-.61,b],[.015,.135,.63],0x325567);
      }
    }
  });
  g.group(0);
  for(let i=0;i<5;i++) {
    const [x,z]=stations[i], [a,b]=stations[i+1];
    const dx=Math.sign(a-x), dz=Math.sign(b-z);
    const start=[x+dx*.98,-.14,z+dz*.92],end=[a-dx*.98,-.14,b-dz*.92];
    const tint=i<3?aqua:amber;
    g.tube(start,end,.135,tint,16,1.5);
    for(const p of [start,end])g.sphere(p,.18,tint,10);
  }
  cached=g.finish();
  return cached;
}

export const applications={
  Fe:['Steel section','Why move steel to the flanges?','For bending about the strong axis, material farther from the neutral axis contributes more to the second moment of area. The web connects the flanges and carries shear.','Rotate the beam to look along its length. Which dimension would change if it were placed on its side?'],
  Cu:['Transformer winding','What surrounds the core?','A winding carries current around a magnetic core. A changing magnetic flux links the turns and induces voltage. The illustration separates the turns to show their position.','A functioning transformer also needs a second winding, insulation, cooling and protection. None can be inferred from the copper alone.'],
  Ca:['Concrete pipe','Where does the water go?','The opening carries flow. The wall carries loads from soil and traffic into the bedding. Its cement paste binds fine and coarse aggregate.','Rotate toward the opening. Increasing wall thickness at a fixed outside diameter takes space away from the flow.'],
  Si:['Glazing assembly','What separates the panes?','A sealed gap can slow heat transfer through a window. Edge spacers hold the panes apart. The panes are pulled apart here so that both surfaces are visible.','Thickness alone cannot predict performance. Coatings, gas fill, seals and the frame also affect heat flow.']
};
export function component(symbol) {
  const g=geometry();
  if(symbol==='Fe') {
    for(const y of [-.8,.8]) g.box([0,y,0],[1.5,.16,2.8],0xa2bcd1);
    g.box([0,0,0],[.15,1.44,2.8],0x7394b4);
  } else if(symbol==='Cu') {
    g.box([0,0,0],[.66,2.32,.66],0x637888);
    for(const y of [-1.15,1.15]) g.box([.61,y,0],[1.9,.26,.66],0x65798b);
    g.box([1.35,0,0],[.42,2.32,.66],0x647789);
    for(let i=0;i<13;i++)g.ring(-.88+i*.146,.55,.82,.11,0xe98b48);
  } else if(symbol==='Ca') {
    g.ring(0,.81,1.14,2.3,0xadb6b9);
  } else {
    for(const z of [-.64,.64]) {
      g.box([0,0,z],[2.1,2.25,.065],0x6caec8);
      for(const x of [-1,1])g.box([x,0,z],[.07,2.25,.1],0xb5e3ed);
    }
    for(const x of [-1,1])g.box([x,0,0],[.07,2.24,.1],0x5b727f);
    for(const y of [-1.1,1.1])g.box([0,y,0],[2.06,.07,.1],0x5b727f);
  }
  return g.finish();
}
