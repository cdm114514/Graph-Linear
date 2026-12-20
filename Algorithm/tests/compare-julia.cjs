/* Optional Julia cross-check. Invokes the local prototype once, with no packages. */
const {GL, Samples:S} = require('../engine.js');
const assert=require('node:assert/strict');
const {spawnSync}=require('node:child_process');
const path=require('node:path');
const src=path.resolve(process.argv[2] || path.join(__dirname,'../../Codes/src/GraphLinear.jl'));
const draw=S.seeded(2291), cases=[];
const modes=['auto','kernel','refine','paper'];
function add(g,h){for(const mode of modes) cases.push({g,h,mode});}
for(const key of ['intro','template','seeds','refinement','switched','regular','trees','dense','pentagon']) {
  const {g,h}=S.preset(key); add(g,h);
}
const seeded=S.preset('seeds').g;
add(seeded,S.generate(seeded,'switch',0,S.seeded(0)));
const wheel=GL.normalize({n:40,edges:[...Array.from({length:39},(_,i)=>[i,39]),
  ...Array.from({length:38},(_,i)=>[i,(i+1)%38])]});
add(wheel,S.generate(wheel,'shuffle',0,S.seeded(0)));
for(let i=0;i<240;i++){
  const n=1+Math.floor(draw()*40);
  const p=[0,1,Math.min(2/n,1),.14,.47,.77,.92][i%7];
  const g=S.random(n,p,draw);
  let h;
  try {h=S.generate(g,['shuffle','shuffle','switch','count','random','flip'][i%6],p,draw);}
  catch {h=S.generate(g,'shuffle',p,draw);}
  add(g,h);
}
const code=String.raw`
include(ARGS[1])
using .GraphLinear
function graph()
    n,m=parse.(Int,split(readline()))
    return Graph(n,[Tuple(parse.(Int,split(readline()))) for _ in 1:m])
end
while !eof(stdin)
    mode=Symbol(readline())
    g=graph()
    h=graph()
    stats=GraphLinear.PairStats()
    result=GraphLinear.compare(g,h;mode=mode,stats=stats)
    write_json(stdout,(same=result.isomorphic, edges=result.canonical.edges,
      reason=stats.rejected_by, route=stats.G.route, seeds=stats.G.seeds,
      selected=stats.G.selected_rounds, batches=stats.G.batches))
    println()
end
`;
const input=cases.map(({g,h,mode})=>mode+'\n'+S.format(g)+'\n'+S.format(h)+'\n').join('');
const run=spawnSync(process.env.JULIA || 'julia',['--startup-file=no','-e',code,src],
  {encoding:'utf8',input,maxBuffer:80*1024*1024});
if(run.error || run.status!==0) throw run.error || Error(run.stderr);
const output=run.stdout.trim().split('\n').map(line=>JSON.parse(line));
assert.equal(output.length,cases.length);
const names={size:"order and size",degrees:"degree histogram",kernel:"kernel sizes",names:"kernel names",
  two:"two rounds",select:"selected cells",batch:"active cells",parts:"component sizes",canonical:"canonical edges"};
for (const [i,{g,h,mode}] of cases.entries()){
  const js=GL.solve(g,h,mode), r=output[i], frames=js.left.frames;
  try {
    assert.equal(js.isomorphic,r.same);
    assert.deepEqual(js.canonical.edges,r.edges);
    assert.equal(names[js.rejection] || "",r.reason);
    assert.equal(js.left.route,r.route);
    if(r.seeds>=0) assert.equal(frames.find(f=>f.kind==='names').data.seeds.length,r.seeds);
    if(r.selected>=0) assert.equal(frames.filter(f=>f.kind==='select').length,r.selected);
    if(r.batches>=0) assert.equal(frames.filter(f=>f.kind==='batch'&&f.data.batch.length).length,r.batches);
  } catch(e) { console.error({i,mode,g,h,r});throw e; }
}
console.log(output.length+" cases matched the Julia prototype.");
