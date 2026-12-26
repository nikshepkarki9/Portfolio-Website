// Home page: things to play with
const TAU = Math.PI * 2, clamp = (v, a, b) => Math.min(b, Math.max(a, v)), mix = (a, b, t) => a + (b - a) * t;
const ease = t => t < .5 ? 2 * t * t : 1 - (2 - 2 * t) ** 2 / 2;
const used = el => el.closest('.act').classList.add('used');

// Keeps a canvas sharp at its shown size, and draws again when that changes
function fit(canvas, draw) {
  const ctx = canvas.getContext('2d');
  new ResizeObserver(() => {
    const dpr = Math.min(devicePixelRatio || 1, 2);
    if (!canvas.clientWidth) return;
    canvas.width = canvas.clientWidth * dpr; canvas.height = canvas.clientHeight * dpr;
    draw();
  }).observe(canvas);
  return ctx;
}
const inView = (el, fn, threshold = .35) => new IntersectionObserver(([e]) => fn(e.isIntersecting), { threshold }).observe(el);

// Three panels: the chosen one opens wide
const acts = $$('.act'), opened = [];
function openAct(i) {
  acts.forEach((a, k) => {
    a.classList.toggle('on', k === i);
    $('h3 button', a).setAttribute('aria-expanded', k === i);
  });
  lockTools();
  if (opened[i]) opened[i]();
}
const stacked = matchMedia('(max-width: 860px)');
const lockTools = () => acts.forEach(a => { $('.tools', a).inert = !stacked.matches && !a.classList.contains('on'); });
stacked.addEventListener('change', lockTools);
lockTools();
acts.forEach((a, i) => $('h3 button', a).addEventListener('click', () => { if (!stacked.matches) openAct(i); }));

// Graphic design: weave a Dhaka pattern. One thread repeats across the whole cloth.
{
  const loom = $('#loom'), INK = ['#e2628f', '#f4b73f', '#fff6e6', '#1a8a7a', '#10264a'], N = 20;
  const ring = [1, 1, 2, 4, 3, 3, 2, 0, 4, 4, 1, 4, 3, 4, 2, 4, 0, 4, 1];
  const shapes = [
    (x, y) => x + y,
    (x, y) => Math.max(x, y) + (x + y) / 2,
    (x, y) => Math.abs(x - y) + Math.min(x, y) / 2,
    (x, y) => Math.max(x + y - 4, Math.abs(x - y) * 1.5),
    (x, y) => (x * y) / 5 + Math.abs(x - y) / 2,
  ];
  const weave = (threads, shape) => Array.from({ length: N * N }, (_, i) => {
    const x = Math.abs(i % N - 9.5), y = Math.abs((i / N | 0) - 9.5);
    return threads[Math.floor(shape(x, y)) % threads.length];
  });
  let cloth = weave(ring, shapes[0]), old = cloth.map(() => 2), front = calm ? 1 : 0, thread = 0, raf = 0, last = '';
  const size = () => loom.width / Math.max(26, Math.round(loom.clientWidth / 19));
  const draw = () => {
    const c = size(), rows = Math.ceil(loom.height / c), cols = Math.ceil(loom.width / c), edge = front * (rows + 1);
    for (let r = 0; r < rows; r++) {
      const from = r < edge ? cloth : old, y0 = Math.floor(r * c), y1 = Math.floor((r + 1) * c);
      for (let q = 0; q < cols; q++) {
        const x0 = Math.floor(q * c);
        pen.fillStyle = INK[from[(r % N) * N + q % N]];
        pen.fillRect(x0, y0, Math.floor((q + 1) * c) - x0, y1 - y0);
      }
    }
    if (front < 1) { pen.fillStyle = '#fff'; pen.fillRect(0, Math.floor(edge) * c, loom.width, Math.max(3, c * .3)); }
  };
  const pen = fit(loom, draw);
  const run = () => {
    cancelAnimationFrame(raf);
    if (calm) { front = 1; draw(); return; }
    const t0 = performance.now();
    const step = t => { front = clamp((t - t0) / 1300, 0, 1); draw(); if (front < 1) raf = requestAnimationFrame(step); };
    raf = requestAnimationFrame(step);
  };
  let begun = false;
  inView(loom, yes => { if (yes && !begun) { begun = true; run(); } });
  const put = e => {
    const b = loom.getBoundingClientRect(), c = size() * b.width / loom.width;
    const x = Math.floor((e.clientX - b.left) / c), y = Math.floor((e.clientY - b.top) / c);
    if (last === x + ',' + y || x < 0 || y < 0) return;
    last = x + ',' + y;
    const u = x % N, v = y % N, m = N - 1;
    [[u, v], [m - u, v], [u, m - v], [m - u, m - v], [v, u], [m - v, u], [v, m - u], [m - v, m - u]].forEach(([p, q]) => { cloth[q * N + p] = thread; });
    if (front === 1) draw();
    used(loom);
  };
  loom.addEventListener('pointerdown', e => { loom.setPointerCapture(e.pointerId); last = ''; put(e); });
  loom.addEventListener('pointermove', e => { if (e.buttons) (e.getCoalescedEvents ? e.getCoalescedEvents() : [e]).forEach(put); });
  const threads = $$('.threads button');
  threads.forEach((b, i) => b.addEventListener('click', () => { thread = i; threads.forEach(t => t.setAttribute('aria-pressed', t === b)); }));
  let turn = 0;
  $('#reweave').addEventListener('click', () => {
    old = front === 1 ? cloth : old; turn = (turn + 1) % shapes.length;
    const bag = [];
    while (bag.length < 13) { const k = Math.random() * 5 | 0; bag.push(k); if (Math.random() < .35) bag.push(k); if (Math.random() < .5) bag.push(4); }
    cloth = weave(bag, shapes[turn]); front = 0; run(); used(loom);
  });
}

// Video editing: a five-second film through a Newar window
{
  const scrub = $('#scrub'), play = $('#play'), code = $('#code'), wall = $('#wall'), out = $('#view-out'), tint = $('#tint'), birds = $('#birds'), doors = $$('.door');
  const about = (el, x, y, s) => el.setAttribute('transform', `translate(${x} ${y}) scale(${s}) translate(${-x} ${-y})`);
  const NIGHT = [10, 20, 64], DAWN = [255, 140, 84];
  const icon = d => $('path', play).setAttribute('d', d);
  const set = p => {
    const open = ease(clamp(p / .34, 0, 1)), push = clamp((p - .3) / .5, 0, 1) ** 2.2, light = clamp(p / .5, 0, 1), day = clamp((p - .5) / .4, 0, 1);
    doors[0].setAttribute('transform', `translate(196 0) scale(${mix(1, .1, open)} 1) translate(-196 0)`);
    doors[1].setAttribute('transform', `translate(284 0) scale(${mix(1, .1, open)} 1) translate(-284 0)`);
    const near = mix(1, 8, push);
    about(wall, 240, 171, near);
    wall.style.display = push === 1 ? 'none' : '';
    about(out, 238, 180, Math.min(1, Math.max(mix(.44, 1, ease(clamp((p - .1) / .8, 0, 1))), (12 + 66 * near) / 180)));
    tint.setAttribute('fill', `rgb(${NIGHT.map((n, i) => Math.round(mix(n, DAWN[i], light)))})`);
    tint.style.opacity = mix(mix(.86, .5, light), 0, day);
    birds.setAttribute('transform', `translate(${mix(-60, 330, clamp((p - .55) / .45, 0, 1))} ${mix(40, 0, p)})`);
    scrub.style.setProperty('--p', p * 100 + '%');
    const f = Math.round(p * 120);
    code.textContent = String(f / 24 | 0).padStart(2, '0') + ':' + String(f % 24).padStart(2, '0');
  };
  let raf = 0;
  const stop = () => { cancelAnimationFrame(raf); raf = 0; icon('M8 5v14l11-7z'); play.setAttribute('aria-label', 'Play'); };
  const start = () => {
    stop();
    let p = +scrub.value >= 1000 ? 0 : scrub.value / 1000, was = performance.now();
    icon('M7 5h4v14H7zM13 5h4v14h-4z'); play.setAttribute('aria-label', 'Pause');
    const step = t => {
      p = Math.min(1, p + Math.max(0, t - was) / 5000); was = t;
      scrub.value = p * 1000; set(p);
      if (p < 1) raf = requestAnimationFrame(step); else stop();
    };
    raf = requestAnimationFrame(step);
  };
  play.addEventListener('click', () => { used(play); if (raf) stop(); else start(); });
  scrub.addEventListener('input', () => { stop(); used(play); set(scrub.value / 1000); });
  set(0);
  opened[1] = () => { if (!calm && +scrub.value === 0) start(); };
  let shown = false;
  inView($('#film'), yes => { if (!yes) stop(); else if (stacked.matches && !shown && !calm) { shown = true; start(); } }, .6);
}

// Social media: every tap in the pond brings more fish
{
  const pond = $('#pond'), shoal = $('#shoal'), MAX = 40;
  const P = d => new Path2D(d);
  const BODY = P('M-92 0Q-46-52 26-32 60-20 74 0 60 20 26 32-46 52-92 0Z'), TAIL = P('M-84 0l-44-34q12 34 0 68z'), RAYS = P('M-120-22l26 16M-124 0h28M-120 22l26-16');
  const FINS = P('M-20-41q20-26 50-20l-8 30M-14 41q18 20 40 16l-4-24'), RIBS = P('M-66-20q14 20 0 40M-50-28q14 28 0 56M-34-34q14 34 0 68M-18-36q14 36 0 72M-2-34q14 34 0 68M14-31q14 31 0 62'), GILL = P('M34-28q14 28 0 56'), PETAL = P('M0 0q-13-19 0-36 13 17 0 36z');
  const LOOK = [['#f4b73f', '#e2628f'], ['#46b3a3', '#f4b73f'], ['#f08fb0', '#1a8a7a'], ['#8fc1ea', '#e2628f']];
  const fish = [], rings = [];
  let w = 0, h = 0, k = 1, back = null, raf = 0, was = 0, live = false;
  const add = (x, y, to) => {
    const c = LOOK[fish.length % LOOK.length];
    fish.push({ x, y, a: to ? Math.atan2(to.y - y, to.x - x) : Math.random() * TAU, v: 50 + Math.random() * 35, s: .3 + Math.random() * .22, t: Math.random() * 9, w: 0, c, to, until: 4 });
    if (fish.length > MAX) fish.shift();
  };
  const paper = () => {
    back = document.createElement('canvas'); back.width = pond.width; back.height = pond.height;
    const g = back.getContext('2d'); g.scale(k, k);
    g.fillStyle = '#fff1d6'; g.fillRect(0, 0, w, h);
    g.strokeStyle = '#2f86a833'; g.lineWidth = 2; g.lineCap = 'round';
    for (let y = 62, r = 0; y < h - 40; y += 26, r++) for (let x = (r % 2) * 34 - 10; x < w; x += 68) { g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 11, y - 9, x + 22, y); g.quadraticCurveTo(x + 33, y + 9, x + 44, y); g.stroke(); }
    const n = Math.round(w / 24), q = w / n;
    for (let i = 0; i < n; i++) {
      g.fillStyle = ['#1a8a7a', '#e2628f', '#f4b73f'][i % 3];
      g.beginPath(); g.moveTo(i * q, 0); g.lineTo(i * q + q, 0); g.lineTo(i * q + q / 2, 20); g.fill();
      g.beginPath(); g.moveTo(i * q, h); g.lineTo(i * q + q, h); g.lineTo(i * q + q / 2, h - 20); g.fill();
    }
    g.fillStyle = '#10264a'; g.fillRect(0, 26, w, 3); g.fillRect(0, h - 29, w, 3);
  };
  const lotus = (x, y, s, a) => {
    pen.save(); pen.translate(x, y); pen.rotate(a); pen.scale(s, s); pen.lineWidth = 2.5; pen.strokeStyle = '#10264a';
    for (let i = 0; i < 8; i++) { pen.fillStyle = i % 2 ? '#f4b73f' : '#e2628f'; pen.fill(PETAL); pen.stroke(PETAL); pen.rotate(TAU / 8); }
    pen.fillStyle = '#10264a'; pen.beginPath(); pen.arc(0, 0, 8, 0, TAU); pen.fill(); pen.restore();
  };
  const draw = () => {
    if (!back) return;
    pen.setTransform(1, 0, 0, 1, 0, 0); pen.drawImage(back, 0, 0); pen.scale(k, k);
    rings.forEach(r => { for (let i = 0; i < 3; i++) { const q = r.t * 130 - i * 24; if (q > 0) { pen.globalAlpha = clamp(1 - r.t / 1.5, 0, 1); pen.strokeStyle = '#1b5fd0'; pen.lineWidth = 3; pen.beginPath(); pen.arc(r.x, r.y, q, 0, TAU); pen.stroke(); } } });
    pen.globalAlpha = 1;
    const T = was / 1000;
    lotus(w * .14, h * .27, 1, T * .15); lotus(w * .86, h * .66, 1.25, -T * .12); lotus(w * .68, h * .2, .7, T * .2);
    pen.strokeStyle = '#10264a'; pen.lineJoin = 'round';
    fish.forEach(f => {
      pen.save(); pen.translate(f.x, f.y); pen.rotate(f.a); pen.scale(f.s, f.s * (Math.cos(f.a) < 0 ? -1 : 1));
      pen.lineWidth = 4;
      pen.save(); pen.translate(-84, 0); pen.rotate(Math.sin(f.t * 9) * .35); pen.translate(84, 0); pen.fillStyle = f.c[1]; pen.fill(TAIL); pen.stroke(TAIL); pen.lineWidth = 2.5; pen.stroke(RAYS); pen.restore();
      pen.fillStyle = f.c[1]; pen.fill(FINS); pen.stroke(FINS);
      pen.fillStyle = f.c[0]; pen.fill(BODY); pen.stroke(BODY); pen.stroke(GILL); pen.lineWidth = 2.5; pen.stroke(RIBS);
      pen.lineWidth = 3; pen.fillStyle = '#fff'; pen.beginPath(); pen.arc(50, -5, 9, 0, TAU); pen.fill(); pen.stroke();
      pen.fillStyle = '#10264a'; pen.beginPath(); pen.arc(52, -5, 4, 0, TAU); pen.fill();
      pen.restore();
    });
  };
  const pen = fit(pond, () => {
    const W = w, H = h;
    w = pond.clientWidth; h = pond.clientHeight; k = pond.width / w;
    if (!fish.length) { add(w * .4, h * .4); add(w * .6, h * .6); fish[0].a = .1; fish[1].a = 3.2; }
    else fish.forEach(f => { f.x *= w / W; f.y *= h / H; });
    paper(); draw();
  });
  const move = dt => {
    rings.forEach(r => { r.t += dt; }); while (rings.length && rings[0].t > 1.6) rings.shift();
    fish.forEach(f => {
      f.t += dt * (f.to ? 1.6 : 1); f.w += (Math.random() - .5) * dt * 7; f.w *= .985;
      let aim = f.a + f.w, turn = 1.8, go = f.v;
      const m = 60;
      if (f.to && (f.until -= dt) > 0) { aim = Math.atan2(f.to.y - f.y, f.to.x - f.x); turn = 3.4; go = f.v * 2.7; if (Math.hypot(f.to.x - f.x, f.to.y - f.y) < 46) f.to = null; }
      else { f.to = null; if (f.x < m || f.x > w - m || f.y < m + 20 || f.y > h - m - 20) { aim = Math.atan2(h / 2 - f.y, w / 2 - f.x); turn = 2.6; } }
      const d = Math.atan2(Math.sin(aim - f.a), Math.cos(aim - f.a));
      f.a += clamp(d, -turn * dt, turn * dt);
      fish.forEach(o => { if (o !== f) { const x = f.x - o.x, y = f.y - o.y, q = Math.hypot(x, y) || 1; if (q < 64) { f.x += x / q * (64 - q) * 1.6 * dt; f.y += y / q * (64 - q) * 1.6 * dt; } } });
      f.x += Math.cos(f.a) * go * dt; f.y += Math.sin(f.a) * go * dt;
    });
  };
  const loop = t => { move(Math.min(.05, (t - was) / 1000)); was = t; draw(); raf = live ? requestAnimationFrame(loop) : 0; };
  inView(pond, yes => { live = yes && !calm; if (live && !raf) { was = performance.now(); raf = requestAnimationFrame(loop); } }, .1);
  const around = (x, y) => { const a = Math.random() * TAU, q = 30 + Math.random() * 130; return { x: clamp(x + Math.cos(a) * q, 60, w - 60), y: clamp(y + Math.sin(a) * q * .8, 70, h - 70) }; };
  const post = (x, y) => {
    used(pond); rings.push({ x, y, t: 0 });
    fish.forEach(f => { f.to = around(x, y); f.until = 3 + Math.random(); });
    for (let i = 0; i < 3; i++) {
      const side = Math.random() * TAU, to = around(x, y);
      if (calm) add(clamp(x + Math.cos(side) * 90, 60, w - 60), clamp(y + Math.sin(side) * 70, 70, h - 70));
      else add(clamp(w / 2 + Math.cos(side) * w, -60, w + 60), clamp(h / 2 + Math.sin(side) * h, -60, h + 60), to);
    }
    shoal.textContent = fish.length + ' fish';
    if (calm) { rings.length = 0; draw(); }
  };
  pond.addEventListener('click', e => { const b = pond.getBoundingClientRect(); post(e.clientX - b.left, e.clientY - b.top); });
  $('#share').addEventListener('click', () => post(w * (.3 + Math.random() * .4), h * (.35 + Math.random() * .3)));
}

// Portrait: slide between the photo and the drawing
{
  const swap = $('#swap'), reveal = $('#reveal');
  const set = v => { reveal.value = v; swap.style.setProperty('--x', v + '%'); };
  let touched = false, raf = 0;
  const at = e => { const b = swap.getBoundingClientRect(); set(clamp((e.clientX - b.left) / b.width * 100, 0, 100)); };
  const grab = () => { touched = true; cancelAnimationFrame(raf); };
  swap.addEventListener('pointerdown', e => { grab(); swap.setPointerCapture(e.pointerId); if (e.pointerType === 'mouse') e.preventDefault(); at(e); });
  swap.addEventListener('pointermove', e => { if (e.buttons) at(e); });
  reveal.addEventListener('input', () => { grab(); set(+reveal.value); });
  set(calm ? 50 : 96);
  inView(swap, yes => {
    if (!yes || touched || calm || raf) return;
    const t0 = performance.now(), stops = [[0, 96], [900, 22], [1900, 52]];
    const step = t => {
      const q = t - t0, i = q < 900 ? 0 : 1, [a, b] = [stops[i], stops[i + 1]];
      set(mix(a[1], b[1], ease(clamp((q - a[0]) / (b[0] - a[0]), 0, 1))));
      if (q < 1900 && !touched) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
  }, .55);
}

// Closing line: pick the words, and they go into the contact form
{
  const WHAT = [['a poster', 'Graphic design'], ['a reel', 'Video editing'], ['a social media plan', 'Social media'], ['a music video', 'Video editing'], ['a thumbnail', 'Graphic design'], ['a documentary', 'Video editing']];
  const WHOM = [['a festival'], ['a film'], ['a campaign'], ['a concert'], ['my brand']];
  const pick = (id, list) => {
    const b = $(id), s = $('span', b); let i = 0;
    b.addEventListener('click', () => {
      i = (i + 1) % list.length; s.textContent = list[i][0]; b.setAttribute('aria-label', list[i][0] + ', change');
      if (!calm) { s.animate([{ transform: 'translateY(70%)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 380, easing: 'cubic-bezier(.2,1.3,.4,1)' }); $('svg', b).animate([{ rotate: '0deg' }, { rotate: '360deg' }], { duration: 500, easing: 'ease-out' }); }
    });
    return () => list[i];
  };
  const what = pick('#what', WHAT), whom = pick('#whom', WHOM);
  $('#idea').addEventListener('click', () => {
    const KEY = 'contact-draft', box = $('#form'), line = `I need ${what()[0]} for ${whom()[0]}.`;
    let d = {};
    try { d = JSON.parse(sessionStorage.getItem(KEY) || '{}'); } catch {}
    const rest = (d.message || '').replace(/^I need [^\n]*\n?/, '');
    d.about = what()[1]; d.message = line + '\n' + rest;
    try { sessionStorage.setItem(KEY, JSON.stringify(d)); } catch {}
    if (box) { box.elements.about.value = d.about; box.elements.message.value = d.message; }
  });
}
