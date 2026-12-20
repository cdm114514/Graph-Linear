// The displayed map i -> 2i mod 5 is the verified mapping of the C5 example.
(() => {
  const demo = document.querySelector('.example');
  const star = demo.querySelector('.star');
  const vertices = [...star.querySelectorAll('g')];
  const path = star.querySelector('path');
  const cycle = [0, 2, 4, 1, 3];
  const points = vertices.map(v => [...v.getAttribute('transform').matchAll(/\d+/g)].map(m => +m[0]));
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let progress = 0, animation;

  function draw(t) {
    const positions = points.map(([x,y],v) => {
      const [u,w] = points[cycle.indexOf(v)];
      // Keep the two moving pairs apart in the middle of their journeys.
      const bow = Math.sin(Math.PI*t) * (v % 2 ? .17 : -.17);
      return [x+(u-x)*t+(w-y)*bow, y+(w-y)*t-(u-x)*bow];
    });
    vertices.forEach((v,i) => v.setAttribute('transform','translate('+positions[i]+')'));
    path.setAttribute('d','M'+cycle.map(v=>positions[v]).join(' L')+' Z');
  }

  function align() {
    cancelAnimationFrame(animation);
    const target = demo.matches(':hover, :focus-visible') ? 1 : 0;
    const start = performance.now(), initial = progress;
    if (target === initial) return;
    function frame(now) {
      const f = Math.min(1, Math.max(0, (now-start)/600));
      progress = initial+(target-initial)*f*f*(3-2*f);
      draw(progress);
      if (f<1) animation=requestAnimationFrame(frame);
    }
    if(!reduced.matches) animation=requestAnimationFrame(frame);
  }
  for(const type of ['pointerenter','pointerleave','focus','blur']) demo.addEventListener(type,align);
  reduced.addEventListener('change',()=>{cancelAnimationFrame(animation);progress=0;draw(0);});
})();
