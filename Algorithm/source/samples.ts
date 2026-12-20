// Sampling utilities are never sent to the solver worker. Only the two lists are.
type Draw = () => number;
type Kind = "shuffle"|"random"|"count"|"switch"|"flip"|"complement"|"manual";
function createSamples() {
  const array=(n:number)=>Array.from({length:n},(_,i)=>i);
  function seeded(seed:number):Draw {
    return ()=>{
      seed=(seed+0x6D2B79F5)|0;
      let v=seed;
      v=Math.imul(v^(v>>>15),v|1);
      v^=v+Math.imul(v^(v>>>7),v|61);
      return ((v^(v>>>14))>>>0)/4294967296;
    };
  }
  function shuffle<T>(xs:T[], draw:Draw) {
    const a=xs.slice();
    for(let i=a.length-1;i>0;i--) {
      const j=Math.floor(draw()*(i+1));
      [a[i],a[j]]=[a[j],a[i]];
    }
    return a;
  }
  // With no F every pair has probability p, as for F = K_n.
  function random(n:number,p:number,draw:Draw=Math.random, F?:Graph) {
    if(!(p>=0 && p<=1)) throw Error("p");
    if(F && F.n!==n) throw Error("n");
    const adjacent=F && GL.adjacency(GL.normalize(F)).map(row=>new Set(row));
    const edges:Edge[]=[];
    for(let u=0;u<n;u++) for(let v=u+1;v<n;v++) {
      const probability=!adjacent || adjacent[u].has(v) ? p : 1-p;
      if(draw()<probability) edges.push([u,v]);
    }
    return GL.normalize({n,edges});
  }
  function cycle(n:number):Graph {
    if(n<3) throw Error("cycle");
    return GL.normalize({n,edges:array(n).map(v=>[v,(v+1)%n])});
  }
  function swap(g:Graph,draw:Draw) {
    const {n,edges}=g;
    if(n<4 || edges.length<2 || n*(n-1)/2-edges.length<2) throw Error("noSwitch");
    const adj=array(n).map(()=>new Set<number>());
    for(const [u,v] of edges){adj[u].add(v);adj[v].add(u);}
    const list=shuffle(edges,draw);
    for(let i=0;i<list.length;i++) {
      const [a,b]=list[i];
      for(let j=i+1;j<list.length;j++) {
        const [x,y]=list[j];
        if(a===x || a===y || b===x || b===y) continue;
        const ways=draw()<.5?[[x,y],[y,x]]:[[y,x],[x,y]];
        for(const [c,d] of ways) if(!adj[a].has(c) && !adj[b].has(d)) {
          list[i]=[a,c]; list[j]=[b,d];
          return GL.normalize({n,edges:list});
        }
      }
    }
    throw Error("noSwitch");
  }
  function generate(g:Graph,kind:Kind,p:number,draw:Draw=Math.random) {
    const n=g.n;
    switch(kind) {
      case "shuffle":return {n,edges:GL.relabel(g,shuffle(array(n),draw))};
      case "random":return random(n,p,draw);
      case "count": {
        const all=GL.complement({n,edges:[]}).edges;
        return GL.normalize({n,edges:shuffle(all,draw).slice(0,g.edges.length)});
      }
      case "switch":return swap(g,draw);
      case "flip": {
        if(n<2) throw Error("noPair");
        const a=Math.floor(draw()*n);
        let b=Math.floor(draw()*(n-1));
        if(b>=a) b++;
        const x=Math.min(a,b), y=Math.max(a,b);
        const edges=g.edges.filter(([u,v])=>x!==u || y!==v);
        if(edges.length===g.edges.length) edges.push([x,y]);
        return GL.normalize({n,edges});
      }
      case "complement":return GL.complement(g);
      default:throw Error("manual");
    }
  }
  function preset(id:string):{g:Graph;h:Graph;p:number;kind:Kind;mode:Route; F?:Graph} {
    let g:Graph,h:Graph|undefined,F:Graph|undefined,mode:Route="auto",kind:Kind="shuffle",p=.21;
    switch(id) {
      case "intro":
        g=random(14,p,seeded(287));break;
      case "template":
        F=cycle(10); p=.85;
        g=random(F.n,p,seeded(27),F);break;
      case "seeds":case "refinement": {
        const edges:Edge[]=[[0,14],[1,15],[7,16]];
        for (let i=0;i<7;i++) for(const j of [0,1,3]) edges.push([i,7+(i+j)%7]);
        g=GL.normalize({n:17,edges}); p=.18;
        if(id==="refinement") mode="refine";
        break;
      }
      case "switched":
        g=GL.normalize({n:6,edges:[[0,1],[1,2],[2,3],[3,4],[4,5]]});
        h=GL.normalize({n:6,edges:[[0,4],[1,2],[2,3],[1,3],[4,5]]});
        kind="switch";p=.33; break;
      case "regular": {
        const cycle:Edge[]=array(8).map(v=>[v,(v+1)%8]);
        // C8 + opposite chords is nonbipartite. C4 square K2 is bipartite.
        g=GL.normalize({n:8,edges:[[0,1],[1,2],[2,3],[3,0],[4,5],[5,6],[6,7],[7,4],
            [0,4],[1,5],[2,6],[3,7]]});
        h=GL.normalize({n:8,edges:cycle.concat([[0,4],[1,5],[2,6],[3,7]])});
        mode="refine";kind="manual";p=.43;break;
      }
      case "dense":
        p=.8;g=random(11,p,seeded(56));break;
      case "pentagon":
        g=cycle(5);
        h=GL.complement(g); kind="complement";p=.5;break;
      case "trees":
        g=GL.normalize({n:14,edges:[[0,1],[1,2],[2,3],[3,4],[4,0],[1,5],[5,6],[3,7],
          [8,9],[9,10],[9,11],[11,12]]});p=.13;break;
      default:throw Error("preset");
    }
    return {g,h:h??generate(g,"shuffle",p,seeded(134)),p,kind,mode,F};
  }
  const format=(g:Graph)=>[g.n+" "+g.edges.length,...g.edges.map(e=>e.join(" "))].join("\n");
  function parse(text:string):Graph {
    const lines=text.split(/\r?\n/).map(s=>s.trim()).filter(Boolean).map(s=>s.split(/\s+/));
    if(!lines.length || lines[0].length>2 || !lines[0].every(v=>/^\d+$/.test(v))) throw Error("header");
    const [n,m]=lines[0].map(Number);
    if(!Number.isInteger(n)||n<1||n>64) throw Error("n");
    const edges:Edge[]=[],seen=new Set<string>();
    for(const [i,tokens] of lines.slice(1).entries()) {
      if(tokens.length!==2||!tokens.every(v=>/^\d+$/.test(v))) throw Error("edge:"+String(i+2));
      const [a,b]=tokens.map(Number).sort((u,v)=>u-v);
      if(a===b || a<0 || b>=n) throw Error("edge:"+String(i+2));
      if(seen.has(a+"-"+b)) throw Error("duplicate:"+String(i+2));
      seen.add(a+"-"+b); edges.push([a,b]);
    }
    if(m!==undefined && m!==edges.length) throw Error("count");
    return GL.normalize({n,edges});
  }
  return {seeded,random,generate,preset,format,parse,cycle};
}

const Samples=createSamples();
if (typeof module!=="undefined" && module.exports) module.exports={GL,Samples};
declare const module: {exports:unknown};
