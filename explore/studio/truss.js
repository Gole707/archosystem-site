// A 48 m simply supported Pratt truss. Every floor beam transfers half the
// centreline load to each side. Units are metres and kN unless indicated.
export const span=48, panel=6;
export const members=[];
function add(i,j,kind,n){members.push({i,j,name:kind+' '+n})}
for(let i=0;i<8;i++)add(i,i+1,'Lower chord',i+1);
for(let i=9;i<15;i++)add(i,i+1,'Upper chord',i-8);
for(let i=1;i<=7;i++)add(i,i+8,'Vertical',i);
add(0,9,'End post',1);
add(8,15,'End post',2);
for(let i=1;i<=3;i++)add(i+8,i+1,'Diagonal',i);
for(let i=5;i<=7;i++)add(i+8,i-1,'Diagonal',i-1);

export function truss(height){
  const nodes=Array.from({length:16},(_,i)=>i<9?[panel*i,0]:[panel*(i-8),height]);
  // Two equilibrium equations per joint. Solve the nine unit load cases
  // together, with a pin at node 0 and a vertical roller at node 8.
  const rows=Array.from({length:32},()=>new Float64Array(41));
  const lengths=members.map(({i,j},column)=>{
    const dx=nodes[j][0]-nodes[i][0],dy=nodes[j][1]-nodes[i][1],L=Math.hypot(dx,dy);
    rows[2*i][column]=dx/L; rows[2*i+1][column]=dy/L;
    rows[2*j][column]=-dx/L;rows[2*j+1][column]=-dy/L;
    return L;
  });
  rows[0][29]=rows[1][30]=rows[17][31]=1;
  for(let i=0;i<9;i++)rows[2*i+1][32+i]=.5;
  for(let j=0;j<32;j++){
    let p=j;
    for(let i=j+1;i<32;i++)if(Math.abs(rows[i][j])>Math.abs(rows[p][j]))p=i;
    [rows[p],rows[j]]=[rows[j],rows[p]];
    const pivot=rows[j][j];
    if(Math.abs(pivot)<1e-10)throw Error('Unstable truss');
    for(let k=j;k<41;k++)rows[j][k]/=pivot;
    for(let i=0;i<32;i++)if(i!==j){
      const f=rows[i][j];
      for(let k=j;k<41;k++)rows[i][k]-=f*rows[j][k];
    }
  }
  const influence=rows.map(row=>Array.from(row.slice(32),v=>Math.abs(v)<1e-10?0:v));
  function solve(x,load){
    const n=Math.min(7,Math.floor(x/panel)),t=x/panel-n;
    const values=influence.map(v=>load*((1-t)*v[n]+t*v[n+1]));
    // Member forces are for one side. Reactions sum both sides of the deck.
    return {forces:values.slice(0,29),left:2*values[30],right:2*values[31]};
  }
  return {nodes,influence,lengths,solve};
}

// One idealized welded I section. Ignore radii, welds and bolt holes.
export function section(force,length,thickness){
  const area=2*240*thickness+12*(400-2*thickness);
  return {area,stress:1000*force/area,mass:length*area*7850/1e6};
}
