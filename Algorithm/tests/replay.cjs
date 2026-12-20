const path=require('node:path'),fs=require('node:fs'),vm=require('node:vm');
const assert=require('node:assert/strict');
const {GL,Samples}=require('../engine.js');
const Replay=vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../replay.js'),'utf8')+'\nPlayback;',{GL});
const draw=Samples.seeded(3398);
const reasons={},steps={};let count=0;
function check(g,h,mode,kind){
  const result=GL.solve(g,h,mode);
  const slides=Replay.build(g,h,result);
  assert(slides.length>1);
  assert.equal(slides.at(-1).kind==='result',result.isomorphic);
  assert.equal(!!slides.at(-1).reject,!result.isomorphic);
  if(!result.isomorphic)assert.equal(slides.at(-1).kind,result.rejection);
  const why=result.rejection||'equal';reasons[why]=(reasons[why]||0)+1;
  const meta={g,h,result,mode,kind};
  for (const s of slides) {
    if(['select','batch','full','degrees','trial','search'].includes(s.kind))assert.equal(s.num,0);
    if(s.kind==='two')assert.equal(s.num,1);
    assert(Number.isInteger(s.num)&&s.num>=0&&s.num<=3);
    steps[s.kind]=(steps[s.kind]||0)+1;
    for(const en of [false,true]) {
      const [head,text]=Replay.describe(s,(x,y)=>en?y:x,meta);
      assert.ok(head&&text&&!/undefined|NaN/.test(head+text));
      const {n,edges,adj,colors}=Replay.visual(s,+en,meta,false);
      if(colors)assert.equal(colors.length,n);
      assert.equal(adj.length,n);
      assert.equal(adj.reduce((a,b)=>a+b.length,0),2*edges.length);
    }
  }
  count++;
}
for(const id of ['seeds','regular','switched','trees','refinement','dense','intro','template','pentagon']){
  const {g,h,mode,kind}=Samples.preset(id); check(g,h,mode,kind);
}
const seeded=Samples.preset('seeds').g;
const changed=Samples.generate(seeded,'switch',0,Samples.seeded(0));
check(seeded,changed,'auto','switch');check(changed,seeded,'auto','switch');
const wheel=GL.normalize({n:40,edges:[...Array.from({length:39},(_,i)=>[i,39]),
  ...Array.from({length:38},(_,i)=>[i,(i+1)%38])]});
for(const mode of ['auto','kernel','paper'])check(wheel,Samples.generate(wheel,'shuffle',0,draw),mode,'shuffle');
const loops=GL.normalize({n:7,edges:[[0,1],[1,2],[2,0],[0,3],[3,4],[4,0]]});
check(loops,loops,'kernel','shuffle');
check(Samples.random(1,0),Samples.random(2,0),'auto','manual');
assert(reasons.names>=2 && steps.decline>0 && steps.trial>0);
for(let i=0;i<420;i++){
  const n=1+Math.floor(draw()*38),p=[0,1,.06,.18,.42,.68,.9,Math.min(2/n,1)][i%8];
  const g=Samples.random(n,p,draw);
  for(const kind of ["switch","shuffle","count","flip"]) {
    let h;
    try{h=Samples.generate(g,kind,p,draw);}catch{continue;}
    for(const mode of ['auto','refine'])check(g,h,mode,kind);
  }
}
console.log({count,reasons,steps});
