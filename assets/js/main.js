const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

// Home: posters turn in 3D as the row scrolls
const flow = $('#flow');
if (flow) {
  const cards = $$('.card', flow);
  const turn = () => {
    const mid = flow.scrollLeft + flow.clientWidth / 2;
    cards.forEach(c => {
      const d = Math.max(-1.6, Math.min(1.6, (c.offsetLeft + c.offsetWidth / 2 - mid) / (flow.clientWidth * .36)));
      const far = Math.abs(d);
      c.style.transform = calm ? '' : `perspective(1300px) translateX(${-d * 15}%) rotateY(${-d * 30}deg) scale(${1.06 - far * .13})`;
      c.style.opacity = 1 - far * .28;
      c.style.zIndex = 10 - Math.round(far * 5);
      c.classList.toggle('now', far < .35);
    });
  };
  const nearest = () => {
    const mid = flow.scrollLeft + flow.clientWidth / 2;
    return cards.reduce((b, c, i) => Math.abs(c.offsetLeft + c.offsetWidth / 2 - mid) < Math.abs(cards[b].offsetLeft + cards[b].offsetWidth / 2 - mid) ? i : b, 0);
  };
  const go = (i, how = 'smooth') => {
    const c = cards[(i + cards.length) % cards.length];
    flow.scrollTo({ left: c.offsetLeft + c.offsetWidth / 2 - flow.clientWidth / 2, behavior: calm ? 'instant' : how });
  };
  let tick = 0;
  flow.addEventListener('scroll', () => { cancelAnimationFrame(tick); tick = requestAnimationFrame(turn); }, { passive: true });
  $('#back').addEventListener('click', () => go(nearest() - 1));
  $('#fwd').addEventListener('click', () => go(nearest() + 1));
  flow.addEventListener('keydown', e => {
    if (e.key === 'ArrowLeft') { e.preventDefault(); go(nearest() - 1); }
    if (e.key === 'ArrowRight') { e.preventDefault(); go(nearest() + 1); }
  });
  let placed = false;
  const size = new ResizeObserver(() => { if (flow.clientWidth && !placed) { placed = true; go(2, 'instant'); } turn(); });
  size.observe(flow);
}

// Work: full-screen image viewer
const view = $('#view');
if (view) {
  const shots = $$('.shots img');
  let at = 0;
  const show = i => { at = (i + shots.length) % shots.length; const m = $('img', view); m.src = shots[at].src; m.alt = shots[at].alt; };
  shots.forEach((s, i) => s.parentNode.addEventListener('click', () => { show(i); view.showModal(); }));
  $('#prev').addEventListener('click', () => show(at - 1));
  $('#next').addEventListener('click', () => show(at + 1));
  $('#close').addEventListener('click', () => view.close());
  view.addEventListener('keydown', e => { if (e.key === 'ArrowLeft') show(at - 1); if (e.key === 'ArrowRight') show(at + 1); });
}

// Contact: copy the address
const copy = $('#copy');
if (copy) copy.addEventListener('click', async () => {
  try { await navigator.clipboard.writeText('info.nikshepkarki@gmail.com'); copy.textContent = 'Copied'; }
  catch { copy.textContent = 'Select the address above to copy it'; }
  setTimeout(() => { copy.textContent = 'Copy email address'; }, 2200);
});

// Single-file preview only: shows one page at a time from the address hash
const views = $$('main[data-view]');
if (views.length) {
  const route = () => {
    const id = location.hash.slice(1);
    const spot = id && document.getElementById(id);
    const page = views.find(v => v.dataset.view === id) || (spot && spot.closest('main')) || views[0];
    views.forEach(v => { v.hidden = v !== page; });
    $$('.bar nav a').forEach(a => { if (a.hash === '#' + page.dataset.view) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
    if (spot && page.contains(spot)) spot.scrollIntoView({ behavior: 'instant' }); else scrollTo({ top: 0, behavior: 'instant' });
  };
  addEventListener('hashchange', () => { if (document.startViewTransition && !calm) document.startViewTransition(route); else route(); });
  route();
}
