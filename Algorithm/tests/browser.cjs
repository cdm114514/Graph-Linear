/* Optional UI checks. Run from an environment with Playwright + Chromium.
   Uses file:// and disables the network. The app itself has no dependencies. */
const assert=require('node:assert/strict');
const {readFile}=require('node:fs/promises');
const {resolve}=require('node:path');
const {pathToFileURL}=require('node:url');
const {chromium}=require(process.env.PLAYWRIGHT_PATH||'playwright');
const {GL,Samples}=require('../engine.js');
const entry=pathToFileURL(resolve(__dirname,'../index.html')).href;
const executablePath=process.env.CHROMIUM_PATH;
const errors=[];
const scenarios=['intro','template','switched','seeds','refinement','regular','dense','trees','pentagon'];
async function run(browser) {
  const tab=await browser.newPage({offline:true,viewport:{width:1366,height:768},reducedMotion:'reduce'});
  tab.setDefaultTimeout(5000);
  tab.on('pageerror',e=>errors.push(e.message));
  tab.on('console',msg=>{if(msg.type()==='error')errors.push(msg.text());});
  tab.on('request',r=>{if(/^https?:/.test(r.url()))errors.push('External request '+r.url());});
  const loc=s=>tab.locator(s);
  const txt=s=>loc(s).innerText();
  const click=s=>loc(s).click();
  const count=s=>loc(s).count();
  const choose=(s,x)=>loc(s).selectOption(x);
  const key=s=>tab.keyboard.press(s);
  const fill=(s,x)=>loc(s).fill(String(x));
  const ready=()=>loc('#next:enabled').waitFor();
  const pair=async id=>{await click('#examples');await click('[data-example="'+id+'"]');await ready();};
  const jump=async i=>loc('#progress').evaluate((el,x)=>{el.value=x;el.dispatchEvent(new Event('input'));},i);
  const fields=async (n,p)=>{await fill('#n',n);await fill('#p',p);};
  const stat=async j=>(await txt('#stats'+j)).match(/\d+/g).map(Number);
  const checkSize=async (j,n,m)=>{
    assert.deepEqual(await stat(j),[n,m]);
    assert.equal(await count('#graph'+j+' .node'),n);
    assert.equal(await count('#graph'+j+' .links path'),m);
  };
  const download=async selector=>{
    const event=tab.waitForEvent('download');await click(selector);
    const d=await event, contents=await readFile(await d.path(),'utf8');await d.delete();
    return contents;
  };
  await tab.goto(entry);
  await ready();
  assert.equal(await count('.board'),2);
  assert.equal(await txt('#number'),'0 / 11');
  await checkSize('G',14,20);
  await checkSize('H',14,20);
  await click('#play');
  assert.equal(await txt('#number'),'1 / 11');
  await click('#play');
  assert.equal(await txt('#play'),'继续演示');
  await key('ArrowRight');assert.match(await txt('#step-title'),/度数/);
  await key('ArrowLeft');assert.match(await txt('#step-title'),/顶点数/);
  await key('Home');assert.equal(await txt('#number'),'0 / 11');
  await key('End');assert.equal(await count('#player.yes'),1);
  await click('#result');
  const output=JSON.parse(await download('#save-json'));
  assert.deepEqual(GL.relabel(output.G,output.mapping),output.H.edges);
  assert.deepEqual(output.canonical.edges,output.canonicalH.edges);
  await click('[data-map="0"]');
  assert.equal(await count('.node.spot'),2);
  assert.equal(await txt('#match-readout'),'G 0 ↔ H '+output.mapping[0]);
  const vertex=(k,v)=>'#graph'+k+' [data-v="'+v+'"]';
  const pos=async (k,v)=>loc(vertex(k,v)).getAttribute('transform');
  assert.equal(await pos('G',0),await pos('H',output.mapping[0]));
  await click('#align');assert.notEqual(await pos('G',0),await pos('H',output.mapping[0]));
  await click('#canonical');
  assert.equal(await loc(vertex('G',0)+' text').textContent(),String(output.canonical.label[0]));
  await click('#align');await click('#result');await loc('[data-edge]').first().click();
  assert.equal(await count('.chosen-edge'),2);
  await key('Escape');
  await click('#home');
  const box=await loc(vertex('G',0)+' .disk').boundingBox(), before=await pos('G',0);
  const point=[box.x+box.width/2,box.y+box.height/2];
  await tab.mouse.move(...point);await tab.mouse.down();
  await tab.mouse.move(point[0]-15,point[1]+17,{steps:4});await tab.mouse.up();
  assert.notEqual(await pos('G',0),before);
  await click(vertex('G',0)+' .disk');
  assert.equal(await count('#graphG .spot.node'),1);
  await key('Escape');
  await click('#expandG');assert.equal(await count('#panelG.big'),1);
  await key('Escape');assert.equal(await count('.board.big'),0);
  await click('#help');
  const pages=[8,13,14,21,24,29,35].map(n=>'../Paper/main.pdf#page='+n);
  assert.equal(await loc('a.paper').getAttribute('href'),pages[0]);
  assert.deepEqual(await loc('.guide-section a').evaluateAll(links=>links.map(a=>a.getAttribute('href'))),pages);
  await click('#close');
  console.log('Playback, inspection, mapping, labels, evidence and controls passed.');

  let total=0;
  for (const id of scenarios){
    await pair(id);
    const {g,h,mode}=Samples.preset(id);
    const expected=GL.solve(g,h,mode);
    assert.equal(await loc('#route').inputValue(),mode);
    await checkSize('G',g.n,g.edges.length);
    await checkSize('H',h.n,h.edges.length);
    if(id==='template'){
      assert(await loc('#n').isDisabled());
      assert.equal(await count('#graphG .in-f'),9);
      assert.equal(await count('#graphG .outside-f'),5);
      assert.match(await txt('#extra'),/13\.75/);
    }
    await click('#steps');
    const max=Number(await loc('#progress').getAttribute('max'));
    assert.equal(await count('#guide-list button'),max+1);
    let trial=false,messages=0;
    for(let i=1;i<=max;i++){
      await jump(i);total++;
      const title=await txt('#step-title');
      if(await count('#subline a')){
        const ref=await loc('#subline a').getAttribute('href');
        assert(pages.slice(0,3).includes(ref));
      }
      assert.equal(await count('#graphG .outside-f'),0);
      assert(!/undefined|NaN/.test(title+' '+await txt('#explain')));
      assert.equal(await count('#guide-list [aria-current=step]'),1);
      if(i<max)assert(await loc('#result').isHidden());
      if(/距离/.test(title)){
        messages++;
        assert(await count('#graphG .flow')>0);
        assert(await count('#graphG .node.seed')===3);
      }
      if(/试单独/.test(title)){
        trial=true;
        assert.equal(await count('#graphG .node.highlight'),1);
        if(id==='regular')assert.match(await txt('#extra'),/1, 3, 3, 1/);
      }
    }
    if(id==='regular'){
      assert(trial);assert.equal(await count('.links .missing'),1);
      assert.equal(await count('.links .mismatch'),1);
    }
    if(id==='seeds')assert.equal(messages,3);
    assert.equal(await count('#player.'+(expected.isomorphic?'yes':'no')),1);
    await click('#result');
    if(expected.isomorphic)assert.equal(await count('[data-map]'),g.n);
    const result=JSON.parse(await download('#save-json'));
    if(id==='template')assert.deepEqual(result.sampling,{F:Samples.cycle(10),p:.85});
    else assert(!('sampling' in result));
    assert.deepEqual(result.mapping,expected.mapping);
    assert.deepEqual(result.rejectedBy,expected.rejection);
    assert.deepEqual(result.canonical.edges,expected.canonical.edges);
    if(id==='switched'){
      assert.equal(result.canonicalH,null);
      await loc('[data-edge]').first().click();
      assert.equal(await count('.chosen-edge'),1);
      assert.match(await txt('#number'),/^0 /);
    } else await key('Escape');
  }
  console.log(scenarios.length+' examples and '+total+' replay steps passed.');

  await pair('template');await click('#sampling');
  assert.equal(await count('#template-preview circle'),10);
  assert(await loc('input[value=fixed]').isChecked());
  assert.match(await txt('#sampling-mean'),/13\.75/);
  assert.match(await txt('#law-description'),/D\/n ≤ p ≤ 1−D\/n/);
  await fill('#model-p',.99999999);assert.match(await txt('#sampling-mean'),/0\.99999999/);
  await fill('#template-edges','2');assert(await loc('#use-cycle').isDisabled());
  await click('#use-complete');assert.equal(await count('#template-preview circle'),2);
  await fill('#template-edges','4');await click('#use-cycle');
  assert.deepEqual(Samples.parse(await loc('#template-edges').inputValue()),Samples.cycle(4));
  await fill('#template-edges','4\n0 1\n1 0');await click('#sample-apply');
  assert(await loc('#sampling-error').isVisible());
  await fill('#template-edges','4\n0 1\n1 2');await fill('#model-p',1);
  assert.equal(await count('#template-preview circle'),4);
  await click('#sample-apply');await ready();
  await checkSize('G',4,2);await checkSize('H',4,2);
  assert.equal(await count('#graphG .in-f'),2);
  await fill('#p',0);await click('#drawG');await ready();
  await checkSize('G',4,4);await checkSize('H',4,4);
  assert.equal(await count('#graphG .outside-f'),4);
  await click('#drawH');await ready();
  await choose('#route','refine');await ready();
  await click('#lang');await click('#sampling');
  assert.deepEqual(Samples.parse(await loc('#template-edges').inputValue()),Samples.parse('4\n0 1\n1 2'));
  await click('#use-source');assert.equal(Samples.parse(await loc('#template-edges').inputValue()).edges.length,4);
  await click('#use-cycle');assert.deepEqual(Samples.parse(await loc('#template-edges').inputValue()),Samples.cycle(4));
  await click('#use-complete');await fill('#model-p',1);await click('#sample-apply');await ready();
  await checkSize('G',4,6);
  await click('#sampling');await loc('input[value=uniform]').check();
  assert(await loc('#template-controls').isHidden());
  await fill('#model-p',0);await click('#sample-apply');await ready();
  await checkSize('G',4,0);assert(await loc('#n').isEnabled());await click('#lang');
  console.log('Fixed F, edge lists, probability endpoints, mode changes and uniform sampling passed.');

  await pair('intro');await choose('#speed','4');
  await click('#play');await loc('#player.yes').waitFor({timeout:10500});
  await click('#play');assert.equal(await txt('#number'),'1 / 11');
  await fields(6,0);
  assert.equal(await txt('#play'),'抽取并演示');
  await choose('#route','refine');await ready();
  assert.equal(await loc('#n').inputValue(),'6');
  await click('#play');await loc('#player.yes').waitFor({timeout:10500});
  await click('#home');await checkSize('G',6,0);
  await choose('#kind','switch');
  assert.match(await txt('#toast'),/无法/);
  assert.equal(await loc('#kind').inputValue(),'shuffle');
  await choose('#kind','random');await ready();await fill('#ph',1);await key('Enter');await ready();
  await checkSize('H',6,15);await checkSize('G',6,0);
  await click('#end');assert.match(await txt('#explain'),/边数不同/);
  await choose('#kind','count');await ready();await checkSize('H',6,0);
  await choose('#kind','flip');await ready();await checkSize('H',6,1);
  await choose('#kind','complement');await ready();await checkSize('H',6,15);
  await choose('#kind','shuffle');await ready();
  await fields(1,1);await click('#drawG');await ready();await checkSize('G',1,0);
  assert(await loc('#minus').isDisabled());
  await choose('#kind','flip');assert.match(await txt('#toast'),/至少/);
  await fields(65,0);await click('#drawG');assert.match(await txt('#toast'),/64/);
  await fields(2,-.5);await click('#drawG');assert.match(await txt('#toast'),/概率/);
  await checkSize('G',1,0);
  await fields(64,1);await click('#drawG');await ready();
  await checkSize('G',64,2016);await checkSize('H',64,2016);
  await jump(2);assert.equal(await count('#graphG .links path'),0);
  await click('#end');assert.equal(await count('#player.yes'),1);
  await pair('switched');await click('#drawH');await ready();
  await checkSize('H',6,5);await checkSize('G',6,5);
  await choose('#kind','manual');
  for (const invalid of ['','4 2\n0 2','4\n2 2','4\n0 1\n1 0','4\n2 4']){
    await fill('#edge-input',invalid);await click('#apply-edges');assert(await loc('#input-error').isVisible());
  }
  await fill('#edge-input','4 2\n0 1\n2 3');
  assert.equal(await download('#save-edges'),'4 2\n0 1\n2 3\n');
  await click('#apply-edges');await ready();
  await checkSize('H',4,2);await click('#end');
  assert.match(await txt('#explain'),/顶点数不同/);
  await click('#editG');await fill('#edge-input','4\n0 2\n1 3');await click('#apply-edges');await ready();
  await click('#end');assert.equal(await count('#player.yes'),1);
  for (const route of ['paper','refine','kernel','auto']){
    await choose('#route',route);await ready();await click('#end');assert.equal(await count('#player.yes'),1);
  }
  console.log('Autoplay, all seven H modes, editing, validation, endpoints and route changes passed.');

  await pair('seeds');
  for (const [width,height] of [[1440,900],[1280,720],[1024,768],[910,820],[820,1050],[650,850],[539,900],[430,850],[390,844],[360,720],[320,697]]) {
    await tab.setViewportSize({width,height});
    for(const language of ['zh-CN','en']){
      if(await loc('html').getAttribute('lang')!==language)await click('#lang');
      await jump(6);
      const report=await tab.evaluate(()=>{
        const bounds=el=>el.getBoundingClientRect();
        const all=sel=>Array.from(document.querySelectorAll(sel));
        return {
          tooWide:document.documentElement.scrollWidth>window.innerWidth+1,
          controls:all('.board-head,.controls,.transport,.moves,.mast,.stepper').filter(el=>el.scrollWidth>el.clientWidth+1).map(el=>el.className),
          graphs:all('.drawing').map(el=>[bounds(el).width,bounds(el).height]),
          active:all('.symbol.play,.symbol.pause,.symbol.restart').length
        };
      });
      assert(!report.tooWide&&report.controls.length===0,JSON.stringify({width,language,report}));
      assert(report.graphs.every(([w,h])=>w>=130 && h>=135));
      assert(report.active>0);
    }
  }
  await click('#examples');assert.equal(await count('.example'),9);
  await click('[data-example="regular"]');await ready();
  await click('#end');assert.match(await txt('#step-title'),/Not isomorphic/);
  await click('#result');await click('#close');
  await click('#expandH');await click('#editH');await key('Escape');await key('Escape');
  assert.equal(await count('.big'),0);
  await click('#lang');
  await click('#help');await key('Escape');
  for(const [id,n,yes] of [['template',10,true],['pentagon',5,true],['switched',6,false],['seeds',17,true],['regular',8,false]]){
    await tab.goto(entry+'?lang=en&example='+id);await ready();
    assert.equal(await loc('html').getAttribute('lang'),'en');
    assert.equal(await loc('#project').getAttribute('href'),'../index.html');
    assert.equal(await count('#graphG .node'),n);
    await click('#end');assert.equal(await count(yes?'#player.yes':'#player.no'),1);
    await click('#lang');
    assert.equal(await loc('#project').getAttribute('href'),'../index-zh.html');
  }
  await tab.goto(entry+'?lang=zh&example=invalid');await ready();
  assert.equal(await loc('#kind').inputValue(),'shuffle');
  await checkSize('G',14,20);
  console.log('Project links opened the expected examples, languages and fallback.');
  assert.deepEqual(errors,[]);
  console.log('Desktop and narrow screens passed in both languages. No external requests or page errors.');
  await tab.close();
}
(async()=>{
  const browser=await chromium.launch({headless:true,executablePath});
  try {await run(browser);} finally {await browser.close();}
})().catch(e=>{console.error(e,errors);process.exitCode=1;});

