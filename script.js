// Cusp & Canal: a Compass Digital concept page. Nothing here books, sells or sends anything:
// the form builds a message the visitor sends themselves.

// Contacts: Compass Digital's own details (on file in the org's landing registry).
// An empty string shows a visible "to be added" state instead of a guess.
const CONFIG = {
  whatsapp: '94763651998',
  whatsappLabel: '+94 76 365 1998',
  email: 'info@compassdigital.space',
  address: 'Colombo, Sri Lanka',
  brand: 'Cusp & Canal'
};

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const ease = (t) => t * t * (3 - 2 * t);
const body = document.body;
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const small = () => innerWidth < 900;

/* ---------- Contacts ---------- */
function fillContacts() {
  const wa = $('[data-c="whatsapp"]'), em = $('[data-c="email"]'), ad = $('[data-c="address"]');
  const missing = (el) => { el.textContent = 'to be added'; el.classList.add('is-missing'); el.removeAttribute('href'); };
  if (CONFIG.whatsapp) { wa.href = `https://wa.me/${CONFIG.whatsapp}`; wa.textContent = `WhatsApp ${CONFIG.whatsappLabel}`; wa.target = '_blank'; wa.rel = 'noopener'; } else missing(wa);
  if (CONFIG.email) { em.href = `mailto:${CONFIG.email}`; em.textContent = CONFIG.email; } else missing(em);
  if (CONFIG.address) ad.textContent = CONFIG.address; else missing(ad);
}

/* ---------- Before / after toggles ---------- */
let scene = null;
const toggleState = { enamel: false, dentine: false, pulp: false, root: false };
function setToggle(layer, after) {
  toggleState[layer] = after;
  body.dataset[layer] = after ? 'after' : 'before';
  $$(`.ba-btn[data-layer="${layer}"]`).forEach((b) => b.setAttribute('aria-pressed', String((b.dataset.value === 'after') === after)));
  if (scene) scene.setToggle(layer, after);
}
function bindToggles() {
  $$('.ba-btn').forEach((b) => b.addEventListener('click', () => setToggle(b.dataset.layer, b.dataset.value === 'after')));
}

/* ---------- Scroll: progress line, chapters, 3D keyframes ---------- */
const chapters = ['enamel', 'dentine', 'pulp', 'root'];
const LAYER_LABEL = { enamel: 'Layer 1 of 4 · Enamel', dentine: 'Layer 2 of 4 · Dentine', pulp: 'Layer 3 of 4 · Pulp', root: 'Layer 4 of 4 · Root and bone' };
// Tooth states, in the tooth's own units. side: how far right of centre the tooth sits on wide screens
// (fraction of half the view); up: how far up it sits on phones.
const STATES = {
  hero:    { scanY: 1.4,  camY: 0.15,  dist: 6.4, rotY: -0.95, lift: -1.25, focus: 0, show: 1, side: 0.42, up: 0 },
  enamel:  { scanY: 0.72, camY: 0.4,   dist: 4.3, rotY: -0.6,  lift: 0,     focus: 1, show: 1, side: 0.4,  up: 0.42 },
  dentine: { scanY: 0.3,  camY: 0.25,  dist: 4.7, rotY: -0.45, lift: 0,     focus: 2, show: 1, side: 0.4,  up: 0.42 },
  pulp:    { scanY: -0.05, camY: 0.02, dist: 5.1, rotY: -0.34, lift: 0,     focus: 3, show: 1, side: 0.4,  up: 0.42 },
  root:    { scanY: -1.85, camY: -0.42, dist: 6.7, rotY: -0.26, lift: 0,    focus: 4, show: 1, side: 0.4,  up: 0.42 },
  close:   { scanY: 1.4,  camY: -0.3,  dist: 7.6, rotY: 2.4,   lift: 0,     focus: 0, show: 1, side: 0.4,  up: 0.42 },
  gone:    { scanY: 1.4,  camY: -0.3,  dist: 8.4, rotY: 3.1,   lift: 0,     focus: 0, show: 0, side: 0.4,  up: 0.42 }
};
const KEYS = ['scanY', 'camY', 'dist', 'rotY', 'lift', 'focus', 'show', 'side', 'up'];
const TAN_HALF = Math.tan((28 / 2) * Math.PI / 180);
let stops = [];
let ticks = [];

function measure() {
  const vh = innerHeight, top = (el) => el.getBoundingClientRect().top + scrollY;
  const max = Math.max(1, document.documentElement.scrollHeight - vh);
  stops = [[0, STATES.hero]];
  for (const id of chapters) {
    const el = document.getElementById(id), t = top(el), h = el.offsetHeight;
    stops.push([t - vh * 0.25, STATES[id]], [t + h - vh * 0.75, STATES[id]]);
  }
  const clinic = $('#clinic'), ct = top(clinic);
  stops.push([ct - vh * 0.45, STATES.close], [ct + vh * 0.15, STATES.gone]);
  stops.sort((a, b) => a[0] - b[0]);

  const bar = $('.scanbar');
  ticks = $$('.scanbar a').map((a) => {
    const id = a.getAttribute('href').slice(1), el = document.getElementById(id);
    const at = id === 'top' ? 0 : clamp((top(el) - vh * 0.2) / max);
    a.parentElement.style.setProperty('--at', (at * 100).toFixed(2) + '%');
    return { a, id, at };
  });
  ticks[ticks.length - 1].at = Math.min(ticks[ticks.length - 1].at, 1);
  bar.classList.add('is-placed');
}

function stateAt(y) {
  if (y <= stops[0][0]) return { ...stops[0][1] };
  for (let i = 1; i < stops.length; i++) {
    const [y1, s1] = stops[i];
    if (y <= y1) {
      const [y0, s0] = stops[i - 1];
      const t = ease(clamp((y - y0) / Math.max(1, y1 - y0)));
      const out = {};
      for (const k of KEYS) out[k] = s0[k] + (s1[k] - s0[k]) * t;
      return out;
    }
  }
  return { ...stops[stops.length - 1][1] };
}

let lastLayer = '';
function onScroll() {
  const y = scrollY, vh = innerHeight;
  const max = Math.max(1, document.documentElement.scrollHeight - vh);
  const p = clamp(y / max);
  $('.scanbar-fill').style.setProperty('--progress', p.toFixed(4));
  let on = ticks[0];
  for (const t of ticks) if (p + 0.0005 >= t.at) on = t;
  for (const t of ticks) { t.a.classList.toggle('is-on', t === on); t.a.classList.toggle('is-passed', p >= t.at); t.a.toggleAttribute('aria-current', t === on); }

  let layer = 'scan';
  for (const id of chapters) {
    const r = document.getElementById(id).getBoundingClientRect();
    if (r.top < vh * 0.55 && r.bottom > vh * 0.45) layer = id;
  }
  if (layer !== lastLayer) {
    lastLayer = layer; body.dataset.layer = layer;
    $('.readout-text').textContent = LAYER_LABEL[layer] || 'Scan ready';
  }

  const s = stateAt(y);
  const stage = $('.stage');
  stage.style.setProperty('--readout-show', String(clamp(s.focus - 0.4) * s.show > 0 && layer !== 'scan' ? s.show : 0));
  stage.style.setProperty('--still-show', String(s.show));
  if (scene) {
    const aspect = innerWidth / Math.max(1, innerHeight), wide = !small();
    const half = s.dist * TAN_HALF;
    scene.setState({
      scanY: s.scanY, dist: s.dist, rotY: s.rotY, lift: s.lift, focus: s.focus, show: s.show,
      shiftX: wide ? -s.side * half * aspect : 0,
      camY: s.camY - (wide ? 0 : s.up * half)
    });
  }
}

let ticking = false;
function requestScroll() { if (!ticking) { ticking = true; requestAnimationFrame(() => { ticking = false; onScroll(); }); } }

/* ---------- Photo frames and the lightbox (GSAP ScrollTrigger) ---------- */
function motion() {
  const g = window.gsap, ST = window.ScrollTrigger;
  if (reduce || !g || !ST) return;
  g.registerPlugin(ST);
  g.from('.hero-copy > *', { y: 24, opacity: 0, duration: 0.8, ease: 'power3.out', stagger: 0.08 });
  $$('.scanframe').forEach((f) => {
    f.style.setProperty('--p', '0');
    ST.create({ trigger: f, start: 'top bottom', end: 'bottom top', onUpdate: (self) => f.style.setProperty('--p', self.progress.toFixed(4)) });
  });
  const lb = $('.lightbox'), films = $$('.film');
  if (!small()) {
    lb.style.setProperty('--tilt', '48deg');
    films.forEach((f) => f.style.setProperty('--lit', '0'));
    lb.style.setProperty('--scan', '0');
    ST.create({
      trigger: lb, start: 'top 95%', end: 'top 15%', scrub: 0.4,
      onUpdate: (self) => {
        const t = self.progress;
        lb.style.setProperty('--tilt', (48 * (1 - ease(clamp(t * 1.6)))).toFixed(2) + 'deg');
        const scan = clamp((t - 0.35) / 0.6);
        lb.style.setProperty('--scan', scan.toFixed(4));
        films.forEach((f, i) => f.style.setProperty('--lit', clamp((scan - i / films.length) * films.length * 1.2).toFixed(3)));
      }
    });
  }
  addEventListener('load', () => ST.refresh());
}

/* ---------- Photo viewer ---------- */
function bindViewer() {
  const dlg = $('#viewer'), img = $('#viewer-img');
  if (!dlg || typeof dlg.showModal !== 'function') return;
  $$('.film').forEach((b) => b.addEventListener('click', () => {
    const src = b.querySelector('img');
    img.src = b.dataset.full; img.alt = src.alt; dlg.showModal();
  }));
  $('.viewer-close').addEventListener('click', () => dlg.close());
  dlg.addEventListener('click', (e) => { if (e.target === dlg) dlg.close(); });
}

/* ---------- Booking planner: calendar first ---------- */
const HOURS = { 1: ['09:00', '17:00'], 2: ['09:00', '17:00'], 3: ['09:00', '17:00'], 4: ['09:00', '17:00'], 5: ['09:00', '17:00'], 6: ['09:00', '12:30'] }; // sample, last start times
const LUNCH = ['12:30', '13:00'];
const AHEAD_DAYS = 60;
const plan = { day: null, time: null, reasons: new Set(), lang: 'English' };
const fmtMonth = new Intl.DateTimeFormat('en-GB', { month: 'long', year: 'numeric' });
const fmtDay = new Intl.DateTimeFormat('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
const fmtDow = new Intl.DateTimeFormat('en-GB', { weekday: 'short' });
const fmtTime = new Intl.DateTimeFormat('en-GB', { hour: 'numeric', minute: '2-digit', hour12: true });
const today = new Date(); today.setHours(0, 0, 0, 0);
let shownMonth = new Date(today.getFullYear(), today.getMonth(), 1);

const toMin = (hm) => { const [h, m] = hm.split(':').map(Number); return h * 60 + m; };
const sameDay = (a, b) => a && b && a.getTime() === b.getTime();

function renderDow() {
  const row = $('.cal-dow'); row.textContent = '';
  for (let i = 0; i < 7; i++) { const d = new Date(2024, 0, 1 + i); const s = document.createElement('span'); s.textContent = fmtDow.format(d); row.append(s); }
}
function renderMonth() {
  const grid = $('#cal-days'); grid.textContent = '';
  $('#cal-title').textContent = fmtMonth.format(shownMonth);
  const first = shownMonth, lead = (first.getDay() + 6) % 7;
  const last = new Date(today); last.setDate(last.getDate() + AHEAD_DAYS);
  for (let i = 0; i < lead; i++) { const pad = document.createElement('span'); pad.className = 'day-pad'; pad.setAttribute('aria-hidden', 'true'); grid.append(pad); }
  const days = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate();
  for (let n = 1; n <= days; n++) {
    const d = new Date(first.getFullYear(), first.getMonth(), n);
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'day'; b.textContent = String(n);
    const closed = !HOURS[d.getDay()], past = d < today, far = d > last;
    if (closed) b.classList.add('is-closed');
    if (sameDay(d, today)) b.classList.add('is-today');
    b.disabled = closed || past || far || slotsFor(d).length === 0;
    b.setAttribute('aria-label', fmtDay.format(d) + (closed ? ', closed' : b.disabled ? ', not available' : ''));
    b.setAttribute('aria-pressed', String(sameDay(d, plan.day)));
    b.addEventListener('click', () => pickDay(d));
    grid.append(b);
  }
  const prev = $('[data-month="-1"]'), next = $('[data-month="1"]');
  prev.disabled = shownMonth <= new Date(today.getFullYear(), today.getMonth(), 1);
  next.disabled = new Date(shownMonth.getFullYear(), shownMonth.getMonth() + 1, 1) > last;
}
function slotsFor(d) {
  const h = HOURS[d.getDay()]; if (!h) return [];
  const out = [], now = new Date(), isToday = sameDay(d, today);
  for (let m = toMin(h[0]); m <= toMin(h[1]); m += 30) {
    if (m >= toMin(LUNCH[0]) && m <= toMin(LUNCH[1]) && d.getDay() !== 6) continue;
    if (isToday && m <= now.getHours() * 60 + now.getMinutes() + 60) continue;
    out.push(m);
  }
  return out;
}
function pickDay(d) {
  plan.day = d; plan.time = null;
  renderMonth();
  const step = $('.step-time'); step.disabled = false;
  $('.step-details').disabled = true;
  const box = $('#slots'); box.textContent = '';
  $('#time-hint').textContent = `Times on ${fmtDay.format(d)}`;
  let group = '';
  for (const m of slotsFor(d)) {
    const g = m < 12 * 60 ? 'Morning' : 'Afternoon';
    if (g !== group) { group = g; const p = document.createElement('p'); p.className = 'slot-group'; p.textContent = g; box.append(p); }
    const t = new Date(d); t.setHours(Math.floor(m / 60), m % 60);
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'slot'; b.setAttribute('role', 'radio'); b.setAttribute('aria-checked', 'false');
    b.textContent = fmtTime.format(t); b.dataset.label = b.textContent;
    b.addEventListener('click', () => pickTime(b));
    box.append(b);
  }
  const firstSlot = box.querySelector('.slot');
  if (firstSlot) firstSlot.focus({ preventScroll: small() ? false : true });
}
function pickTime(b) {
  $$('.slot').forEach((s) => s.setAttribute('aria-checked', String(s === b)));
  plan.time = b.dataset.label;
  $('.step-details').disabled = false;
}
function bindPlanner() {
  renderDow(); renderMonth();
  $$('[data-month]').forEach((b) => b.addEventListener('click', () => {
    shownMonth = new Date(shownMonth.getFullYear(), shownMonth.getMonth() + Number(b.dataset.month), 1); renderMonth();
  }));
  $$('.chip[data-reason]').forEach((c) => c.addEventListener('click', () => {
    const on = c.getAttribute('aria-pressed') !== 'true';
    c.setAttribute('aria-pressed', String(on));
    on ? plan.reasons.add(c.dataset.reason) : plan.reasons.delete(c.dataset.reason);
  }));
  $$('.chip[data-lang]').forEach((c) => c.addEventListener('click', () => {
    $$('.chip[data-lang]').forEach((o) => o.setAttribute('aria-checked', String(o === c)));
    plan.lang = c.dataset.lang;
  }));
  const form = $('#planner');
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const name = $('#f-name'), phone = $('#f-phone');
    const okName = name.value.trim().length > 1;
    const okPhone = phone.value.replace(/\D/g, '').length >= 9;
    name.setAttribute('aria-invalid', String(!okName)); $('#e-name').hidden = okName;
    phone.setAttribute('aria-invalid', String(!okPhone)); $('#e-phone').hidden = okPhone;
    if (!okName || !okPhone) { (okName ? phone : name).focus(); $('#form-status').textContent = 'Please check the highlighted fields.'; return; }
    if (!plan.day || !plan.time) { $('#form-status').textContent = 'Please pick a day and a time first.'; return; }
    $('#form-status').textContent = '';
    showSlip(name.value.trim(), phone.value.trim(), $('#f-note').value.trim());
  });
  $('#slip-edit').addEventListener('click', () => { $('#slip').hidden = true; $('#f-name').focus(); });
}
function showSlip(name, phone, note) {
  const rows = [
    ['Day', fmtDay.format(plan.day)], ['Time', plan.time],
    ['Visit for', plan.reasons.size ? [...plan.reasons].join(', ') : 'Not said'],
    ['Name', name], ['Phone', phone], ['Language', plan.lang]
  ];
  if (note) rows.push(['Note', note]);
  const dl = $('#slip-rows'); dl.textContent = '';
  for (const [k, v] of rows) { const dt = document.createElement('dt'); dt.textContent = k; const dd = document.createElement('dd'); dd.textContent = v; dl.append(dt, dd); }
  const text = [`Hello, I would like to request an appointment (from the ${CONFIG.brand} concept page).`, ...rows.map(([k, v]) => `${k}: ${v}`)].join('\n');
  const wa = $('#send-wa'), mail = $('#send-mail');
  if (CONFIG.whatsapp) wa.href = `https://wa.me/${CONFIG.whatsapp}?text=${encodeURIComponent(text)}`; else { wa.removeAttribute('href'); wa.textContent = 'WhatsApp number to be added'; }
  if (CONFIG.email) mail.href = `mailto:${CONFIG.email}?subject=${encodeURIComponent('Appointment request: ' + CONFIG.brand)}&body=${encodeURIComponent(text)}`; else { mail.removeAttribute('href'); mail.textContent = 'Email to be added'; }
  const slip = $('#slip'); slip.hidden = false; slip.focus();
}

/* ---------- 3D: only where it will run well ---------- */
function webglOK() {
  try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch { return false; }
}
const lowPower = (navigator.hardwareConcurrency || 8) <= 4 && innerWidth < 600;
const want3D = !reduce && !lowPower && webglOK();

fillContacts();
bindToggles();
bindViewer();
bindPlanner();
measure();
onScroll();
addEventListener('scroll', requestScroll, { passive: true });
addEventListener('resize', () => { measure(); requestScroll(); });
addEventListener('load', () => { measure(); requestScroll(); });
motion();

// Start the 3D last, after every constant above is declared (see tests/site.test.mjs).
if (want3D) {
  import('./assets/js/tooth3d.bundle.js?v=1').then((m) => {
    scene = m.createToothScene($('.stage-canvas'), { mobile: small() });
    for (const k of chapters) scene.setToggle(k, toggleState[k]);
    body.classList.remove('no-3d'); body.classList.add('has-3d');
    onScroll();
  }).catch((err) => { console.warn('3D view unavailable, showing the drawing instead.', err); });
}
