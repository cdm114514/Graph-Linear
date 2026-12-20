(() => {
'use strict';
const $=id=>document.getElementById(id);
const items=(selector,root=document)=>[...root.querySelectorAll(selector)];
const icons={
  grid:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
  book:'M12 6C9 3 6 3 2 4v15c4-1 7-1 10 2 3-3 6-3 10-2V4c-4-1-7-1-10 2v15',
  external:'M6 18 18 6M6 6h12v12',
  pencil:'m16 5 3 3M4 20l4.5-1L21 6.5 17.5 3 5 15.5 4 20Z',
  expand:'M9 4H4v5m11-5h5v5M9 20H4v-5m11 5h5v-5',
  reduce:'M4 9h5V4m11 5h-5V4M4 15h5v5m11-5h-5v5',
  minus:'M5 12h14',plus:'M5 12h14M12 5v14',
  refresh:'M20 5v6h-6M4 19v-6h6M20 11a8.2 8.2 0 0 0-14.1-5M4 13a8.2 8.2 0 0 0 14.1 5',
  shuffle:'M3 6h2c6.5 0 7 12 13 12h3m-3-3 3 3-3 3M3 18h2c2 0 3.5-1.3 5-3.2M14 9c1.3-2 2.5-3 4-3h3m-3-3 3 3-3 3',
  down:'m6 9 6 6 6-6',play:'M6 4.8Q6 3 7.7 4L20 11q1.6 1 0 2L7.7 20q-1.7 1-1.7-.8Z',
  pause:'M5 4h5v16H5z M14 4h5v16h-5z',
  restart:'M4 4v6h6M4 10a8.4 8.4 0 1 1 .7 6',prev:'M15 5 8 12l7 7',next:'m9 5 7 7-7 7',
  end:'M19 5v14M5 5l10 7-10 7Z',
  route:'M5 7v8a4 4 0 0 0 8 0V9a4 4 0 0 1 8 0v6M2 7a3 3 0 1 0 6 0 3 3 0 0 0-6 0M18 14l3 3 3-3',
  table:'M3 4h18v16H3zM3 10h18M3 15h18M10 10v10',
  list:'M8 6h13M8 12h13M8 18h13M3 6h.5M3 12h.5M3 18h.5',
  drag:'M12 2v20M2 12h20M9 5l3-3 3 3m-6 14 3 3 3-3M5 9l-3 3 3 3m14-6 3 3-3 3',
  close:'M6 6l12 12M6 18 18 6',check:'m4 12 5 5L20 6',
  copy:'M9 8h11v13H9zM15 8V3H4v13h5',
  download:'M12 3v12M7 10l5 5 5-5M4 17v4h16v-4',
  dice:'M5 3h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2M7 7h.3M12 12h.3M17 17h.3M17 7h.3M7 17h.3',
  dot:'M5 12h14M12 5v14',link:'M10 14a4.5 4.5 0 0 0 6.5 0l3.5-3.5a4.6 4.6 0 0 0-6.5-6.5L11 6.5M14 10a4.5 4.5 0 0 0-6.5 0L4 13.5A4.6 4.6 0 0 0 10.5 20l2.5-2.5',
  info:'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0M12 11v5M12 7v.3',
  swap:'M3 7h17l-4-4M21 17H4l4 4',circle:'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0M3 12h18',
  arrow:'M4 12h16M14 6l6 6-6 6'
};
function icon(name) {
  return `<svg viewBox="0 0 24 24" aria-hidden="true" class="symbol ${name}"><path d="${icons[name]}"/></svg>`;
}
items('[data-icon]').forEach(el=>el.innerHTML=icon(el.dataset.icon));
let lang='zh';
try{ if(localStorage.getItem('gl.lang')==='en')lang='en'; } catch {}
const params=new URLSearchParams(location.search);
if(['en','zh'].includes(params.get('lang')))lang=params.get('lang');
const t=(zh,en)=>lang==='zh'?zh:en;
const sideName=j=>j?'H':'G';
const paperPages=[0,8,13,14,21,24,29,35];
const exampleNames={
  intro:['打乱编号的随机图','A relabeled random graph'],switched:['保度换边','A degree-preserving switch'],
  template:['按固定图取边','Two edge probabilities'],
  seeds:['种子与消息传播','Seeds and messages'],refinement:['选色与单点传播','Refinement in batches'],
  regular:['同度数的两张正则图','Two regular graphs'],trees:['森林、环与孤立点','Trees, a cycle and an isolate'],
  dense:['从稠密图转向补图','Working with a dense graph'],
  pentagon:['五边形与五角星','A pentagon and a star']
};
const nameOf=key=>t(...exampleNames[key]);
let current=null, slides=[], at=0, playing=false, timer=0, pinned=null, hover=null;
let wantPlay=false,aligned=true,canonicalIDs=false,expanded=null;
let engine=null, job=0, running=false, failure='', jobTimer, limit=60000, toastTimer;
const playbackRate=()=>Number($('speed').value);
const views=[0,1].map(k=>new Diagram.View($('graph'+sideName(k)),k,{point,move,label:vertexLabel,playbackRate}));
const modal=$('modal');
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
function labelButton(btn,name,title){
  btn.innerHTML=icon(name);
  btn.title=title;btn.setAttribute('aria-label',title);
}
function staticText() {
  document.documentElement.lang=t('zh-CN','en');
  $('project').href=t('../index-zh.html','../index.html');
  document.title=t('图同构演示','Graph isomorphism')+' · Graph Linear';
  items('[data-en]').forEach(el=>{
    if(!el.dataset.zh)el.dataset.zh=el.textContent;
    el.textContent=t(el.dataset.zh,el.dataset.en);
  });
  items('[data-tip],[data-label]').forEach(el=>{
    const title=t(...(el.dataset.tip||el.dataset.label).split('|'));
    if(el.dataset.tip)el.title=title;
    el.setAttribute('aria-label',title);
  });
  $('lang').textContent=t('EN','中文');$('lang').lang=t('en','zh-CN');
  $('kind').value=current.kind;
  samplingLabel();
  changeKind();
}
function notify(msg) {
  $('toast').textContent=msg;$('toast').hidden=false;
  clearTimeout(toastTimer); toastTimer=setTimeout(()=>$('toast').hidden=true,4400);
}
function message(error) {
  const [id,i]=error.message.split(':');
  const messages={
    p:t('边概率应在 0 和 1 之间。','Enter an edge probability between 0 and 1.'),
    n:t('请输入 1 至 64 的整数。','Enter a whole number from 1 to 64.'),
    noSwitch:t('无法在这张图上做保度换边。请试试其他方式或“示例图对”。','No degree-preserving switch is possible. Try another construction or an example.'),
    noPair:t('增删一条边至少需要两个顶点。','Adding or removing an edge requires at least two vertices.'),
    header:t('首行请输入顶点数 n，可选填边数 m。','Start with the vertex count n and optional edge count m.'),
    count:t('首行的边数与实际边数不同。','The edge count in the header does not match.'),
    edge:t(`第 ${i} 个非空行无效。每行需有两个不同的编号，均在 0 至 n−1 内。`,`Invalid entry on nonempty line ${i}. Use two distinct integers in 0…n−1.`),
    duplicate:t(`第 ${i} 个非空行重复了一条边。`,`Repeated edge on nonempty line ${i}.`)
  };
  return messages[id]||t('无法生成该图，请检查输入。','Could not generate the graph. Check the inputs.');
}
function readNum(id) {
  const n=$(id).valueAsNumber;
  if(id==='n' && (!Number.isInteger(n)||n<1||n>64))throw Error('n');
  if(id!=='n' && !(n>=0&&n<=1))throw Error('p');
  return n;
}
function markRange(el){
  const value=100*(+el.value-+el.min)/(+el.max-+el.min||1);
  el.style.setProperty('--value',value+'%');
}
function changeKind() {
  const kind=$('kind').value;
  const manual=kind==='manual', independent=kind==='random';
  $('kind-icon').innerHTML=icon(({switch:'swap',manual:'pencil',random:'dice',count:'link',complement:'circle',flip:'dot'})[kind]||'shuffle');
  items('.h-prob')[0].hidden=!independent;
  $('panelH').classList.toggle('independent',independent);
  $('drawH').querySelector('i').innerHTML=icon(manual?'pencil':'refresh');
  $('drawH').querySelector('span').textContent=manual?t('编辑 H','Edit H'):t('重建 H','Rebuild H');
  $('drawH').title=manual?t('编辑 H 的边表','Edit H’s edge list'):t('保留 G，重新构造 H','Keep G and rebuild H');
  $('drawH').setAttribute('aria-label',$('drawH').title);
}
function samplingLabel(){
  const fixed=!!current.F;
  $('sampling').querySelector('span').textContent=fixed?t('固定 F','Fixed F'):t('取边模型','Sampling');
  $('sampling').classList.toggle('fixed',fixed);
  $('n').disabled=fixed;
  const label=fixed?t('顶点数由 F 决定。打开取边模型修改 F。','F determines n. Open sampling settings to edit F.'):
    t('顶点数，范围 1 至 64','Vertices, from 1 to 64');
  $('n').title=label;
  $('n').setAttribute('aria-label',label);
  const tip=fixed?t('在 F 的边上以 p 取边，其余点对以 1−p 取边','Use p on the edges of F and 1−p on its nonedges'):
    t('每个点对独立取边的概率','Independent edge probability');
  document.querySelector('label[for=p]').title=tip;
  document.querySelector('label[for=p]').setAttribute('aria-label',tip);
  $('p').setAttribute('aria-label',tip);
  $('prob').setAttribute('aria-label',tip);
}
function setParameters() {
  $('n').value=current.g.n;$('p').value=current.p;$('prob').value=current.p;
  $('ph').value=current.ph;
  markRange($('prob'));$('kind').value=current.kind;$('route').value=current.mode;
  samplingLabel();changeKind();dirty();
}
function pendingG(){return $('n').valueAsNumber!==current.g.n || $('p').valueAsNumber!==current.p;}
function dirty() {
  const g=pendingG(),h=current.kind==='random'&&$('ph').valueAsNumber!==current.ph;
  $('drawG').classList.toggle('pending',g);
  $('drawH').classList.toggle('pending',h);
  $('minus').disabled=!!current.F || $('n').valueAsNumber<=1;
  $('plus').disabled=!!current.F || $('n').valueAsNumber>=64;
  if(g||h)stop();
  transport();
}
function initialSlide(){const f={kind:'input',data:{},i:0};return {kind:'input',num:0,a:f,b:f};}
function load(data,keepG=false,keepH=false) {
  stop();wantPlay=false;aligned=true;canonicalIDs=false;at=0;limit=60000;
  const original=current?.positions||[];
  current={...data,result:null,positions:[data.g,data.h].map((graph,k)=>{
    if(k?keepH:keepG) return original[k];
    return data.sample?Diagram.preset(graph,data.sample,k):Diagram.layout(graph,Math.floor(Math.random()*0x7fffffff));
  })};
  slides=[initialSlide()];
  pinned=hover=null;
  $('guide-list').hidden=true;$('toast').hidden=true;
  setParameters();prepare();
}
function example(id) {
  const sample=Samples.preset(id);
  load({...sample,ph:sample.p,sample:id});
}
function drawPair(n,p,F){
  const g=Samples.random(n,p,Math.random,F);
  const kind=current.kind,ph=kind==='random'?readNum('ph'):p;
  const h=kind==='manual'?current.h:Samples.generate(g,kind,ph);
  load({g,h,p,ph,F,kind,mode:current.mode,sample:''},false,kind==='manual');
}
function sampleG(){
  try {
    drawPair(readNum('n'),readNum('p'),current.F);
    return true;
  } catch(e){notify(message(e));return false;}
}
function sampleH() {
  const kind=$('kind').value;
  if(kind==='manual'){ $('kind').value=current.kind;changeKind();editor(1);return false; }
  try {
    const ph=kind==='random'?readNum('ph'):current.ph;
    const h=Samples.generate(current.g,kind,ph);
    const nDraft=$('n').value,pDraft=$('p').value;
    load({...current,h,kind,ph,sample:''},true);
    $('n').value=nDraft;$('p').value=pDraft;$('prob').value=pDraft;
    markRange($('prob'));dirty();
    return true;
  } catch(e){
    $('kind').value=current.kind;changeKind();notify(message(e));return false;
  }
}

function dispose() {
  job++;
  clearTimeout(jobTimer);
  if(engine)engine.terminate();
  engine=null;running=false;
}
function prepare(){
  dispose();failure='';running=true;
  const id=job, args=[current.g,current.h,current.mode,limit];
  render();
  function done(res) {
    if(job!==id)return;
    dispose();
    if(res.error) {
      failure=res.error;wantPlay=false;
    } else {
      try {
        const frames=Playback.build(current.g,current.h,res);
        current.result=res;slides=frames;
      } catch(e) { console.error(e);failure='TRACE';wantPlay=false; }
    }
    render();if(wantPlay){wantPlay=false;play();}
  }
  // Inline source avoids the file:// origin restriction on local worker files.
  try {
    const code='const solver=('+createGraphSolver.toString()+')();'+
      'onmessage=({data})=>{try{postMessage(solver.solve(...data))}catch(e){postMessage({error:e.message})}}';
    const url=URL.createObjectURL(new Blob([code],{type:'text/javascript'}));
    try { engine=new Worker(url); } finally { URL.revokeObjectURL(url); }
    engine.onmessage=e=>done(e.data);
    engine.onerror=e=>{e.preventDefault();done({error:'WORKER'});};
    engine.postMessage(args);
    jobTimer=setTimeout(()=>{if(job===id&&running){render();}},650);
  } catch {done({error:'WORKER'});}
}

function stop() {clearTimeout(timer);playing=false;wantPlay=false;}
function jump(i,auto=false) {
  if(!auto)stop();
  const was=slides[at]?.kind;
  at=Math.min(Math.max(0,i),slides.length-1);
  if(!auto||at===slides.length-1)stop();
  pinned=hover=null;
  const now=slides[at].kind;
  if(now==='result'&&was!=='result'){aligned=true;canonicalIDs=false;}
  render((was==='result')!==(now==='result'));
  if(playing)schedule();
}
function schedule(){
  clearTimeout(timer);
  timer=setTimeout(()=>jump(at+1,true),1300/playbackRate());
}
function play(){
  if(playing){stop();transport();return;}
  if(pendingG()) { if(sampleG()) {wantPlay=true;transport();}return; }
  if(current.kind==='random'&&$('ph').valueAsNumber!==current.ph){
    if(sampleH()) {wantPlay=true;transport();}return;
  }
  if(running){wantPlay=true;transport();return;}
  if(failure){limit=Math.min(1000000,limit*4);wantPlay=true;prepare();return;}
  if(at===slides.length-1)jump(0);
  playing=true;
  if(at===0)jump(1,true);
  else {transport();schedule();}
}

function transport(){
  const max=slides.length-1,final=max>0&&at===max;
  const pending=pendingG()||(current.kind==='random'&&$('ph').valueAsNumber!==current.ph);
  const iconName=pending?'play':running?'restart':failure?'refresh':playing?'pause':final?'restart':'play';
  const name=pending?t('抽取并演示','Draw & play'):running?t('计算中','Preparing'):failure?t('重新尝试','Retry'):playing?t('暂停演示','Pause'):
    final?t('重新演示','Replay'):at?t('继续演示','Resume'):t('开始演示','Start');
  $('play').innerHTML=icon(iconName)+'<span>'+name+'</span>';
  $('play').classList.toggle('busy',running&&!pending);
  $('play').disabled=running&&wantPlay;
  $('home').disabled=$('prev').disabled=!at;
  $('next').disabled=$('end').disabled=!max||final;
  $('steps').disabled=!max;
  $('progress').disabled=!max;
  $('progress').max=max||1;$('progress').value=at;markRange($('progress'));
  $('progress').setAttribute('aria-valuetext',at+' / '+max);
  $('ticks').innerHTML=max>1&&max<=30?Array.from({length:max-1},(_,i)=>
    `<i class="${i<at?'past':''}" style="left:${(i+1)/max*100}%"></i>`).join(''):'';
  $('number').textContent=at+' / '+max;
  $('steps').setAttribute('aria-expanded',!$('guide-list').hidden);
  $('steps').querySelector('span').textContent=$('guide-list').hidden?t('查看步骤','All steps'):t('收起步骤','Hide steps');
}
function coords(k){
  if(k===1&&slides[at].kind==='result'&&aligned){
    const target=[];
    current.result.mapping.forEach((v,u)=>{target[v]=current.positions[0][u];});
    return target;
  }
  return current.positions[k];
}
function vertexLabel(k,v){
  const m=views[k].m;
  return sideName(k)+' '+v+(m.label?' · '+t('规范编号 ','canonical ID ')+m.label[v]:'')+
    ' · '+t('度数 ','degree ')+m.adj[v].length;
}
function inspection(k,v) {
  const m=views[k].m, d=m.data, name=sideName(k)+' '+v, s=slides[at], a=m.adj[v];
  const msg=bits=>bits[0]===0?t('种子 ','seed ')+bits[1]:[bits[1]?`S${bits[2]} · ${bits[1]}`:'',bits[3]?`S${bits[4]} · ${bits[3]}`:''].filter(Boolean).join(' / ');
  if(s.kind==='two')return name+'  ·  '+t('邻居度数','Neighbor degrees')+' ['+Playback.textList(d.degreeBags[v])+']';
  if(s.kind==='select')return name+'  ·  '+t('收到的局部色号','Local colors received')+' ['+Playback.textList(d.bags[v])+']';
  if(s.kind==='batch'&&d.active.includes(v))return name+'  ·  '+t('当前色类有 ','Current class size ')+d.active.filter(w=>d.color[w]===d.color[v]).length+t(' 个点','');
  if(s.kind==='parts' || s.kind==='trial') {
    const group=m.group.find(a=>a.includes(v));
    if(group) return name+'  ·  '+(s.kind==='parts'?t('同一分量','Component'):t('同一色类','Color class'))+' ['+Playback.textList([...group].sort((x,y)=>x-y))+']';
  }
  if((s.kind==='search'||s.kind==='restore') && d.order.includes(v)) return name+'  ·  '+t('访问次序 ','Position ')+(d.order.indexOf(v)+1)+' / '+d.order.length;
  if(s.kind==='canonical'||s.kind==='result'){
    const c=d.label[v];
    const head=name+'  →  '+t('规范编号 ','canonical label ')+c;
    if(s.kind==='canonical') return head+'  ·  '+t('邻居 ','neighbors ')+Playback.textList(a.map(x=>d.label[x]).sort((a,b)=>a-b));
    return head;
  }
  if(s.kind==='seeds'&&d.branch.includes(v))return name+'  ·  '+t('叶邻居 ','Leaves ')+d.leaves[v]+
    (d.seeds.includes(v)?'  ·  S'+(d.seeds.indexOf(v)+1):d.valid.includes(v)?t('  ·  类型重复','  ·  Repeated type'):d.candidates.includes(v)&&!d.skipped?t('  ·  邻域有环','  ·  Cyclic neighborhood'):'');
  if(['message','names'].includes(s.kind)&&d.branch.includes(v)){
    const chi=(d.colors||d.chi)?.[v];
    return name+'  ·  '+(chi&&msg(chi)||t('暂无消息','No message'));
  }
  if(m.kernel) {
    const list=m.kernel.paths.filter(p=>p.inside.includes(v));
    if(list.length) {
      const p=list[0];
      return t('压缩路径 ','Path ')+[p.u,...p.inside,p.v].join(' — ');
    }
    if(m.kernel.branch.includes(v)) {
      const nb=m.kernel.paths.flatMap(p=>[...(p.u===v?[p.v]:[]),...(p.v===v?[p.u]:[])]);
      return name+'  ·  '+t('核邻居 ','Kernel neighbors ')+Playback.textList(nb);
    }
  }
  return name+'  ·  '+t('度数 ','degree ')+a.length+'  ·  '+t('邻居 ','neighbors ')+(a.length?Playback.textList(a,9):'∅');
}
function point(k,v,lock){
  if(lock || !pinned)items('.chosen-edge').forEach(x=>x.classList.remove('chosen-edge'));
  if(lock) {
    if(playing){stop();transport();}
    hover=null;
    pinned=v===null||(pinned&&pinned.k===k&&pinned.v===v)?null:{k,v};
  } else hover=v===null?null:{k,v};
  focusPoints();
}
function focusPoints(){
  const f=pinned||hover, s=slides[at], pair=[null,null];
  if(f){
    const {k,v}=f;
    pair[k]=v;
    if(s.kind==='result'){
      pair[1-k]=k?current.result.mapping.indexOf(v):current.result.mapping[v];
    } else if(s.kind==='canonical') {
      pair[1-k]=views[1-k].m.label.indexOf(views[k].m.label[v]);
    }
  }
  views.forEach((view,j)=>view.focus(pair[j],pair[j]===null?'':inspection(j,pair[j]),f?.k!==j));
  const badge=$('match-readout');
  if(badge)badge.textContent=pair.every(v=>v!==null)?'G '+pair[0]+' ↔ H '+pair[1]:t('点选顶点核验映射','Select a vertex to check its image');
}
function move(k,v,position) {
  if(playing){stop();transport();}
  if(slides[at].kind==='result'&&aligned&&k===1) {v=current.result.mapping.indexOf(v);k=0;}
  current.positions[k][v]=position;
  for(const j of [0,1])views[j].locate(coords(j),false);
}
function overlay(s,j,model){
  const d=model.data, kind=s.kind, out=[];
  if(model.work)out.push(t('补图','Complement'));
  if(kind==='degrees')out.push(t('度数分组','Degrees'));
  if(kind==='peel')out.push(t('剩余 ','Left ')+(model.n-d.removed.length));
  if(kind==='kernel')out.push(t('分支点 ','Branches ')+d.branch.length);
  if(kind==='seeds')out.push(t('种子 ','Seeds ')+d.seeds.length);
  if(kind==='message')out.push(t('收到 ','Received ')+(s.held[j]?0:d.hits.length));
  if(kind==='names')out.push(t('已命名 ','Named ')+d.named.length);
  if(['two','select'].includes(kind))out.push(t('色类 ','Classes ')+new Set(d.color).size);
  if(kind==='batch')out.push(t('本批固定 ','New fixed ')+d.batch.length);
  if(kind==='parts')out.push(t('分量 ','Components ')+d.parts.length);
  if(kind==='trial')out.push(d.trial?t('试选点 ','Choice ')+d.trial.chosen:t('无需分支','No branching'));
  if(kind==='search')out.push(d.visits?t('搜索节点 ','Search nodes ')+d.visits:t('直接排序','Direct order'));
  if(kind==='canonical'||(kind==='result'&&canonicalIDs))out.push(t('规范编号','Canonical IDs'));
  if(kind==='result'&&!canonicalIDs)out.push(t('原编号','Original IDs'));
  if(kind==='canonical'&&s.reject)out.push(model.missing?t('缺边','Absent'):t('有边','Present'));
  return out.join(' · ');
}
function draw(motion){
  const s=slides[at];
  views.forEach((view,j)=>{
    const m=Playback.visual(s,j,current,canonicalIDs);
    view.draw(m,coords(j),motion);
    if(j===0 && s.kind==='input' && current.F){
      const adj=GL.adjacency(current.F);
      for(const {a,b,item} of view.shapes) item.classList.add(adj[a].includes(b)?'in-f':'outside-f');
    }
    const badge=overlay(s,j,m);
    view.note.hidden=!badge;view.note.textContent=badge;
    const stats=$('stats'+sideName(j)), g=j?current.h:current.g, count=m.work?m.edges.length:g.edges.length;
    const sizes=s.kind==='size', conflict=sizes&&s.reject;
    stats.classList.toggle('checking',sizes&&!s.reject);
    stats.innerHTML=`<span class="${conflict&&current.g.n!==current.h.n?'conflict':''}">${g.n} ${t('个顶点',g.n===1?'vertex':'vertices')}</span><b>·</b><span class="${conflict&&current.g.edges.length!==current.h.edges.length?'conflict':''}">${count} ${t('条边',count===1?'edge':'edges')}</span>`;
    stats.title=m.work?t('补图规模','Complement size'):t('原图规模','Input graph size');
  });
  focusPoints();
}
function evidence(s) {
  const zone=$('extra'),d=s.a.data;
  zone.innerHTML=''; zone.hidden=true;
  function add(cls,label){
    const node=document.createElement('span');node.className=cls;node.textContent=label;
    zone.append(node);zone.hidden=false;return node;
  }
  function legend(cls,label){
    add('legend '+cls,label);
  }
  if(s.kind==='result'){
    const ui=`<div class="switches"><label><input type="checkbox" id="align" ${aligned?'checked':''}>${t('对齐布局','Align layouts')}</label>
      <label><input type="checkbox" id="canonical" ${canonicalIDs?'checked':''}>${t('显示规范编号','Canonical IDs')}</label></div>`;
    zone.innerHTML=ui;
    add('mono','').id='match-readout';
    $('align').onchange=e=>{aligned=e.target.checked;draw(true);};
    $('canonical').onchange=e=>{canonicalIDs=e.target.checked;draw(false);};
    return;
  }
  if(s.kind==='canonical'&&s.reject) {
    const e=s.evidence;
    add('mono conflict',t('规范点对 ','Canonical pair ')+Playback.pair([e.u,e.v])+
      (e.inG?t(' 在 G 中相邻，在 H 中不相邻。',' is present in G and missing in H.'):t(' 在 H 中相邻，在 G 中不相邻。',' is present in H and missing in G.')));
    return;
  }
  if(s.kind==='input'&&current.sample&&current.sample!=='intro')add('sample',t('示例 · ','Example · ')+nameOf(current.sample));
  if(s.kind==='input'&&current.F){
    const {F,p}=current;
    const count=F.edges.length,pairs=F.n*(F.n-1)/2;
    legend('in-f',t('G 中来自 F 的边','Edges of G in F')+' · p = '+decimal(p));
    legend('outside-f',t('G 中其余的边','Other edges of G')+' · 1−p = '+decimal(1-p));
    add('hint',t('期望边数','Expected edges')+' μ = '+decimal(p*count+(1-p)*(pairs-count)));
  }
  if(s.kind==='input'&&current.mode==='paper') add('notice',t('原型的对照阈值在此规模下不会选出种子。','The legacy cutoffs select no seeds at this scale.'));
  if(s.kind==='input'&&current.kind==='manual'&&!current.sample&&!current.F) add('sample',t('自定义图对 · 更改 n 和 p 后可重新抽取 G','Custom pair · n and p apply to the next sample of G'));
  if(s.kind==='input'&&['seeds','refinement'].includes(current.sample)) add('hint',current.mode==='refine'?
    t('切换到自动路线，可以看这对图的种子传播。','Switch to automatic mode to see seed propagation on this pair.'):
    t('切换到颜色细化，可以对照同一图对的另一条路线。','Switch to refinement to compare the other route.'));
  if(s.kind==='degrees') {
    const colors=[...new Set(d.degrees)].sort((a,b)=>a-b);
    if(colors.length<=9 && !s.reject)for(const x of colors){
      const idx=d.degrees.indexOf(x);
      const token=add('legend dot',t('度 ','Degree ')+x+' × '+d.degrees.filter(y=>y===x).length);
      token.style.setProperty('--swatch',Diagram.shade(s.colors[0][idx]));
    } else if(!s.reject)add('hint',t('点选一个顶点查看它的度数。','Select a vertex to inspect its degree.'));
    else legend('red',t('数量不同的度数组','Mismatched degree class'));
  }
  if(['two','select','batch'].includes(s.kind)) {
    if(s.kind==='select')legend('gold',t('发送颜色的点','Selected senders'));
    if(s.kind==='batch'&&d.batch.length)legend('gold',t('本批单点色','New singleton colors'));
    if(s.kind==='batch'&&d.fixed.length)legend('ghost',t('已经固定','Already fixed'));
    add('hint',t('颜色仅作提示，点选可读记录。','Color is a guide. Select a vertex to inspect the record.'));
  }
  if(s.kind==='peel'){
    legend('red',t('本轮移走','Removed now'));legend('ghost',t('先前移走','Removed earlier'));
  }
  if(s.kind==='kernel'){
    if(d.paths.some(p=>p.inside.length))legend('dash',t('压缩路径','Compressed path'));
    if(d.cycles.length)legend('solid',t('纯环','Cycle component'));
    if(d.branch.length)legend('core',t('分支点','Branch vertex'));
  }
  if(s.kind==='seeds'){
    if(d.candidates.length)legend('gold',t('种子候选','Candidate'));
    if(d.seeds.length)legend('seed',t('已选种子','Seed'));
    add('hint',t(`叶邻居门槛 ${d.threshold} · 检查半径 ${d.inspect}`,`Leaf threshold ${d.threshold} · inspection radius ${d.inspect}`));
  }
  if(s.kind==='message'){
    legend('seed',t('消息源','Seed'));legend('gold',t('收到新消息','New message'));
    const hit=d.hits[0];if(hit&&!s.held[0]) add('mono',`G  ${hit[0]} → ${hit[1]}  ·  S${hit[2]}`);
  }
  if(s.kind==='names'&&(d.rest.length||s.b.data.rest.length))legend(s.reject?'red':'purple',t('需要精确比较的分支点','Unresolved branch vertices'));
  if(s.kind==='parts')add('hint',t('相同大小的分量共用一种颜色。点选顶点查看所在分量。','Components of the same size share a color. Select a vertex to see its component.'));
  if(s.kind==='trial'){
    legend('gold',t('试选的点','Trial vertex'));
    for(const [j,frame] of [s.a,s.b].entries()){
      const a=frame.data.trial;
      if(a)add('mono',sideName(j)+' ['+Playback.textList(a.cells.map(c=>c.length))+']');
    }
    add('hint',t('数字和颜色都表示色类大小。','Numbers and colors indicate class sizes.'));
  }
  if(s.kind==='search'||s.kind==='restore'){
    add('hint',s.kind==='search'?t('剩余顶点次序','Residual order'):t('完整访问次序','Full traversal'));
    for(const [j,frame] of [s.a,s.b].entries())add('mono',sideName(j)+' ['+Playback.textList(frame.data.order,10)+']');
  }
  if(s.kind==='canonical'&&!s.reject)add('mono',t('按规范编号排序  ','Canonical order  ')+d.edges.slice(0,6).map(Playback.pair).join('  ')+(d.edges.length>6?' …':'')+(d.edges.length?'':' ∅'));
}
function guide(){
  const list=$('guide-list');if(list.hidden)return;
  list.innerHTML='';
  slides.forEach((s,i)=>{
    const el=document.createElement('button');
    const [title]=Playback.describe(s,t,current);
    el.innerHTML=`<span>${String(i).padStart(2,'0')}</span>${esc(title)}`;
    el.classList.toggle('chosen',i===at);if(i===at)el.setAttribute('aria-current','step');
    el.onclick=()=>{
      jump(i);
      if($('stage').getBoundingClientRect().top<0)$('stage').scrollIntoView({block:'start'});
    };
    list.append(el);
  });
}
function render(motion=false) {
  const s=slides[at], yes=s.kind==='result', final=yes||s.reject;
  const [title,desc]=Playback.describe(s,t,current);
  const mark=$('indicator');
  mark.className='comparison'+(yes?' yes':s.reject?' no':'');
  mark.innerHTML=yes?'≅':s.reject?'≇':'≅<sup>?</sup>';
  $('player').classList.toggle('yes',yes);$('player').classList.toggle('no',!!s.reject);
  $('step-title').textContent=title;
  $('explain').textContent=desc;
  $('subline').textContent=at?(final?t('判定结果','Result'):t('步骤 ','Step ')+at+'  /  '+(slides.length-1)+'   ·   '):'';
  if(at&&!final) {
    if(s.kind==='degrees')$('subline').append(t('原型预检','Prototype precheck'));
    else if(['trial','search'].includes(s.kind))$('subline').append(t('精确排序 · 原型实现','Exact ordering · prototype'));
    else if(!s.num)$('subline').append(t('细化与分量排序 · 原型实现','Refinement and ordering · prototype'));
    else {
      const link=document.createElement('a');
      link.href='../Paper/main.pdf#page='+paperPages[s.num];link.target='_blank';link.rel='noopener';
      link.textContent=t('算法 ','Algorithm ')+s.num;
      link.title=t('在论文中查看算法','Open algorithm in the paper');$('subline').append(link);
    }
  }
  $('result').hidden=!final;
  evidence(s);
  if(running||failure){
    $('extra').hidden=false;
    if(failure) {
      $('step-title').textContent=t('尚未判定','No verdict');
      $('explain').textContent=failure==='LIMIT'?t('本次搜索达到演示预算。可重试以提高搜索上限，或修改输入。','Search reached the demo budget. Retry with a larger limit or choose another input.'):
        failure==='cancel'?t('计算已停止。可以重试或更换输入。','Computation stopped. Retry or change the input.'):
        t('无法完成计算。请使用支持 Web Workers 的现代浏览器，或重试。','The computation could not finish. Retry in a browser with Web Worker support.');
      $('extra').hidden=true;
    } else {
      $('extra').innerHTML=`<span>${t('正在计算演示步骤…','Computing the trace…')}</span><button class="text-btn" id="cancelJob">${t('停止','Stop')}</button>`;
      $('cancelJob').onclick=()=>{dispose();stop();failure='cancel';render();};
    }
  }
  transport(); draw(motion);guide();
}

function open(title,body,variant=''){
  stop();transport();
  $('modal-title').textContent=title;modal.className=variant;
  $('modal-body').innerHTML=body;modal.showModal();
  $('modal-body').scrollTop=0;
}
function save(name,txt,type='text/plain') {
  const url=URL.createObjectURL(new Blob([txt],{type}));
  const a=document.createElement('a');a.download=name;a.href=url;a.click();setTimeout(()=>URL.revokeObjectURL(url),2000);
}
function decimal(x){
  const rounded=Number(x.toPrecision(10));
  // Keep a probability strictly below one distinguishable from the endpoint.
  return String(x<1 && rounded===1 ? x : rounded);
}
function samplingDialog(){
  const n=$('n').valueAsNumber;
  let order=Number.isInteger(n)&&n>=1&&n<=64?n:current.g.n;
  const proposed=order===current.g.n?current.g:(order>=3?Samples.cycle(order):{n:order,edges:[]});
  const initial=current.F||proposed;
  open(t('独立取边','Edge sampling'),`
    <div class="laws">
      <label><input type="radio" name="law" value="uniform" ${current.F?'':'checked'}>${t('统一概率 p','One probability p')}</label>
      <label><input type="radio" name="law" value="fixed" ${current.F?'checked':''}>${t('按固定图 F 取边','Fixed graph F')}</label>
    </div>
    <p id="law-description"></p>
    <div id="template-controls">
      <div class="template-tools">
        <label for="template-edges">${t('F 的边表','Edges of F')}</label>
        <button id="use-source" class="text-btn">${t('用当前 G','Use current G')}</button>
        <button id="use-cycle" class="text-btn" ${order<3?'disabled':''}>${t('用环','Cycle')}</button>
        <button id="use-complete" class="text-btn">${t('用完全图','Complete graph')}</button>
      </div>
      <div class="template-grid">
        <textarea id="template-edges" spellcheck="false" maxlength="40000">${esc(Samples.format(initial))}</textarea>
        <svg id="template-preview" viewBox="0 0 202 176" role="img" aria-label="${t('固定图 F','Fixed graph F')}"></svg>
      </div>
      <p class="muted">${t('首行写 n 或 n m，随后每行一条边，编号从 0 开始。重抽时保留 F。','Start with n or n m, then one edge per line. Labels start at 0. Resampling keeps F fixed.')}</p>
    </div>
    <div class="model-params">
      <label for="model-p" class="math">p</label>
      <input type="range" id="model-range" min="0" max="1" step="0.01" aria-label="${t('取边概率滑块','Sampling probability slider')}">
      <input type="number" id="model-p" min="0" max="1" step="any" inputmode="decimal">
    </div>
    <output id="sampling-mean" for="template-edges model-p"></output>
    <p class="error" role="alert" id="sampling-error" hidden></p>
    <div class="form-actions">
      <a class="text-btn" href="../Paper/main.pdf#page=2" target="_blank" rel="noopener">${t('定理 1 和 2','Theorems 1 and 2')} ${icon('external')}</a>
      <button id="sample-apply" class="btn primary">${icon('refresh')}${t('抽取 G','Sample G')}</button>
    </div>`,'sampling-dialog');
  const prob=$('model-p'),slider=$('model-range'),field=$('template-edges'),preview=$('template-preview');
  const error=$('sampling-error'),mean=$('sampling-mean');
  prob.value=$('p').value;
  const fixed=()=>modal.querySelector('[name=law]:checked').value==='fixed';
  function explain(e) {
    error.hidden=false;error.textContent=message(e);
  }
  function settings(){
    const F=fixed()?Samples.parse(field.value):undefined;
    return {F,n:F?F.n:readNum('n'),p:readNum('model-p')};
  }
  function update(){
    const two=fixed();
    $('template-controls').hidden=!two;
    $('law-description').textContent=two?
      t('各点对独立取边。F 中的边取入概率为 p，其余点对为 1−p。定理 2 的时间界要求 D/n ≤ p ≤ 1−D/n。','Sample pairs independently with probability p on edges of F and 1−p elsewhere. The time bound in Theorem 2 requires D/n ≤ p ≤ 1−D/n.'):
      t('每个点对独立地以概率 p 取为边。这相当于取 F 为完全图。','Sample each pair independently with probability p. This is the special case where F is complete.');
    slider.value=prob.value; markRange(slider);
    error.hidden=true;mean.value='';preview.replaceChildren();
    try {
      const {F,n,p}=settings(),pairs=n*(n-1)/2;
      const count=F?F.edges.length:pairs;
      if(F){
        order=F.n;
        $('use-cycle').disabled=order<3;
        const pts=Array.from({length:n},(_,v)=>{
          const angle=2*Math.PI*v/n;
          return n===1?[101,88]:[101+75*Math.sin(angle),88-75*Math.cos(angle)];
        });
        const edges=F.edges.map(([a,b])=>`M${pts[a]} L${pts[b]}`).join(' ');
        const radius=n<=16?10:Math.min(6,180/n);
        preview.innerHTML=`<path d="${edges}" stroke="#83a9a3" stroke-width="${n>24?.65:1.5}" fill="none"/>`+
          pts.map(([x,y],i)=>`<circle cx="${x}" cy="${y}" r="${radius}" fill="#086c61" stroke="white"/>`+
            (n<=16?`<text x="${x}" y="${y}" dy=".35em" text-anchor="middle" font-size="11" fill="white">${i}</text>`:'')).join('');
      }
      const mu=p*count+(1-p)*(pairs-count);
      const term=F?`${count} × ${decimal(p)} + ${pairs-count} × ${decimal(1-p)}`:`${pairs} × ${decimal(p)}`;
      const sign=Math.abs(Number(decimal(mu))-mu)>Number.EPSILON*mu*2?'≈':'=';
      mean.value=`n = ${n}   ·   ${t('期望边数','Expected edges')} μ = ${term} ${sign} ${decimal(mu)}`;
    } catch(e) {explain(e);}
  }
  items('[name=law]',modal).forEach(r=>r.onchange=update);
  $('use-source').onclick=()=>{field.value=Samples.format(current.g);update();};
  $('use-cycle').onclick=()=>{field.value=Samples.format(Samples.cycle(order));update();};
  $('use-complete').onclick=()=>{field.value=Samples.format(GL.complement({n:order,edges:[]}));update();};
  field.oninput=prob.oninput=update;
  slider.oninput=()=>{prob.value=slider.value;update();};
  $('sample-apply').onclick=()=>{
    try {
      const {F,n,p}=settings();
      drawPair(n,p,F);
      modal.close();
    } catch(e){explain(e);error.scrollIntoView({block:'center'});}
  };
  prob.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();$('sample-apply').click();}};
  update();
}
function editor(j) {
  const which=sideName(j),g=j?current.h:current.g;
  open(t('编辑图 ','Edit graph ')+which,
    `<p>${t('首行输入顶点数 n，也可写 n m。之后每行一条无向边，顶点编号从 0 到 n−1。','Start with n or n m, then enter one undirected edge per line. Vertices are numbered from 0 to n−1.')}</p>
    <textarea id="edge-input" spellcheck="false" maxlength="40000" aria-label="${t('无向边表','Edge list')}">${esc(Samples.format(g))}</textarea>
    <p class="muted">${t('应用后保留另一张图，最多支持 64 个顶点。','Apply to this graph only. Up to 64 vertices.')}</p>
    <p class="error" id="input-error" role="alert" hidden></p>
    <div class="form-actions"><button id="save-edges" class="btn">${icon('download')}${t('下载边表','Download')}</button>
    <button id="apply-edges" class="btn primary">${icon('check')}${t('应用修改','Apply')}</button></div>`);
  const value=()=>{
    try {return Samples.parse($('edge-input').value);}
    catch(e) { $('input-error').hidden=false;$('input-error').textContent=message(e);return null; }
  };
  $('edge-input').oninput=()=>$('input-error').hidden=true;
  $('save-edges').onclick=()=>{const v=value();if(v)save(which+'.txt',Samples.format(v)+'\n');};
  $('apply-edges').onclick=()=>{
    const v=value();if(!v)return;
    modal.close();
    load({...current,[j?'h':'g']:v,F:j?current.F:undefined,kind:'manual',sample:''},j===1,j===0);
  };
}
function evidenceDialog(){
  const r=current.result, s=slides[at], labels=r.canonical.label;
  const can=r.canonical, other=r.other, map=r.mapping;
  const inverse=other?other.label.reduce((a,v,i)=>{a[v]=i;return a;},[]):[];
  const about=Playback.describe(s,t,current);
  const caption=r.isomorphic?t('同构映射','Vertex mapping'):t('判定证据','Certificate');
  const pairs=map?labels.map((c,v)=>`<button data-map="${v}" title="π_G(${v}) = π_H(${map[v]}) = ${c}"><b>${v}</b> ${icon('arrow')} <strong>${map[v]}</strong></button>`).join(''):'';
  const table=(title,caption,content)=>`<section class="data"><h3>${title}</h3><p>${caption}</p><div class="values mono">${content}</div></section>`;
  const labelList=arr=>arr.map((x,i)=>`<span>${i} → ${x}</span>`).join(' ');
  const edgeList=(arr,k)=>arr.map((e,i)=>{
    const conflict=s.evidence?.index===i;
    const x=k?inverse[e[0]]:labels.indexOf(e[0]);
    return `<button data-edge="${k},${x},${k?inverse[e[1]]:labels.indexOf(e[1])}" class="${conflict?'bad':''}">${Playback.pair(e)}</button>`;
  }).join(' ')||'∅';
  const title=t('原编号 → 规范编号','Original ID → canonical label');
  const caution=other?'':`<p class="muted">${t('H 在首次不符时即停止。G 的完整规范结果仍然保留。','H stopped at the first mismatch. The complete canonical result for G is retained.')}</p>`;
  open(caption,`<div class="verdict ${map?'verified':'conflict'}"><strong>${esc(about[0])}</strong><p>${esc(about[1])}</p></div>
    ${map?`<section class="data"><h3>σ = π<sub>H</sub>⁻¹ ∘ π<sub>G</sub></h3>
    <p>${t('点选一对编号回到图中。存在对称性时，合法的双射可能不唯一。','Select a pair to see it on the graphs. Symmetric graphs can have several valid mappings.')}</p>
    <div class="map-grid">${pairs}</div></section>`:''}
    ${caution}
    ${table('π<sub>G</sub>',title,labelList(labels))}
    ${other?table('π<sub>H</sub>',title,labelList(other.label)):''}
    ${table(t('G 的规范边表','Canonical edges of G'),t('点选一条边，在画布上核对。','Select an edge to locate it on the drawing.'),edgeList(can.edges,0))}
    ${other?table(t('H 的规范边表','Canonical edges of H'),'',edgeList(other.edges,1)):''}
    <div class="form-actions"><button id="save-json" class="btn primary">${icon('download')}${t('下载结果','Save result')} · JSON</button></div>`,'evidence-dialog');
  items('[data-map]',modal).forEach(el=>el.onclick=()=>{
    modal.close();canonicalIDs=false;render();pinned={k:0,v:+el.dataset.map};focusPoints();
  });
  items('[data-edge]',modal).forEach(el=>el.onclick=()=>{
    const [k,u,v]=el.dataset.edge.split(',').map(Number);
    modal.close();
    // A target may have stopped before G’s last stage. In that case inspect
    // the original lists, and do not pretend a certificate for H was computed.
    if(!other) {
      jump(0);
      notify(t(`规范边 ${el.textContent} 对应原图 G 的边 ${Playback.pair([u,v])}。`,
        `Canonical edge ${el.textContent} is ${Playback.pair([u,v])} in the original G.`));
    }
    else {canonicalIDs=true;render();}
    pinned={k,v:u};focusPoints();
    highlightPair(k,u,v);
  });
  $('save-json').onclick=()=>{
    save('graph-linear.json',JSON.stringify({G:current.g,H:current.h,mode:current.mode,
      sampling:current.F?{F:current.F,p:current.p}:undefined,
      isomorphic:r.isomorphic,mapping:r.mapping,canonical:can,canonicalH:other,
      rejectedBy:r.rejection,routeG:r.left.route,routeH:r.right.route||null},null,2),'application/json');
  };
}
function highlightPair(k,u,v) {
  const r=current.result;
  const match=(a,b)=> (a===u&&b===v)||(a===v&&b===u);
  const which=views[k];
  for(const s of which.shapes) if(match(s.a,s.b))s.item.classList.add('chosen-edge');
  if(r.mapping){
    const to=i=>k?r.mapping.indexOf(i):r.mapping[i];
    for (const s of views[1-k].shapes) {
      if((s.a===to(u)&&s.b===to(v))||(s.a===to(v)&&s.b===to(u)))s.item.classList.add('chosen-edge');
    }
  }
}
function examples(){
  const notes={
    intro:t('14 个顶点，观察规范编号怎样给出双射。','Track the bijection on a 14-vertex graph.'),
    template:t('固定一个十点环 F。环边的取边概率为 0.85，其余点对为 0.15。','Use a 10-cycle F. Its edges have probability 0.85 and other pairs 0.15.'),
    switched:t('两条边交换端点，路径的度数序列不变。','Exchange endpoints on a six-vertex path.'),
    seeds:t('为 Heawood 图添三片叶，追踪三颗种子的消息。','Trace three seeds in a Heawood graph with three extra leaves.'),
    refinement:t('同一张 17 点图，观察选色和三批单点传播。','On the same 17 vertices, select classes and name three batches.'),
    regular:t('立方体与莫比乌斯梯图的每个点都有三个邻居。','The cube and the Möbius ladder both have degree three everywhere.'),
    dense:t('先在补图上计算，再用原图的边输出结果。','Compute on the complement and return to the original edges.'),
    trees:t('没有分支点时，怎样排序挂树、自由树和环？','Order attached trees, free trees and cycles without any branch vertices.'),
    pentagon:t('右图取左图的补图。五条边完全不同，能靠重标号重合吗？','The target consists of exactly the five missing edges. Can a relabeling match them?')
  };
  const preview=key=>{
    const g=Samples.preset(key).g, pts=Diagram.preset(g,key,0);
    return `<svg class="mini" viewBox="0 0 600 360" aria-hidden="true">${g.edges.map(([u,v])=>`<path d="M${pts[u]} L${pts[v]}"/>`).join('')}${pts.map(p=>`<circle cx="${p[0]}" cy="${p[1]}" r="19"/>`).join('')}</svg>`;
  };
  open(t('选择示例图对','Choose an example pair'),`<p>${t('选择后载入固定图对和对应的演示路线。','Each example loads a fixed graph pair and a suitable route.')}</p>
    <div class="examples">${Object.entries(notes).map(([key,desc])=>`<button data-example="${key}" class="example ${key===current.sample?'active':''}">${preview(key)}<span><strong>${nameOf(key)}</strong><small>${desc}</small></span>${icon('next')}</button>`).join('')}</div>`,'examples-dialog');
  items('[data-example]',modal).forEach(el=>el.onclick=()=>{modal.close();example(el.dataset.example);});
}
function help(){
  const rows=[
    [1,t('比较与最终核验','Comparison and verification'),t('先给 G 做规范标号，再按记录检查 H。演示并排回放可比的步骤。即使中途取过补图，最终也比较原图的规范边表。','First label G and check H against the record. The demo replays comparable stages together. The final comparison always uses the original graphs.')],
    [2,t('2 核与压缩路径','The 2-core and paths'),t('反复移去度数小于 2 的点，再压缩核中内部顶点度数为 2 的路径，保留平行路径、环和挂树。','Peel vertices of degree below two. Compress degree-two paths in the core, keeping parallel paths, cycles and attached trees.')],
    [3,t('种子消息','Seed messages'),t('用带叶标记的局部树识别种子。消息不沿原边立即折返，每点保留从不同入射弧到达的至多两条消息，来源可以相同。','Use distinct local trees with leaf marks to identify seeds. Messages never immediately reverse. Keep up to two arrivals on distinct arcs, possibly from the same seed.')],
    [4,t('分批发送颜色','Disjoint batches'),t('每批取完整色类。发送过的点退出，尚未使用的邻居按收到的记录分组。','Send colors from whole classes in disjoint batches. Remove each batch and group unused neighbors by their messages.')],
    [5,t('按度数的奇偶性分组','Degree parity'),t('先按度数的奇偶性划分两侧，再分别在各侧内部划分。用算法 4 在两侧为顶点命名。','Split by degree parity, repeat within each side and use Algorithm 4 to name vertices on both sides.')],
    [6,t('稠密块变换','Changing dense blocks'),t('利用色类内的邻居计数作块变换，在两次细化快照中控制度数和分量。','Use neighbor counts in color classes to change dense blocks. Two stages of refinement control how components join.')],
    [7,t('分阶段排序','Ordering components'),t('逐步提高规模上限。为足够小的分量精确排序，保留其余顶点进入下一阶段。','Raise the size limit in phases. Order small components exactly and keep the other vertices for the next phase.')]
  ];
  const links=list=>`<div class="guide-section">${list.map(([i,title,body])=>`<section><a href="../Paper/main.pdf#page=${paperPages[i]}" target="_blank" rel="noopener">${t('算法 ','Algorithm ')}${i}  ${icon('external')}</a><b>${title}</b><p>${body}</p></section>`).join('')}</div>`;
  open(t('怎样阅读演示','Reading this demonstration'),`
    <p>${t('同构要求一个保持所有点对相邻关系的双射。位置和编号可以改变，同色本身不足以证明对应关系。','An isomorphism is a bijection preserving adjacency for every pair. Positions and numbers can change. Equal colors alone do not prove a match.')}</p>
    <h3>${t('怎样抽取 G','Sampling G')}</h3>
    <p>${t('点 G 旁的取边菜单。默认让每个点对以概率 p 取为边。固定图 F 时，F 中的边以概率 p 取入 G，其他点对以概率 1−p 取入 G。p 为 1 时得到 F，为 0 时得到补图。','Use the menu beside G. By default every pair has probability p. With F fixed, use p on its edges and 1−p elsewhere. At p = 1 you get F and at p = 0 its complement.')}</p>
    <p>${t('所有点对独立抽样。求解器看不到 F、概率或重标号置换。演示允许尝试全部概率，定理 2 的时间界要求各取边概率都在 [D/n, 1−D/n] 内。','All pairs are sampled independently. The solver never sees F, the probabilities or the relabeling. You can try all probabilities here. Theorem 2 requires every probability to lie in [D/n, 1−D/n].')}</p>
    <a class="text-btn" href="../Paper/main.pdf#page=2" target="_blank" rel="noopener">${t('查看定理 1 和 2','Read Theorems 1 and 2')} ${icon('external')}</a>
    <h3>${t('比较与稀疏图步骤','Comparison and sparse graphs')}</h3>
    ${links(rows.slice(0,3))}
    <h3>${t('论文中的后续步骤','Further steps in the paper')}</h3>
    <p>${t('下面四个链接指向论文伪代码。网页和 Julia 原型另用选色、单点传播和分量搜索，回放中会标明原型步骤。','These four links lead to the paper’s pseudocode. The browser and Julia prototypes use their own class selection, singleton propagation and component search. The replay identifies these prototype steps.')}</p>
    ${links(rows.slice(3))}
    <h3>${t('路线与实现范围','Routes and scope')}</h3>
    <p>${t('默认先预检度数分布。工作图至多有 6n 条边时先试核分解，超出预算再走颜色细化。边更多时直接细化。同一图在不同路线下的规范编号可能不同。原型阈值选项保留早期版本的参数。','Automatic mode checks degrees first, tries the kernel for at most 6n working edges, and uses refinement for larger graphs or after a failed budget check. Modes can give different canonical labels. Legacy cutoffs retain the earlier prototype parameters.')}</p>
    <p>${t('论文在确定性 word RAM 模型下计算运行时间。回放中的一步可以包含许多次字操作，倍速只改变播放节奏。','The paper measures time on a deterministic word RAM. One replay step can cover many word operations. Playback speed only controls the animation.')}</p>
    <p>${t('网页支持 1–64 个顶点。网页原型使用比较排序和最坏可能耗时指数级的精确搜索，论文的期望时间界不适用于它。搜索超限时显示“尚未判定”。','The viewer accepts 1–64 vertices. It uses comparison sorting and exact search that can take exponential time. The expected time bounds do not apply to this prototype. A search limit gives no verdict.')}</p>`,'help-dialog');
}

function expand(j) {
  const old=expanded;
  expanded=old===j?null:j;
  for (const k of [0,1]) {
    const visible=k===expanded;
    const panel=$('panel'+sideName(k));
    panel.classList.toggle('big',visible);
    panel.inert=expanded!==null&&!visible;
    labelButton($('expand'+sideName(k)),visible?'reduce':'expand',
      (visible?t('还原 ','Restore '):t('放大 ','Expand '))+sideName(k));
  }
  document.body.classList.toggle('zooming',expanded!==null);
  document.querySelector('.top').inert=expanded!==null;
  $('player').inert=expanded!==null;
  if(expanded!==null) {stop();transport();}
  $('expand'+sideName(expanded??old)).focus({preventScroll:true});
}

$('close').onclick=()=>modal.close();
modal.addEventListener('click',e=>{
  if(e.target===modal){
    const box=modal.getBoundingClientRect();
    if(e.clientX<box.left||e.clientX>box.right||e.clientY<box.top||e.clientY>box.bottom)modal.close();
  }
});
$('examples').onclick=examples;
$('sampling').onclick=samplingDialog;
$('help').onclick=help;
$('result').onclick=evidenceDialog;
$('steps').onclick=()=>{
  const list=$('guide-list');
  list.hidden=!list.hidden;guide();transport();
  if(!list.hidden && list.getBoundingClientRect().top>innerHeight-48)
    $('player').scrollIntoView({block:'nearest'});
};
$('lang').onclick=()=>{
  lang=lang==='zh'?'en':'zh';
  try {localStorage.setItem('gl.lang',lang);}catch{}
  if(params.has('lang')){
    params.set('lang',lang);
    try {history.replaceState(null,'','?'+params+location.hash);} catch {}
  }
  staticText();render();
};
for (const j of [0,1]) {
  $('edit'+sideName(j)).onclick=()=>editor(j);
  $('expand'+sideName(j)).onclick=()=>expand(j);
}
$('stage').addEventListener('click',e=>{
  if(expanded!==null&&e.target===$('stage'))expand(expanded);
});
$('kind').onchange=()=>{changeKind();sampleH();};
$('drawG').onclick=sampleG;$('drawH').onclick=sampleH;
$('route').onchange=()=>{
  const mode=$('route').value;
  const draft=['n','p','ph','prob'].map(id=>[id,$(id).value]);
  load({...current,mode},true,true);
  for(const [id,value] of draft)$(id).value=value;
  markRange($('prob'));dirty();
};
$('minus').onclick=()=>{$('n').stepDown();dirty();};
$('plus').onclick=()=>{$('n').stepUp();dirty();};
$('prob').oninput=()=>{$('p').value=$('prob').value;markRange($('prob'));dirty();};
$('p').oninput=()=>{$('prob').value=$('p').value;markRange($('prob'));dirty();};
$('n').oninput=dirty;$('ph').oninput=dirty;
for(const key of ['n','p','ph'])$(key).addEventListener('keydown',e=>{
  if(e.key==='Enter'){e.preventDefault();if(key==='ph')sampleH();else sampleG();}
});
$('play').onclick=play;
$('prev').onclick=()=>jump(at-1);$('next').onclick=()=>jump(at+1);
$('home').onclick=()=>jump(0);$('end').onclick=()=>jump(slides.length-1);
$('progress').oninput=()=>jump(+$('progress').value);
function syncSpeed(){
  $('stage').style.setProperty('--speed',playbackRate());
  if(playing)schedule();
}
$('speed').onchange=syncSpeed;
document.addEventListener('keydown',e=>{
  if(modal.open||e.altKey||e.ctrlKey||e.metaKey)return;
  if(e.key==='Escape') {
    if(expanded!==null)expand(expanded);
    else if(pinned)point(0,null,true);
    else if(playing){stop();transport();}
    return;
  }
  if(expanded!==null||e.target.matches('input,textarea,select,[contenteditable]')||e.defaultPrevented)return;
  if(e.key===' ' && e.target.closest('button,a')&&e.target!==$('play'))return;
  const handlers={' ':play,ArrowRight:()=>jump(at+1),ArrowLeft:()=>jump(at-1),Home:()=>jump(0),End:()=>jump(slides.length-1)};
  if(handlers[e.key]){e.preventDefault();handlers[e.key]();}
});
document.addEventListener('visibilitychange',()=>{
  if(document.hidden&&playing){stop();transport();}
});
syncSpeed();
const requested=params.get('example');
example(Object.prototype.hasOwnProperty.call(exampleNames,requested)?requested:'intro');
staticText();
render();
})();
