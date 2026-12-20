/* Layout and interaction never enter the comparison. Coordinates use a
   600 by 360 design area; a view can be resized without restarting the solver. */
const Diagram = (() => {
  const clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v));
  const ns='http://www.w3.org/2000/svg';
  function tag(name,attrs={}) {
    const item=document.createElementNS(ns,name);
    for(const [k,v] of Object.entries(attrs)) item.setAttribute(k,v);
    return item;
  }
  function layout(g,seed=1) {
    const {n,edges}=g;
    const rand=Samples.seeded(seed), dense=edges.length>3*n;
    if(n===1) return [[300,180]];
    if(n===2) return [[180,180],[420,180]];
    const ideal=clamp(440/Math.sqrt(n),51,184);
    // Spread by repulsion, contract edges, then enforce short range clearance.
    // Several deterministic starts make sparse diagrams easier to read.
    function trial() {
      const pos=Array.from({length:n},()=>[35+rand()*530,25+rand()*310]);
      const f=pos.map(()=>[0,0]);
      for(let iter=0;iter<195;iter++) {
        const slow=iter/195, cap=0.5+14*(1-slow)**1.6;
        for(let v=0;v<n;v++) {
          const [x,y]=pos[v];
          f[v][0]=(300-x)*.18; f[v][1]=(180-y)*.28;
        }
        for(let a=0;a<n;a++) for(let b=0;b<a;b++) {
          const dx=pos[a][0]-pos[b][0],dy=pos[a][1]-pos[b][1];
          const d2=dx*dx+dy*dy+1;
          const w=(dense?0.26:0.19)*ideal*ideal/d2;
          f[a][0]+=dx*w;f[a][1]+=dy*w;f[b][0]-=dx*w;f[b][1]-=dy*w;
        }
        for(const [a,b] of edges) {
          const dx=pos[a][0]-pos[b][0],dy=pos[a][1]-pos[b][1],d=Math.hypot(dx,dy);
          const w=(d/ideal-.75)*Math.min(.55,1.25*n/edges.length);
          f[a][0]-=dx*w;f[a][1]-=dy*w;f[b][0]+=dx*w;f[b][1]+=dy*w;
        }
        // Move a vertex away from an unrelated edge, including in trees.
        if(!dense && n<=35 && iter>75 && iter%2===0) for(const [a,b] of edges) {
          const [x,y]=pos[a], dx=pos[b][0]-x,dy=pos[b][1]-y;
          const len=dx*dx+dy*dy||1;
          for(let i=0;i<n;i++) if(i!==a&&i!==b) {
            const t=((pos[i][0]-x)*dx+(pos[i][1]-y)*dy)/len;
            if(t<.08||t>.92)continue;
            const ex=pos[i][0]-x-t*dx,ey=pos[i][1]-y-t*dy;
            const d2=ex*ex+ey*ey;
            if(d2>=900)continue;
            const w=Math.min(5,(30/Math.sqrt(d2+.01)-1)*1.5);
            f[i][0]+=ex*w;f[i][1]+=ey*w;
            f[a][0]-=ex*w/2;f[a][1]-=ey*w/2;
            f[b][0]-=ex*w/2;f[b][1]-=ey*w/2;
          }
        }
        for(let i=0;i<n;i++) {
          const scale=Math.min(.33,cap/(Math.hypot(...f[i])+.01));
          pos[i][0]=clamp(pos[i][0]+scale*f[i][0],30,570);
          pos[i][1]=clamp(pos[i][1]+scale*f[i][1],25,335);
        }
      }
      for(const [axis,span,margin] of [[0,600,49],[1,360,35]]) {
        const vals=pos.map(p=>p[axis]),low=Math.min(...vals), high=Math.max(...vals);
        const factor=Math.min(2,(span-2*margin)/(high-low || 1));
        pos.forEach(p=>p[axis]=span/2+(p[axis]-(low+high)/2)*factor);
      }
      const gap=n<21?57:n<=32?45:n<=48?38:33;
      for(let k=0;k<45;k++) for(let i=0;i<n;i++)for(let j=0;j<i;j++) {
        const a=pos[i],b=pos[j],d=Math.hypot(a[0]-b[0],a[1]-b[1]);
        if(d>=gap)continue;
        for(let dim=0;dim<2;dim++){
          const min=dim?28:33,max=dim?332:567;
          const delta=(gap-d)*.51*((a[dim]-b[dim])/(d||1));
          a[dim]=clamp(a[dim]+delta,min,max);b[dim]=clamp(b[dim]-delta,min,max);
        }
      }
      return pos;
    }
    function score(pos) {
      let cost=0;
      const cross=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
      for(let i=0;i<n;i++)for(let j=0;j<i;j++){
        const d=Math.hypot(pos[i][0]-pos[j][0],pos[i][1]-pos[j][1]);
        cost+=Math.max(0,ideal*.55-d)**2 * .06;
      }
      for(const [u,v] of edges) {
        const a=pos[u], b=pos[v],dx=b[0]-a[0],dy=b[1]-a[1],dist=dx*dx+dy*dy;
        cost+=dist*.0001;
        if (dense)continue;
        for(let i=0;i<n;i++) if(i!==u && i!==v) {
          const [x,y]=pos[i], t=((x-a[0])*dx+(y-a[1])*dy)/dist;
          if(t<=0||t>=1)continue;
          const d=Math.hypot(x-a[0]-t*dx,y-a[1]-t*dy);
          cost+=Math.max(0,26-d)**2;
        }
        for(const [r,s] of edges) if(r>u && s!==v && r!==v) {
          const c=pos[r],d=pos[s];
          if(cross(a,b,c)*cross(a,b,d)<0 && cross(c,d,a)*cross(c,d,b)<0)cost+=28;
        }
      }
      return cost;
    }
    const count=n<21&&!dense?6:n<=32&&!dense?3:1;
    let win, best=Infinity;
    for(let i=0;i<count;i++){
      const pts=trial(),v=score(pts);
      if(v<best){best=v;win=pts;}
    }
    return win;
  }

  // Familiar drawings help readers recognize the fixed classroom examples.
  // These display coordinates never go to the solver.
  function preset(g,name,k) {
    if(name==='template'&&k===0) return Array.from({length:g.n},(_,v)=>{
      const a=2*Math.PI*v/g.n;
      return [300+199*Math.sin(a),180-158*Math.cos(a)];
    });
    if(name==='regular') return k ?
      [[68,85],[221,38],[379,38],[532,85],[68,275],[221,322],[379,322],[532,275]]:
      [[78,42],[522,42],[522,318],[78,318],[187,111],[413,111],[413,249],[187,249]];
    if(name==='pentagon') return Array.from({length:5},(_,v)=>{
      const a=v*Math.PI*2/5;
      return [300+175*Math.sin(a),193-158*Math.cos(a)];
    });
    if(name==='switched')return k ?
      [[62,252],[354,252],[446,74],[538,252],[155,98],[248,252]]:
      [[62,252],[157,98],[252,252],[348,98],[443,252],[538,98]];
    const seeds={intro:[36,60],seeds:[29,219],refinement:[29,219]};
    return layout(g,(seeds[name]||[474,1568])[k]);
  }
  const palette=['#08736b','#4763a5','#b25931','#876193','#627730','#176490','#ad4862','#80503b','#44766a','#795cb2','#236f85','#966222'];
  const shade=i=>palette[i-1] || 'hsl('+Math.round(137.51*i%360)+' 53% '+(27+(i%5)*3)+'%)';
  const xy=(p,q,t)=>[p[0]*(1-t)+q[0]*t,p[1]*(1-t)+q[1]*t];
  const key=(u,v)=>Math.min(u,v)*64+Math.max(u,v);

  class View {
    constructor(svg,index,callbacks) {
      this.svg=svg;this.i=index;this.cb=callbacks;
      this.parent=svg.parentNode;
      this.tip=this.parent.querySelector('.inspect');
      this.note=svg.closest('.board').querySelector('.overlay');
      this.shapes=[];this.nodes=[];this.active=null;this.pts=[];
      const defs=tag('defs'), arrow=tag('marker',{id:'arrow'+index,viewBox:'0 0 10 10',
        refX:9,refY:5,markerWidth:4,markerHeight:4,orient:'auto-start-reverse'});
      arrow.append(tag('path',{d:'M0 0L10 5L0 10Z',fill:'#d5831a'}));defs.append(arrow);
      this.links=tag('g',{class:'links'});this.verts=tag('g',{class:'vertices'});
      svg.append(defs,this.links,this.verts);
      new ResizeObserver(()=>this.position()).observe(svg);
      this.events();
    }
    events(){
      const {svg,cb}=this;
      const id=e=>e.target.closest('[data-v]') ? Number(e.target.closest('[data-v]').dataset.v):null;
      svg.addEventListener('pointerover',e=>{
        const v=id(e);
        if(!this.drag&&e.pointerType!=='touch'&&v!==null) cb.point(this.i,v,false);
      });
      svg.addEventListener('pointerout',e=>{
        if(!this.drag&&e.pointerType!=='touch'&&id(e)!==null&&
           !e.relatedTarget?.closest?.('[data-v]')) cb.point(this.i,null,false);
      });
      svg.addEventListener('keydown',e=>{
        const v=id(e);
        if(v===null)return;
        if(e.key==='ArrowUp'||e.key==='ArrowDown'){
          e.preventDefault();e.stopPropagation();
          const w=(v+(e.key==='ArrowUp'?-1:1)+this.nodes.length)%this.nodes.length;
          this.nodes[w].focus({preventScroll:true});
          return;
        }
        if(e.key==='Enter'||e.key===' ') {
          e.preventDefault();e.stopPropagation();cb.point(this.i,v,true);
        }
      });
      svg.addEventListener('focusin',e=>{
        const v=id(e);
        if(v===null)return;
        this.nodes.forEach((g,i)=>g.setAttribute('tabindex',i===v?'0':'-1'));
        if(e.target.matches(':focus-visible'))cb.point(this.i,v,false);
      });
      svg.addEventListener('focusout',e=>{if(id(e)!==null)cb.point(this.i,null,false);});
      svg.addEventListener('pointerdown',e=>{
        const v=id(e);
        if(v===null){cb.point(this.i,null,true);return;}
        if(e.button!==0||!e.isPrimary)return;
        this.drag={v,x:e.clientX,y:e.clientY,moved:false,pointer:e.pointerId};
        svg.setPointerCapture(e.pointerId);
      });
      svg.addEventListener('pointermove',e=>{
        const a=this.drag;
        if(!a||a.pointer!==e.pointerId)return;
        if(!a.moved && Math.hypot(e.clientX-a.x,e.clientY-a.y)<4)return;
        a.moved=true;
        const box=svg.getBoundingClientRect();
        const u=clamp((e.clientX-box.left)/box.width,.055,.945)*600;
        const v=clamp((e.clientY-box.top)/box.height,.085,.915)*360;
        cb.move(this.i,a.v,[u,v]);
      });
      const up=e=>{
        const a=this.drag;
        if(!a||a.pointer!==e.pointerId)return;
        this.drag=null;
        if(svg.hasPointerCapture(e.pointerId))svg.releasePointerCapture(e.pointerId);
        if(!a.moved&&e.type==='pointerup')cb.point(this.i,a.v,true);
        if(a.moved)cb.point(this.i,null,false);
      };
      for(const k of ['pointerup','pointercancel','lostpointercapture'])svg.addEventListener(k,up);
    }
    draw(m,coords,motion=false) {
      this.m=m;
      this.shapes=[];this.links.replaceChildren();
      const {kernel,edges,n}=m, dim=new Set(m.dim);
      const style=this.svg.style;
      style.setProperty('--edge-alpha',Math.max(.11,Math.min(.93,2.3*n/(edges.length||1))));
      let fresh=this.nodes.length!==n;
      if(fresh) {
        this.verts.replaceChildren();
        this.nodes=Array.from({length:n},(_,v)=>{
          const g=tag('g',{'data-v':v,tabindex:v===0?0:-1,role:'button'});
          const ring=tag('circle',{class:'ring'}), disk=tag('circle',{class:'disk'});
          const txt=tag('text',{'text-anchor':'middle','dy':'.35em'});
          g.append(ring,disk,txt);this.verts.append(g);
          return g;
        });
      }
      const addPath=(a,b,css,offset=0,loop=0)=>{
        const item=tag('path',{class:css});
        if(css==='flow')item.setAttribute('marker-end','url(#arrow'+this.i+')');
        this.shapes.push({item,a,b,offset,loop,flow:css==='flow'});
        this.links.append(item);
      };
      const marked=new Set(m.links.map(([a,b])=>key(a,b)));
      const suppressed=new Set(kernel?kernel.paths.flatMap(p=>p.inside):[]);
      const member=kernel?new Set(kernel.branch):null;
      for(const [a,b] of edges) {
        const ghost=dim.has(a)||dim.has(b);
        if(kernel&&member.has(a)&&member.has(b))continue;
        let css=ghost?'ghost':'';
        if(kernel&& (suppressed.has(a)||suppressed.has(b)))css='ghost';
        if(m.kind==='kernel'&&m.selected.includes(a)&&m.selected.includes(b))css='cycle';
        if(m.kind==='peel'&& (m.warn.includes(a)||m.warn.includes(b)) &&
          ![a,b].some(v=>dim.has(v)&&!m.warn.includes(v)))css='cut';
        if(marked.has(key(a,b)))css='mismatch';
        addPath(a,b,css);
      }
      if(kernel) {
        const groups=new Map();
        kernel.paths.forEach((p,id)=>{
          const idx=key(p.u,p.v);
          if(!groups.has(idx))groups.set(idx,[]);
          groups.get(idx).push({...p,id});
        });
        const channels=[];
        for(const batch of groups.values())batch.forEach(({u,v,inside,id},i)=>{
          const bend=(i-(batch.length-1)/2)*48*(u<v?1:-1);
          const ghost=dim.has(u)||dim.has(v);
          addPath(u,v,ghost?'ghost':inside.length?'shortcut':'',bend,i);
          channels[id]={u,v,bend};
        });
        for(const [a,b,,id] of m.arrows) {
          const path=channels[id>>1];
          addPath(a,b,'flow',(a===path.u?1:-1)*path.bend);
        }
      }
      if(m.missing)addPath(m.missing[0],m.missing[1],'missing');
      this.nodes.forEach((g,v)=>{
        const classes=['node'];
        if(dim.has(v)) classes.push('dim');
        if(m.ring.includes(v))classes.push('highlight');
        if(m.warn.includes(v))classes.push(m.kind==='names'&&!m.reject?'unresolved':'warn');
        if(m.seeds.includes(v))classes.push('seed');
        if(m.hot.includes(v))classes.push('chain');
        if(m.selected.includes(v))classes.push('cycle');
        g.setAttribute('class',classes.join(' '));
        g.style.setProperty('--shade',m.colors?shade(m.colors[v]):'var(--accent)');
        g.lastChild.textContent=m.label?m.label[v]:v;
        g.setAttribute('aria-label',this.cb.label(this.i,v));
      });
      this.active=null;this.tip.hidden=true;
      this.locate(coords,motion&&!fresh);
    }
    locate(coords,motion) {
      if(this.animation)cancelAnimationFrame(this.animation);
      if(!motion||!this.pts.length||matchMedia('(prefers-reduced-motion: reduce)').matches) {
        this.pts=coords; this.position();return;
      }
      const before=this.pts, start=performance.now(), duration=440/this.cb.playbackRate();
      const frame=now=>{
        const t=clamp((now-start)/duration,0,1), eased=t*t*(3-2*t);
        this.pts=before.map((pt,i)=>xy(pt,coords[i],eased));
        this.position();
        if(t<1)this.animation=requestAnimationFrame(frame);
        else this.animation=0;
      };
      this.animation=requestAnimationFrame(frame);
    }

    position() {
      const W=this.svg.clientWidth,H=this.svg.clientHeight;
      if(W<5||H<5||!this.pts.length)return;
      this.svg.setAttribute('viewBox','0 0 '+W+' '+H);
      const n=this.nodes.length;
      const base=n<=18?17:n<29?15:n<=45?12.5:10;
      const r=clamp(base*Math.min(W/550,H/335), n<=10?10.8:n<=18?9:n<=24?7:4.6,base*1.75);
      this.svg.style.setProperty('--r',r+'px');
      this.svg.style.setProperty('--ink-w',clamp(r*.123,.8,2.4)+'px');
      const pts=this.pts.map(([x,y])=>[clamp(x/600*W,r+4,W-r-4),clamp(y/360*H,r+4,H-r-4)]);
      this.nodes.forEach((g,v)=>{
        const [x,y]=pts[v];
        g.setAttribute('transform',`translate(${x} ${y})`);
      });
      for (const {item,a,b,offset,loop,flow} of this.shapes) {
        let [x,y]=pts[a], [u,v]=pts[b];
        const d=Math.hypot(x-u,y-v)||1,dx=(u-x)/d,dy=(v-y)/d;
        if(a===b) {
          const dir=y<H/2?1:-1, width=r*(2.35+loop*.85), wide=x>W*.82?-width:x<W*.18?width:0;
          item.setAttribute('d',`M${x},${y} C${x-width+wide} ${y+dir*width*1.65},${x+width+wide} ${y+dir*width*1.65},${x} ${y}`);
        } else {
          const off=offset*W/600;
          const mx=(x+u)/2-dy*off, my=(y+v)/2+dx*off;
          if(flow) {
            const len=Math.hypot(u-mx,v-my)||1;
            const f=Math.min(.84,(r+5)/len);
            [u,v]=xy([u,v],[mx,my],f);
          }
          item.setAttribute('d',off?`M${x},${y} Q${mx},${my} ${u} ${v}`:`M${x},${y} L${u},${v}`);
        }
      }
    }
    focus(v,txt,paired=false) {
      const on=v!==null;
      const neighbors=on?new Set(this.m.adj[v]):new Set();
      if(on && this.m.kernel) {
        for(const p of this.m.kernel.paths) {
          if(p.u===v || p.v===v) {
            neighbors.add(p.u===v?p.v:p.u);
            for(const x of p.inside)neighbors.add(x);
          }
        }
      }
      this.nodes.forEach((item,u)=>{
        item.classList.toggle('spot',on&&u===v);
        item.classList.toggle('faint',on&&u!==v&&!neighbors.has(u));
        item.classList.toggle('around',on&&u!==v&&neighbors.has(u));
      });
      this.shapes.forEach(({a,b,item})=>{
        item.classList.toggle('faint',on&&a!==v&&b!==v);
        item.classList.toggle('spot',on&&(a===v||b===v));
      });
      this.active=v;
      this.tip.hidden=!on;
      if(on) {
        this.tip.textContent=txt;
        this.tip.classList.toggle('above',this.pts[v][1]>180);
        this.tip.classList.toggle('paired',paired);
      }
    }
  }
  return {View,layout,preset,shade};
})();
