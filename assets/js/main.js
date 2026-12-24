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

// Home: say hello in another language. It plays through once, and stops when someone chooses.
const tongues = $$('#tongues button');
if (tongues.length) {
  const word = $('#word'), sound = $('#sound');
  const hello = b => {
    tongues.forEach(t => t.setAttribute('aria-pressed', t === b));
    word.textContent = b.dataset.word;
    word.lang = b.textContent === 'Urdu' ? 'ur' : 'ne';
    sound.textContent = `${b.dataset.say}, in ${b.textContent}`;
    word.classList.remove('in'); void word.offsetWidth; word.classList.add('in');
  };
  let turn = 0, timer = 0;
  const stop = () => { clearInterval(timer); seen.disconnect(); };
  const seen = new IntersectionObserver(([e]) => {
    clearInterval(timer);
    if (e.isIntersecting && !calm) timer = setInterval(() => { turn = (turn + 1) % tongues.length; hello(tongues[turn]); if (!turn) stop(); }, 2200);
  }, { threshold: .5 });
  seen.observe(word);
  tongues.forEach(b => b.addEventListener('click', () => { stop(); hello(b); }));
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
