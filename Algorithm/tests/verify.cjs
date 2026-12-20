/* Run with node tests/verify.cjs. The brute-force oracle does not call GL. */
const assert=require('node:assert/strict');
const {GL,Samples:S}=require('../engine.js');
const modes=['auto','kernel','refine','paper'];
const seq=n=>Array.from({length:n},(_,i)=>i);
const draw=S.seeded(82048);
function verify(g,h,r) {
  assert.equal(r.canonical.n,g.n);
  const apply=(edges,p)=>{
    assert.deepEqual(p.slice().sort((x,y)=>x-y),seq(g.n));
    return edges.map(([a,b])=>[Math.min(p[a],p[b]), Math.max(p[a],p[b])]).sort(([a,b],[c,d])=>a-c||b-d);
  };
  assert.deepEqual(apply(g.edges,r.canonical.label),r.canonical.edges);
  if(r.isomorphic) {
    assert.equal(h.n,g.n);assert.equal(r.rejection,null);
    assert.deepEqual(apply(g.edges,r.mapping),h.edges);
    assert.deepEqual(r.canonical.edges,r.other.edges);
  } else {
    assert(r.rejection);assert.equal(r.mapping,null);
  }
}
function perm(a) {return a.length===0 ? [[]] : a.flatMap(x=>perm(a.filter(y=>x!==y)).map(p=>[x,...p]));}
let checked=0, small=0, pairs=0;
const maxN=process.argv.includes('--full')?6:5;
for(let n=1;n<=maxN;n++) {
  const universe=seq(n).flatMap(u=>seq(n).filter(v=>u<v).map(v=>[u,v]));
  const weights=perm(seq(n)).map(p=>universe.map(([u,v])=>2**universe.findIndex(([a,b])=>
    a===Math.min(p[u],p[v])&&b===Math.max(p[u],p[v]))));
  const oracle=mask=>Math.min(...weights.map(w=>w.reduce((a,v,i)=>a+((mask>>i&1)*v),0)));
  const graphs=seq(2**universe.length).map(mask=>({n,edges:universe.filter((_,i)=>mask>>i&1)}));
  const forms=graphs.map((_,i)=>oracle(i));
  for(const mode of modes) {
    const certificates=new Map(), canonical=new Map();
    for(const [i,g] of graphs.entries()) {
      const j=(i*119+35)%graphs.length;
      const r=GL.solve(g,graphs[j],mode); checked++; small++;
      assert.equal(r.isomorphic,forms[i]===forms[j]);verify(g,graphs[j],r);
      const k=JSON.stringify(r.canonical.edges);
      if(certificates.has(k)) assert.equal(certificates.get(k),forms[i]);
      if(canonical.has(forms[i])) assert.equal(canonical.get(forms[i]),k);
      certificates.set(k,forms[i]);canonical.set(forms[i],k);
    }
    assert.equal(canonical.size,[0,1,2,4,11,34,156][n]);
  }
}
console.log(small+" small-graph runs checked against all permutations.");
for(const id of ["intro","switched","seeds","refinement","regular","dense","trees","pentagon"]) {
  const {g,h,mode}=S.preset(id), r=GL.solve(g,h,mode);
  verify(g,h,r);checked++;
  if(id==="seeds") assert.equal(r.left.frames.find(f=>f.kind==="seeds").data.seeds.length,3);
  if(id==="switched") assert.equal(r.rejection,"kernel");
  if(id==="regular") {
    assert.equal(r.rejection,"canonical");
    const trials=[r.left,r.right].map(p=>p.frames.find(f=>f.kind==="search").data.trial);
    assert.deepEqual(trials.map(t=>t.cells.map(c=>c.length)),[[1,3,3,1],[1,1,2,2,2]]);
  }
  if(id==="pentagon")assert(r.isomorphic);
  if(id==="refinement") {
    assert.equal(r.left.frames.filter(f=>f.kind==="batch"&&f.data.batch.length).length,3);
    assert.equal(r.left.frames.filter(f=>f.kind==="select").length,1);
  }
}
for(let i=0;i<210;i++){
  const n=1+Math.floor(draw()*64);
  const p=[0,1,draw(),Math.min(.8,2/n),.12,.5,.96][i%7];
  const g=S.random(n,p,draw),h=S.generate(g,"shuffle",p,draw), expected=GL.solve(g,h);
  assert.deepEqual(S.parse(S.format(g)),g);assert(expected.isomorphic);
  for(const mode of modes) {
    const r=GL.solve(g,h,mode);assert(r.isomorphic);verify(g,h,r);checked++;
  }
  for (const kind of ["count","switch","flip","random","complement"]) {
    let other;
    try {other=S.generate(g,kind,p,draw);} catch(e){assert(["noSwitch","noPair"].includes(e.message));continue;}
    if(kind==="switch")assert.deepEqual(GL.adjacency(g).map(a=>a.length),GL.adjacency(other).map(a=>a.length));
    const r=GL.solve(g,other);
    verify(g,other,r); assert.deepEqual(r.canonical,expected.canonical);
    assert.equal(GL.solve(g,other,"refine").isomorphic,r.isomorphic);
    if (kind==="flip") assert.equal(r.rejection,"size");
    checked++;pairs++;
  }
}
for(const invalid of ["-1","0","3 2\n0 1","2\n2 0","3\n0 1\n1 0","4\n2 2","2\n1 2 3",""])assert.throws(()=>S.parse(invalid));
assert.equal(GL.solve(S.random(3,0),S.random(4,0)).rejection,"size");
assert.throws(()=>GL.solve(S.preset('regular').g,S.preset('regular').h,'refine',0),/LIMIT/);
console.log(checked+" runs verified, including "+pairs+" constructed targets.");
