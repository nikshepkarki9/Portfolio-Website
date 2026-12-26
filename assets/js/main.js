const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

// Menu: a highlight slides to the link under the pointer, and rests on the current page
const nav = $('.bar nav');
const mark = document.createElement('i');
mark.className = 'mark';
nav.prepend(mark);
nav.classList.add('live');
function moveMark(link) {
  mark.style.opacity = link ? 1 : 0;
  if (link) { mark.style.width = link.offsetWidth + 'px'; mark.style.transform = `translateX(${link.offsetLeft}px)`; }
  $$('a', nav).forEach(a => a.classList.toggle('lit', a === link));
}
const rest = () => moveMark($('[aria-current]', nav));
$$('a', nav).forEach(a => { a.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') moveMark(a); }); a.addEventListener('focus', () => moveMark(a)); });
nav.addEventListener('pointerleave', rest);
nav.addEventListener('focusout', rest);
new ResizeObserver(rest).observe(nav);
requestAnimationFrame(() => mark.classList.add('ready'));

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

// Contact: send the form to the inbox without leaving the page
const form = $('#form');
if (form) {
  const TO = 'info.nikshepkarki@gmail.com', KEY = 'contact-draft';
  const note = $('#note'), send = $('#send'), fields = ['name', 'email', 'about', 'message'];
  const store = fn => { try { return fn(sessionStorage); } catch { return null; } };
  const draft = () => Object.fromEntries(fields.map(f => [f, form.elements[f].value]));
  // Keep a half-written message if the page reloads
  const old = JSON.parse(store(s => s.getItem(KEY)) || '{}');
  fields.forEach(f => { if (old[f]) form.elements[f].value = old[f]; });
  form.addEventListener('input', () => store(s => s.setItem(KEY, JSON.stringify(draft()))));
  form.addEventListener('submit', async e => {
    e.preventDefault();
    if (send.disabled || form.elements._honey.value) return;
    send.disabled = true; send.textContent = 'Sending'; note.textContent = '';
    const d = draft();
    try {
      const res = await fetch('https://formsubmit.co/ajax/' + TO, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({ ...d, _subject: `Website message from ${d.name}: ${d.about}`, _template: 'table' }),
        signal: AbortSignal.timeout(20000),
      });
      const out = await res.json();
      if (!res.ok || String(out.success) !== 'true') throw new Error(out.message);
      form.reset(); store(s => s.removeItem(KEY));
      note.textContent = 'Thank you. Your message has been sent.';
    } catch {
      const mail = document.createElement('a');
      mail.href = `mailto:${TO}?subject=${encodeURIComponent(d.about + ', from ' + d.name)}&body=${encodeURIComponent(d.message)}`;
      mail.textContent = 'Send it from your email app';
      note.replaceChildren('Your message was not sent. ', mail, ' instead.');
    }
    send.disabled = false; send.textContent = 'Send message';
  });
}

// Footer: drag the sun from midnight to midnight. It starts at the time in Nepal now.
const sky = $('#sky');
if (sky) {
  const hour = $('#hour'), clock = $('#clock'), scene = sky.parentNode;
  const KEYS = [[0, '#0a1433', '#1d2c63'], [4.8, '#13204d', '#4a4a86'], [6.2, '#6d86c4', '#ffc7a0'], [8.5, '#a9d0f5', '#e4f1fd'], [15.5, '#a9d0f5', '#e4f1fd'], [17.6, '#7f8fd0', '#ffb48a'], [19, '#1b2658', '#6a4f86'], [20.5, '#0a1433', '#1d2c63'], [24, '#0a1433', '#1d2c63']];
  const rgb = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
  const blend = (a, b, t) => { const x = rgb(a), y = rgb(b); return `rgb(${x.map((v, i) => Math.round(v + (y[i] - v) * t))})`; };
  const set = h => {
    let i = 0; while (i < KEYS.length - 2 && h > KEYS[i + 1][0]) i++;
    const a = KEYS[i], b = KEYS[i + 1], t = (h - a[0]) / (b[0] - a[0]), s = scene.style;
    s.setProperty('--top', blend(a[1], b[1], t)); s.setProperty('--low', blend(a[2], b[2], t));
    s.setProperty('--x', h / 24); s.setProperty('--y', Math.sin(h / 24 * Math.PI));
    scene.classList.toggle('night', h < 5.6 || h > 18.2);
    hour.value = h;
    const m = Math.round(h * 60) % 1440;
    clock.textContent = `${String(m / 60 | 0).padStart(2, '0')}:${String(m % 60).padStart(2, '0')} in Nepal`;
    hour.setAttribute('aria-valuetext', clock.textContent);
  };
  const at = e => { const b = sky.getBoundingClientRect(); set(Math.min(24, Math.max(0, (e.clientX - b.left - 40) / (b.width - 80) * 24))); };
  sky.addEventListener('pointerdown', e => { sky.setPointerCapture(e.pointerId); if (e.pointerType === 'mouse') e.preventDefault(); at(e); });
  sky.addEventListener('pointermove', e => { if (e.buttons) at(e); });
  hour.addEventListener('input', () => set(+hour.value));
  set((Date.now() / 60000 + 345) % 1440 / 60);
}

// Single-file preview only: shows one page at a time from the address hash
const views = $$('main[data-view]');
if (views.length) {
  const route = () => {
    const id = location.hash.slice(1);
    const spot = id && document.getElementById(id);
    const page = views.find(v => v.dataset.view === id) || (spot && spot.closest('main')) || views[0];
    views.forEach(v => { v.hidden = v !== page; });
    $$('.bar nav a').forEach(a => { if (a.hash === '#' + page.dataset.view) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
    rest();
    if (spot && page.contains(spot)) spot.scrollIntoView({ behavior: 'instant' }); else scrollTo({ top: 0, behavior: 'instant' });
  };
  addEventListener('hashchange', () => { if (document.startViewTransition && !calm) document.startViewTransition(route); else route(); });
  route();
}
