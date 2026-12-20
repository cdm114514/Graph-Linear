/* Build paired views only after canonizing G and replaying checkpoints on H.
   Holding a completed phase on one side is purely a display choice. */
const Playback = (() => {
  const phases = ['size','complement','degrees','peel','kernel','seeds','message','names',
    'decline','two','select','full','batch','parts','search','restore','canonical'];
  const fixed = (n,x) => Array.from({length:n},()=>x);
  // Only link matching operations. The prototype's class selection and
  // propagation are different from the paper's Algorithms 4–7.
  const algorithm = {size:1,complement:1,peel:2,kernel:2,seeds:2,message:3,
    names:2,decline:2,two:1,restore:2,canonical:1,result:1};

  function build(g,h,result) {
    const input={kind:'input',i:0,data:{}};
    const slides=[{kind:'input',a:input,b:input,num:0}];
    const left=result.left.frames, right=result.right.frames;
    const lists=[result.left,result.right].map((panel,k)=>{
      const adj=GL.adjacency({n:k?h.n:g.n,edges:panel.working});
      return {panel,adj,kernel:panel.frames.find(f=>f.kind==='kernel')?.data};
    });
    let colors=[[],[]],lastBatch=null;
    for(const kind of phases) {
      const xs=left.filter(f=>f.kind===kind),ys=right.filter(f=>f.kind===kind);
      if (!xs.length&&!ys.length) continue;
      const stop=result.rejection===kind;
      const count=stop?ys.length:Math.max(xs.length,ys.length);
      for(let k=0;k<count;k++) {
        const heldSide=frames=>{
          if(kind!=='message') return null;
          const seeds=frames.find(f=>f.kind==='seeds');
          return seeds && {...seeds,data:{...seeds.data,hits:[],colors:[]}};
        };
        const a=xs[Math.min(k,xs.length-1)]||heldSide(left),b=ys[Math.min(k,ys.length-1)]||heldSide(right);
        if(!a||!b) throw Error("Unpaired stage: "+kind);
        const num=algorithm[kind] || (kind==='parts' && result.left.route==='kernel'?2:0);
        const slide={kind,num,a,b,k:k+1,held:[k>=xs.length,k>=ys.length],kernel:lists.map(v=>v.kernel)};
        // Build a display-only common dictionary from the actual signatures.
        // No local rank in G is compared directly with a local rank in H.
        if(['degrees','two','select','batch'].includes(kind)) {
          const signatures=[a,b].map((shot,j)=>{
            const data=shot.data, old=colors[j], adj=lists[j].adj;
            if(kind==='degrees') return data.degrees.map(d=>[d]);
            if(kind==='two') return data.degreeBags.map(bag=>[bag.length,bag]);
            const selected=kind==='select'? data.selected : (lastBatch?.[j]||[]);
            return old.map((c,v)=>[c,adj[v].filter(w=>selected.includes(w)).map(w=>old[w]).sort((x,y)=>x-y)]);
          });
          if(kind==='batch') lastBatch=[a.data.batch,b.data.batch];
          const joint=signatures.flat().slice().sort(GL.compare);
          const dict=new Map();
          for(const key of joint) if(!dict.has(JSON.stringify(key))) dict.set(JSON.stringify(key),dict.size+1);
          colors=signatures.map(keys=>keys.map(s=>dict.get(JSON.stringify(s))));
          slide.colors=colors; slide.signatures=signatures;
        }
        if(stop && k+1===count) {
          slide.reject=true;
          if(kind==='canonical') {
            const [ea,eb]=[a.data.edges,b.data.edges];
            const i=ea.findIndex((e,i)=>GL.compare(e,eb[i])!==0);
            const [u,v]=GL.compare(ea[i],eb[i])<0?ea[i]:eb[i];
            slide.evidence={index:i,ea:ea[i],eb:eb[i],u,v,inG:GL.compare(ea[i],eb[i])<0};
          }
        }
        // Empty stages make no visual change and have already been checked.
        if(!slide.reject && ((kind==='parts' && !a.data.vertices.length && !b.data.vertices.length) ||
           (kind==='names' && !a.data.branch.length && !b.data.branch.length))) continue;
        if(kind==='search' && (a.data.trial || b.data.trial)) {
          // Only show an actual search branch. The two candidates are not
          // assumed to be images, so never reject on their cell sizes.
          slides.push({...slide,kind:'trial'});
        }
        slides.push(slide);
      }
      if(stop) break;
    }
    if(result.isomorphic) slides.push({kind:'result',a:left.at(-1),b:right.at(-1),num:1});
    return slides;
  }

  const textList=(a,lim=8)=>a.slice(0,lim).join(', ')+(a.length>lim?', …':'');
  const pair=e=>'('+e[0]+', '+e[1]+')';
  function why(s,t) {
    const x=s.a.test||[], y=s.b.test||[], i=x.findIndex((v,j)=>v!==(y[j]??0));
    let label='',values;
    const k=i<0?x.length:i;
    switch(s.kind) {
      case 'size': label=k===0?t('顶点数','Vertex count'):t('边数','Edge count');break;
      case 'degrees':label=t('度数为 '+k+' 的顶点数','Vertices of degree '+k);break;
      case 'kernel':label=[
        t('2 核顶点数','Vertices in the 2-core'),t('分支点数','Branch vertices'),
        t('压缩后边数','Kernel edges'),t('纯环数','Cycle components'),
        t('候选种子数','Seed candidates'),t('核的最大度','Maximum core degree')
      ][k];break;
      case 'names':label=k===0?t('种子数','Seeds'):t('未命名分支点数','Unresolved branch vertices');break;
      case 'two':case 'select':case 'batch':
        label=t('按规范次序排列的色类大小','Ordered cell sizes');
        values=['['+textList(x,10)+']','['+textList(y,10)+']'];
        if(k>=9) {label=t('第 '+(k+1)+' 个色类的大小','Size of cell '+(k+1));values=null;}
        break;
      case 'parts':label=t('剩余分量的阶数','Residual component orders');
        if(k<8) values=['['+textList(x)+']','['+textList(y)+']'];
        else label=t('第 '+(k+1)+' 个剩余分量的阶数','Order of component '+(k+1));
        break;
      case 'canonical':{
        const e=s.evidence;
        return t(`两张规范图的第 ${e.index+1} 条边不同。G 为 ${pair(e.ea)}，H 为 ${pair(e.eb)}。图中标出的是同一对规范编号。`,
          `Edge ${e.index+1} differs in the canonical lists. G has ${pair(e.ea)} and H has ${pair(e.eb)}. Compare the marked pair of canonical labels.`);
      }
    }
    const [a,b]=values||[x[k]??0,y[k]??0];
    return t(`${label}不同。G 为 ${a}，H 为 ${b}。改变顶点编号无法消除这个差异。`,
      `${label} differ. G has ${a} and H has ${b}. Relabeling cannot change this invariant.`);
  }

  function describe(s,t,meta) {
    const d=s.a.data, z=s.b.data, n=meta.g.n;
    const both=(v,w)=>v===w ? String(v) : `G ${v} / H ${w}`;
    if(s.reject) {
      const reason={size:t('图的规模不同','Different graph sizes'),degrees:t('度数分布不同','Degree counts differ'),
        kernel:t('核结构不同','Different kernels'),names:t('分支点标记不同','Different branch signatures'),
        parts:t('剩余分量不同','Different residual components'), canonical:t('规范边表不同','Different canonical edges')};
      return [t('不同构','Not isomorphic')+' · '+(reason[s.kind]||t('色类大小不同','Different cell sizes')),why(s,t)];
    }
    switch(s.kind) {
      case 'input': {
        const intro=meta.kind==='shuffle'?t('能找出对应的顶点吗？','Which vertices correspond?'):t('这两张图同构吗？','Are these graphs isomorphic?');
        const hint={
          shuffle:t('H 打乱了 G 的顶点编号。观察算法怎样找出保留所有边的双射。','H is a relabeling of G. Watch how the algorithm recovers an edge-preserving bijection.'),
          random:t('两图独立抽取。先检查顶点数和边数，任一不同就能排除同构。','The graphs are independent. A difference in either vertex or edge count rules out an isomorphism.'),
          count:t('H 和 G 的边数相同。下一步要检查哪些顶点有相同的度数。','H has the same number of edges as G. Do their degree counts also match?'),
          switch:t('两条边已交换端点，每个顶点的度数不变。换边后仍可能同构。','Two edges exchanged endpoints. All degrees are unchanged. The switch may or may not change the graph up to isomorphism.'),
          flip:t('H 比 G 多一条边或少一条边。观察哪一项检查最先发现差异。','One edge was added or removed. Which check first detects the difference?'),
          complement:t('H 恰好含有 G 缺少的边。试着判断 G 是否与自己的补图同构。','H has exactly the edges missing from G. Is G isomorphic to its own complement?'),
          manual:t('顶点的位置和编号都可以改变。要找的是一个保持所有相邻关系的双射。','Positions and labels can change. The goal is a bijection preserving adjacency.')
        };
        return [intro,meta.sample==='regular'?t('两图都连通，每个顶点的度数都是 3。观察哪一步能将它们区分开。','Both graphs are connected and 3-regular. Which check can tell them apart?'):hint[meta.kind]];
      }
      case 'size':return [t('核对顶点数与边数','Compare vertices and edges'),
        t(`算法先完成 G 的规范标号，再按记录检查 H。两边都是 ${n} 个顶点、${meta.g.edges.length} 条边，接下来并排回放检查过程。`,
        `The algorithm canonizes G first, then checks H against its records. Both graphs have ${n} vertices and ${meta.g.edges.length} edges. Replay the checks side by side.`)];
      case 'complement':return [t('用补图减少计算量','Switch to the complement'),
        t(`边数超过所有点对的一半。现在只画原图中缺少的 ${d.count} 条边，最后再恢复原图。`,
          `More than half of the pairs are edges. Work with the ${d.count} missing edges, then restore the original graph.`)];
      case 'degrees':return [t('按顶点度数分组','Group vertices by degree'),
        t(`两边都有 ${new Set(d.degrees).size} 种度数。点选顶点查看它连接了哪些邻居，同色仅表示度数相同。`,
          `Both sides have ${new Set(d.degrees).size} distinct degrees. Select a vertex to see its neighbors. Equal degrees get the same color.`)];
      case 'peel':return [t(`剥去第 ${s.k} 层叶子与孤立点`,`Peel layer ${s.k}`),
        t(`暂时移走当前度数小于 2 的点。G 还剩 ${n-d.removed.length} 个点，H 还剩 ${n-z.removed.length} 个。挂树在恢复时会重新接回。`,
          `Set aside vertices of current degree below two. G has ${n-d.removed.length} left, H has ${n-z.removed.length}. The trees will be put back.`)];
      case 'kernel':return [t('从 2 核压缩出分支点','Compress paths in the 2-core'),
        !d.coreVs.length ? t('所有点都已移走，工作图是一片森林。接下来按结构排列这些树。','No vertices remain in the core. The working graph is a forest. Order its trees by structure.') :
        d.branch.length && !d.paths.some(p=>p.inside.length) ?
          t(`2 核中有 ${d.branch.length} 个度数至少为 3 的分支点。它们之间有 ${d.paths.length} 条边，无需压缩路径。`,
            `There are ${d.branch.length} vertices of degree at least three in the 2-core. The ${d.paths.length} edges between them need no compression.`) :
        d.branch.length ? t(`保留 ${d.branch.length} 个分支点。将内部度数为 2 的路径压成边，得到 ${d.paths.length} 条核边。虚线代表经过中间点的路径。`,
          `Keep ${d.branch.length} branch vertices and compress paths through degree-two vertices into ${d.paths.length} edges. Dashes mark compressed paths.`) :
          t(`没有分支点。核里只剩 ${d.cycles.length} 个环，树和环可以分别按结构排列。`,
            `No branch vertices remain. The core has ${d.cycles.length} cycle components. Trees and cycles can be ordered directly.`)];
      case 'seeds':return [t('找出局部类型唯一的种子','Find seeds of unique local type'),
        d.skipped ? t('候选点超出邻域预算。强制核模式继续处理全部未命名分支点。','The neighborhood budget was exceeded. Kernel mode keeps all unresolved branch vertices.') :
        d.candidates.length && !d.valid.length && !z.valid.length ?
          t(`两图各有 ${d.candidates.length} 个候选点，但它们的局部邻域都含有环。只有树形邻域才参与比较，这次没有选出种子。`,
            `The neighborhoods of all ${d.candidates.length} candidates contain cycles on both sides. Only tree neighborhoods qualify, so there are no seeds.`) :
        d.candidates.length ? t(`${both(d.candidates.length,z.candidates.length)} 个分支点有足够多的叶邻居。比较带叶标记的树形邻域，唯一类型给出 ${both(d.seeds.length,z.seeds.length)} 个种子。`,
          `${both(d.candidates.length,z.candidates.length)} candidates have enough leaf neighbors. Unique marked tree neighborhoods give ${both(d.seeds.length,z.seeds.length)} seeds.`):
        t(`候选点需要至少 ${d.threshold} 个叶邻居。没有点达到门槛，未命名的分支点将由精确算法处理。`,
          `A candidate needs at least ${d.threshold} leaf neighbors. None qualify. Unresolved branch vertices go to exact search.`)];
      case 'message':return [t(`传递种子消息 · 距离 ${s.k}`,`Propagate seed messages · distance ${s.k}`),
        t('箭头表示本轮接收的消息。每个分支点从不同入射方向最多收两条，记下种子名和距离，不原路折返。',
          'Arrows show accepted messages. Each branch vertex keeps up to two arrivals on different arcs, recording seed and distance without immediately backtracking.')];
      case 'names':return [d.named.length?t('固定可识别的分支点','Fix the distinguished branch vertices'):t('保留尚未区分的分支点','Keep the unresolved branch vertices'),
        !d.seeds.length && d.named.length ?
          t('核中只有一个分支点。即使没有种子，也能直接确定它的对应点。','The kernel has a single branch vertex. It is unique even without seed messages.') :
        d.seeds.length ? t(`消息签名让 ${d.named.length} 个分支点有了唯一的名字。其余 ${d.rest.length} 个还要结合挂树和压缩路径比较。`,
          `Message signatures uniquely name ${d.named.length} branch vertices. Compare the other ${d.rest.length} using attached trees and compressed paths.`)
          :t(`没有种子可供传播。保留全部 ${d.rest.length} 个分支点，结合挂树、路径记录与相邻关系继续比较。`,
          `There are no seeds to propagate. Keep all ${d.rest.length} branch vertices and compare their attached trees, paths and connections.`)];

      case 'decline':return [t('切换到颜色细化','Switch to color refinement'),t('核路线超出预算。返回完整的工作图，从一次度数分组开始。','The kernel procedure exceeded its budget. Return to the entire working graph and start with degrees.')];
      case 'two':return [t('比较邻居的度数','Compare neighbor degrees'),
        t(`把邻居度数从小到大排好，作为新的签名。两图各有 ${s.a.test.length} 个色类，点选同度的点比较它们的签名。`,
          `Sort the degrees of each vertex’s neighbors. Each graph has ${s.a.test.length} classes. Select a vertex to inspect its signature.`)];
      case 'select':return [t(`选取完整色类 · 第 ${s.k} 轮`,`Select whole color classes · round ${s.k}`),
        t(`只从描边的 ${d.selected.length} 个点发送颜色。按原颜色和收到的颜色多重集重新分组，G 得到 ${s.a.test.length} 个色类。`,
          `Only the ${d.selected.length} outlined vertices send their colors. The old color and received multiset split G into ${s.a.test.length} classes.`)];
      case 'full':return [t('转入全图精确搜索','Switch to exact search'),t('未通过选色检查。保留全图，直接求规范标号。','The selection test failed. Canonize the whole working graph.')];
      case 'batch':return d.batch.length ? [t(`固定单点色 · 第 ${s.k} 批`,`Fix singleton colors · batch ${s.k}`),
        t(`描边的 ${d.batch.length} 个顶点各自独占一种颜色。依次固定它们，用它们的邻接关系细分剩下 ${d.active.length-d.batch.length} 个点。`,
          `Each of the ${d.batch.length} outlined vertices is alone in its class. Name them in order and refine the other ${d.active.length-d.batch.length} by adjacency to them.`)] :
        [t('没有新的单点色','No new singleton colors'),
          t(`还剩 ${d.active.length} 个点无法单独识别。同色不代表同构，接下来精确比较剩余的分量。`,
          `${d.active.length} vertices are still unresolved. Matching colors alone do not prove isomorphism. Compare the remaining components exactly.`)];
      case 'parts':return [t('分开处理剩余分量','Separate the residual components'),
        t(`两边各有 ${d.vertices.length} 个未定点，形成 ${d.parts.length} 个分量。分量大小依次为 ${textList(d.sizes,12)}。`,
          `${d.vertices.length} unresolved vertices on each side form ${d.parts.length} components of orders ${textList(d.sizes,12)}.`)];
      case 'trial':{
        const choices=[d.trial,z.trial].map((b,j)=>b?(j?'H':'G')+' '+b.chosen:'').filter(Boolean).join(t(' 和 ',' and '));
        return [t('尝试单独固定一个顶点','Individualize a vertex and refine'),
          t(`先试选 ${choices}，给选中的点单独一种颜色，再细化至稳定。这只是一条搜索分支，两边试选的点未必对应。`,
            `Try ${choices}. Give the chosen vertex a unique color and refine to stability. This is one branch only. The choices need not correspond.`)];
      }
      case 'search':return [t('精确排列分量内的顶点','Order each component exactly'),
        d.searchCells.length||z.searchCells.length ?
          t(`比较各条分支的记录，确定剩余顶点的次序。G 和 H 分别访问了 ${d.visits} 和 ${z.visits} 个搜索节点。下方按原编号列出结果。`,
            `Compare branch records to order the remaining vertices. G and H visited ${d.visits} and ${z.visits} search nodes. The orders below use original IDs.`):
          t('加入路径、挂树或已命名邻居的记录后，各分量内部的点已经可以按签名排序，无需分支搜索。',
            'With the extra records, signatures order each component without branching.')];
      case 'restore':return [t('按结构恢复顶点次序','Recover the full vertex order'),
        d.paths.some(p=>p.inside.length) ?
          t(`按端点和挂树记录展开 ${d.paths.filter(p=>p.inside.length).length} 条压缩路径，接回之前移走的点。现在两个工作图都有 ${n} 个顶点。`,
            `Expand ${d.paths.filter(p=>p.inside.length).length} compressed paths in G and put the removed vertices back. Each working graph has ${n} vertices.`) :
          t(`从已排好的分支点、环和树出发，按结构依次访问全部 ${n} 个顶点。访问顺序决定接下来的规范编号。`,
            `Traverse all ${n} vertices in structural order, using the ordered branches, cycles and trees. Their positions give the canonical labels.`)];
      case 'canonical':return [t('比较完整规范边表','Compare the complete canonical lists'),
        t(`图中显示规范编号。按新编号排列原图的边，两个列表的 ${d.edges.length} 条边逐项相等。接下来把编号换回去。`,
          `Vertices now show canonical labels. All ${d.edges.length} original edges agree in sorted order. Next, restore the original labels.`)];
      case 'result':return [t('同构 · 已验证顶点双射','Isomorphic · verified bijection'),
        t(`已核验 ${n} 个顶点与 ${d.edges.length} 条边。点选任一顶点，查看它和它的邻居在另一张图中的对应位置。`,
          `Verified ${n} vertices and ${d.edges.length} edges. Select any vertex to see its image and the corresponding neighbors.`)];
    }
  }

  function visual(s,k,meta,canonicalIDs) {
    const g=k?meta.h:meta.g, side=k?meta.result?.right:meta.result?.left;
    const shot=k?s.b:s.a,d=shot.data;
    const kind=s.kind, work=!['input','size','result','canonical'].includes(kind);
    const edges=work?side.working:g.edges;
    const adj=GL.adjacency({n:g.n,edges});
    const label=(kind==='canonical'||(kind==='result'&&canonicalIDs))?d.label:null;
    const m={edges,adj,n:g.n,label,dim:[],ring:[],hot:[],warn:[],group:[],selected:[],
      work:work&&side.comp,colors:s.colors?.[k],kernel:null,arrows:[],seeds:[],links:[],missing:null,kind,data:d,reject:!!s.reject};
    const outside=arr=>Array.from({length:g.n},(_,i)=>i).filter(v=>!arr.includes(v));
    if(kind==='peel') {
      m.dim=d.removed; m.warn=s.held[k]?[]:d.layer;
    }
    if (['kernel','seeds','message','names'].includes(kind)) {
      m.kernel=d;
      m.dim=outside(d.branch);
      if (kind==='kernel') {
        m.hot=d.paths.flatMap(p=>p.inside);
        m.selected=d.cycles.flat();
      }
      if (kind==='seeds') m.ring=d.candidates;
      if (kind==='message'&&!s.held[k]) {m.arrows=d.hits;m.ring=d.hits.map(hit=>hit[1]);}
      if (kind==='names') {m.warn=d.rest;m.ring=d.named;}
      m.seeds=d.seeds||[];
    }
    if(kind==='select') m.ring=d.selected;
    if(kind==='batch') {m.dim=d.fixed;m.ring=d.batch;}
    if(kind==='parts'||kind==='trial'||kind==='search') {
      m.dim=outside(d.vertices);
      if(s.kernel[k] && side.route==='kernel') m.kernel=s.kernel[k];
      if(kind==='trial'&&d.trial) {
        m.ring=[d.trial.chosen];
        m.dim=outside(d.trial.part);
        m.group=d.trial.cells;
      } else if(kind==='parts') m.group=d.parts;
      if(m.group.length) {
        m.colors=fixed(g.n,1);
        for(const cell of m.group) for(const v of cell) m.colors[v]=cell.length;
      }
    }
    if(kind==='restore') m.ring=outside(d.branch);
    if(kind==='degrees' && s.reject) {
      const deg=fixed(Math.max(s.a.test.length,s.b.test.length),0).findIndex((_,i)=>(s.a.test[i]||0)!==(s.b.test[i]||0));
      m.warn=d.degrees.flatMap((x,v)=>x===deg?[v]:[]);
    }
    if(kind==='canonical'&&s.reject) {
      const {u,v,inG}=s.evidence;
      const ends=[label.indexOf(u),label.indexOf(v)];
      m.warn=ends;
      if(inG===!k) m.links.push(ends); else m.missing=ends;
    }
    return m;
  }
  return {build,describe,visual,textList,pair};
})();
