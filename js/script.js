/* Akanksha's 17th birthday — vanilla JS. Content lives in js/content.js */
(() => {
'use strict';
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const rand = (a, b) => a + Math.random() * (b - a);
const pick = a => a[Math.floor(Math.random() * a.length)];
const wait = ms => new Promise(r => setTimeout(r, ms));

/* =============== render messages =============== */
function renderMessage(el, text, opts = {}) {
  el.textContent = '';
  const blocks = text.trim().split(/\n{2,}/);
  blocks.forEach((b, i) => {
    const p = document.createElement('p');
    p.textContent = b.trim();
    if (i === 0) p.className = 'greet';
    if (/^SEE YA/i.test(b)) p.className = 'closing';
    if (/^~/.test(b)) p.className = 'sig';
    el.appendChild(p);
  });
}
if (ENVELOPE_LETTER_TEXT.trim()) renderMessage($('#letterText'), ENVELOPE_LETTER_TEXT);
else $('#letterText').innerHTML = '<p class="placeholder"><strong>ENVELOPE_LETTER_TEXT is empty.</strong><br>Harshit\'s letter goes here. Open <code>js/content.js</code>, paste the letter between the backticks of <code>ENVELOPE_LETTER_TEXT</code>, and save.</p>';
renderMessage($('#giftText'), GIFT_MESSAGE);
$('#finalTitle').textContent = FINAL_WISH.title;
$('#finalText').textContent = FINAL_WISH.text;

/* =============== particle engine (one canvas) =============== */
const FX = (() => {
  const cv = $('#fx'), ctx = cv.getContext('2d');
  let W, H, ps = [], running = false, last = 0, shower = null;
  const img = {};
  [['petal','flowers'],['peony','flowers'],['heart','stickers'],['sparkle','stickers'],['clover','stickers'],['star','stickers']]
    .forEach(([n, d]) => { const i = new Image(); i.src = `assets/${d}/${n}.svg`; img[n] = i; });
  const COLORS = ['#f9b9cb', '#fbd3c0', '#e3d8f4', '#f4d58a', '#fff3e6', '#f08fae'];
  function size() {
    const dpr = Math.min(devicePixelRatio || 1, 2);
    W = innerWidth; H = innerHeight;
    cv.width = W * dpr; cv.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  size(); addEventListener('resize', size);
  function add(p) { if (ps.length < 220) ps.push(p); start(); }
  function start() { if (!running) { running = true; last = performance.now(); requestAnimationFrame(tick); } }
  const k = reduce ? .3 : 1;

  function confetti(x, y, n = 60) {
    n = Math.round(n * k);
    for (let i = 0; i < n; i++) {
      const a = rand(-Math.PI * .95, -Math.PI * .05), s = rand(180, 460);
      add({ c: pick(COLORS), shape: Math.random() < .5 ? 'r' : 'o', x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s,
        g: 520, drag: .6, w: rand(6, 11), rot: rand(0, 6), vr: rand(-8, 8), life: rand(1.6, 2.6), max: 2.6, sway: 0 });
    }
  }
  function burst(name, x, y, n, o = {}) {
    n = Math.max(1, Math.round(n * k));
    for (let i = 0; i < n; i++) {
      const a = rand(-Math.PI * .9, -Math.PI * .1), s = rand(o.min || 60, o.max || 220);
      add({ img: img[name], x: x + rand(-8, 8), y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - (o.lift || 0),
        g: o.g ?? 90, drag: .8, w: rand(o.w1 || 16, o.w2 || 28), rot: rand(0, 6), vr: rand(-3, 3), life: rand(1.6, 2.8), max: 2.8, sway: 0 });
    }
  }
  function rise(name, x, y, n, spread = 80) {      // gentle float-up (gift)
    n = Math.max(1, Math.round(n * k));
    for (let i = 0; i < n; i++) {
      setTimeout(() => add({ img: img[name], x: x + rand(-spread, spread), y: y + rand(-10, 30), vx: rand(-20, 20), vy: rand(-110, -50),
        g: -4, drag: .2, w: rand(12, 24), rot: rand(-.5, .5), vr: rand(-1, 1), life: rand(2.4, 3.8), max: 3.8, sway: rand(10, 30) }), i * 60);
    }
  }
  function startShower(sec = 5.5) { shower = { until: performance.now() + sec * 1000, acc: 0 }; start(); }
  function spawnShower(dt) {
    shower.acc += dt * 26 * k;
    while (shower.acc >= 1) {
      shower.acc--;
      const r = Math.random();
      const base = { x: rand(-20, W + 20), y: -40, vx: rand(-18, 18), vy: rand(70, 150), g: 8, drag: .05, rot: rand(0, 6), vr: rand(-2.5, 2.5), life: 99, max: 99, sway: rand(14, 40), ph: rand(0, 6) };
      if (r < .5) add({ ...base, img: img.petal, w: rand(16, 28) });
      else if (r < .68) add({ ...base, img: img.peony, w: rand(28, 48), vy: rand(60, 110) });
      else if (r < .82) add({ ...base, c: pick(COLORS), shape: Math.random() < .5 ? 'r' : 'o', w: rand(6, 10) });
      else if (r < .92) add({ ...base, img: img.sparkle, w: rand(10, 18), vy: rand(40, 90) });
      else add({ ...base, img: img.heart, w: rand(12, 20) });
    }
  }
  function tick(now) {
    const dt = Math.min(.05, (now - last) / 1000); last = now;
    if (shower) { if (now > shower.until) shower = null; else spawnShower(dt); }
    ctx.clearRect(0, 0, W, H);
    for (let i = ps.length - 1; i >= 0; i--) {
      const p = ps[i];
      p.vy += p.g * dt; p.vx -= p.vx * p.drag * dt; if (p.g > 100) p.vy -= p.vy * p.drag * dt * .5;
      p.t = (p.t || 0) + dt; p.life -= dt;
      p.x += (p.vx + (p.sway ? Math.sin(p.t * 2 + (p.ph || 0)) * p.sway : 0)) * dt; p.y += p.vy * dt; p.rot += p.vr * dt;
      if (p.y > H + 60 || p.y < -80 || p.life <= 0) { ps.splice(i, 1); continue; }
      ctx.globalAlpha = Math.max(0, Math.min(1, p.life / .6));
      ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot);
      if (p.img) { if (p.img.complete) ctx.drawImage(p.img, -p.w / 2, -p.w / 2, p.w, p.w); }
      else { ctx.fillStyle = p.c; if (p.shape === 'o') { ctx.beginPath(); ctx.arc(0, 0, p.w / 2.2, 0, 7); ctx.fill(); } else ctx.fillRect(-p.w / 2, -p.w / 4, p.w, p.w / 2); }
      ctx.restore();
    }
    ctx.globalAlpha = 1;
    if (ps.length || shower) requestAnimationFrame(tick); else { running = false; ctx.clearRect(0, 0, W, H); }
  }
  return { confetti, burst, rise, startShower };
})();

/* =============== ambient floating petals (few, cheap) =============== */
if (!reduce) {
  const box = $('#petals'), n = innerWidth < 600 ? 7 : 12;
  for (let i = 0; i < n; i++) {
    const im = document.createElement('img');
    im.src = 'assets/flowers/petal.svg'; im.alt = ''; im.width = 20; im.height = 26;
    im.style.cssText = `left:${rand(0, 100)}%;width:${rand(14, 26)}px;animation-duration:${rand(16, 28)}s;animation-delay:${-rand(0, 24)}s;--sw:${rand(-60, 60)}px`;
    box.appendChild(im);
  }
}

/* =============== the panda =============== */
const Panda = (() => {
  const el = $('#panda'), img = $('.p-body img', el), bubble = $('.bubble', el), btxt = $('span', bubble);
  const POSES = ['idle','walk-left','walk-right','sitting','happy','waving','blowing','surprised','sleeping','celebration'];
  const dims = {};
  POSES.forEach(n => { const i = new Image(); i.onload = () => { dims[n] = [i.naturalWidth, i.naturalHeight]; if (n === cur) setPose(n, true); }; i.src = `assets/panda/${n}.png`; });
  let cur = 'idle', x = innerWidth / 2, moveId = 0, stepT, bubT, flip = false, busyUntil = 0, lastAct = Date.now(), asleep = false;
  const Hpx = () => parseFloat(getComputedStyle(el).height) || 150;
  const scale = () => Hpx() / 380;
  function setPose(n, force) {
    if (n === cur && !force) return;
    cur = n; img.src = `assets/panda/${n}.png`;
    const d = dims[n]; if (d) { img.style.width = d[0] * scale() + 'px'; }
  }
  const halfW = () => (dims.idle ? dims.idle[0] * scale() : 100) / 2;
  const clampX = v => Math.max(halfW() + 6, Math.min(innerWidth - halfW() - 6, v));
  function place(v, ms) { x = v; el.style.transitionDuration = ms + 'ms'; el.style.transform = `translate3d(${v}px,0,0)`; }
  place(innerWidth / 2, 0);

  function say(text, ms = 3600) {
    clearTimeout(bubT); btxt.textContent = text;
    bubble.classList.add('show');
    bubble.style.setProperty('--shift', '0px');
    const half = bubble.offsetWidth / 2; let shift = 0;
    if (x - half < 8) shift = 8 - (x - half); else if (x + half > innerWidth - 8) shift = innerWidth - 8 - (x + half);
    bubble.style.setProperty('--shift', shift + 'px');
    if (ms) bubT = setTimeout(() => bubble.classList.remove('show'), ms);
  }
  function walkTo(target, after) {
    const id = ++moveId, t = clampX(target), dist = Math.abs(t - x);
    clearInterval(stepT);
    if (dist < 12) { el.classList.remove('walking'); after && after(); return; }
    if (reduce) { place(t, 0); after && after(); return; }
    const ms = Math.max(600, Math.min(5000, dist / 95 * 1000)), dir = t > x ? 'walk-right' : 'walk-left';
    el.classList.add('walking'); setPose(dir); flip = false;
    stepT = setInterval(() => { flip = !flip; setPose(flip ? 'idle' : dir); }, 230);
    el.style.transitionTimingFunction = 'ease-in-out';
    place(t, ms);
    setTimeout(() => { if (id !== moveId) return; clearInterval(stepT); el.classList.remove('walking'); setPose('idle'); after && after(); }, ms + 40);
  }
  function pose(n, ms = 0) { setPose(n); if (ms) { const id = moveId; setTimeout(() => { if (id === moveId && !asleep) setPose('idle'); }, ms); } }
  function cheer(ms = 3000) { el.classList.add('cheer'); setTimeout(() => el.classList.remove('cheer'), ms); }
  function hand() { return [x + 4, innerHeight - Hpx() * .45]; }
  function throwPeonies(n = 4) { const [hx, hy] = hand(); FX.burst('peony', hx, hy, n, { min: 90, max: 230, g: 160, w1: 20, w2: 34 }); FX.burst('petal', hx, hy, n * 2, { min: 40, max: 160, g: 60 }); }
  function busy(ms) { busyUntil = Date.now() + ms; }
  function react(poseName, text, o = {}) {
    busy(o.busy || 4500); asleep = false; setPose(poseName); if (text) say(text, o.ms);
    if (o.cheer) cheer(o.cheer); if (o.flowers) throwPeonies(o.flowers);
    if (o.back !== false) { const id = moveId; setTimeout(() => { if (id === moveId) setPose('idle'); }, o.hold || 3200); }
  }
  function touch() {
    lastAct = Date.now();
    if (asleep) { asleep = false; react('surprised', PANDA_LINES.wake, { hold: 1800 }); }
  }
  ['pointerdown', 'keydown', 'scroll', 'touchstart'].forEach(e => addEventListener(e, touch, { passive: true }));

  /* roaming + sleeping */
  function roamLoop() {
    setTimeout(() => {
      const now = Date.now();
      if (!asleep && now > busyUntil && now - lastAct > 5000 && !document.hidden) {
        if (now - lastAct > 45000) { asleep = true; setPose('sleeping'); say(PANDA_LINES.sleepy, 0); }
        else {
          const r = Math.random(), reading = el.classList.contains('peek');
          if (!reading && r < .6) {
            const dest = innerWidth * rand(.12, .88);
            walkTo(dest, () => { if (Math.random() < .5) { setPose('blowing'); throwPeonies(3); say(pick(PANDA_LINES.idle)); setTimeout(() => setPose('idle'), 2400); }
              else if (Math.random() < .5) { setPose('waving'); say(pick(PANDA_LINES.idle)); setTimeout(() => setPose('idle'), 2600); } else { setPose('sitting'); setTimeout(() => setPose('idle'), 4000); } });
          } else if (r < .85) { setPose('waving'); setTimeout(() => setPose('idle'), 2200); }
        }
      } else if (asleep && now - lastAct < 2000) { /* handled by touch */ }
      roamLoop();
    }, rand(9000, 14000));
  }
  if (!reduce) roamLoop();

  img.addEventListener('click', () => { if (el.classList.contains('peek')) return; busy(3500); react('happy', pick(PANDA_LINES.poke), { flowers: 3, cheer: 1200, hold: 2200 }); });
  addEventListener('resize', () => { setPose(cur, true); place(clampX(x), 0); });

  return { say, walkTo, pose, react, cheer, throwPeonies, busy, el, get x() { return x; }, setPeek: v => el.classList.toggle('peek', v) };
})();

/* =============== section guidance =============== */
const state = { letterOpen: false, giftOpen: false, current: 'welcome', done: {} };
const GUIDE = {
  welcome: { x: .5,  pose: 'waving',   line: PANDA_LINES.welcome },
  cake:    { x: .15, pose: 'happy',    line: PANDA_LINES.cake },
  letter:  { x: .85, pose: 'idle',     line: PANDA_LINES.letter },
  gift:    { x: .15, pose: 'surprised',line: PANDA_LINES.gift },
  shower:  { x: .5,  pose: 'happy',    line: PANDA_LINES.shower }
};
function targetX(id) {
  const vw = innerWidth, g = GUIDE[id];
  if (vw >= 1100 && id !== 'welcome' && id !== 'shower') {          // keep to the gutters beside the 640px column
    const gut = Math.max(90, (vw - 700) / 2 - 90);
    return g.x < .5 ? gut : vw - gut;
  }
  return vw * g.x;
}
function updatePeek() {
  const reading = (state.current === 'letter' && state.letterOpen) || (state.current === 'gift' && state.giftOpen);
  Panda.setPeek(reading && innerWidth < 1100);
}
function guide(id) {
  state.current = id; updatePeek();
  const g = GUIDE[id]; Panda.busy(5000);
  const first = !state.done[id]; state.done[id] = true;
  Panda.walkTo(targetX(id), () => {
    Panda.pose(g.pose, 2800);
    const already = (id === 'gift' && state.giftOpen) || (id === 'letter' && state.letterOpen);
    if (first && !already) Panda.say(g.line, 4200);
  });
}
const io = new IntersectionObserver(es => {
  es.forEach(e => { if (e.isIntersecting && state.current !== e.target.id) guide(e.target.id); });
}, { threshold: .55 });
$$('.sec').forEach(s => io.observe(s));
$$('[data-scroll]').forEach(b => b.addEventListener('click', () => $(b.dataset.scroll).scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' })));
addEventListener('load', () => setTimeout(() => Panda.say(PANDA_LINES.welcome, 4500), 700));

/* welcome button */
$('#begin').addEventListener('click', () => {
  Panda.react('happy', PANDA_LINES.begin, { cheer: 1500, hold: 2000 });
  setTimeout(() => $('#cake').scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' }), 600);
});

/* =============== cake =============== */
(function buildCake() {
  const NS = 'http://www.w3.org/2000/svg';
  const add = (id, html) => $(id).insertAdjacentHTML('beforeend', html);
  const h1 = [14, 24, 12, 28, 16, 22, 12, 26, 14], h2 = [12, 22, 14, 26, 12, 20, 14];
  let s = ''; h1.forEach((h, i) => s += `<rect x="${50 + i * 28}" y="200" width="16" height="${h}" rx="8"/>`); add('#drips1', s);
  s = ''; h2.forEach((h, i) => s += `<rect x="${92 + i * 24}" y="138" width="14" height="${h}" rx="7"/>`); add('#drips2', s);
  s = ''; for (let xx = 52; xx <= 290; xx += 18) s += `<circle cx="${xx}" cy="278" r="8"/>`;
  for (let xx = 92; xx <= 250; xx += 18) s += `<circle cx="${xx}" cy="186" r="7"/>`; add('#piping', s);
  s = ''; [[60,240,'#f4d58a'],[100,262,'#e3d8f4'],[236,246,'#f4d58a'],[270,264,'#fbd3c0'],[122,160,'#f4d58a'],[212,168,'#f9b9cb'],[160,176,'#e3d8f4'],[250,160,'#f4d58a'],[96,170,'#fbd3c0']]
    .forEach(([a, b, c]) => s += `<circle cx="${a}" cy="${b}" r="3" fill="${c}"/>`); add('#sprinkles', s);
  const flame = (cx, cy) => `<g transform="translate(${cx} ${cy})"><g class="flame"><path d="M0 0C-10-8-9-24 0-36 9-24 10-8 0 0Z" fill="url(#flameG)"/><path d="M0 -2C-4-6-4-14 0-20 4-14 4-6 0 -2Z" fill="#fff8dc"/></g><path class="smoke" d="M0 -6c-6-8 6-14 0-24"/></g>`;
  let c = '';
  // numeral candles 1 and 7 (the "17")
  [['1', 140, 142], ['7', 202, 205]].forEach(([n, tx, fx]) => {
    c += `<g class="candle"><text x="${tx}" y="126" text-anchor="middle" font-family="Fraunces,Georgia,serif" font-weight="800" font-size="88" fill="#f9b9cb" stroke="#d6a85a" stroke-width="3" paint-order="stroke">${n}</text>
      <path d="M${fx} 62v-8" stroke="#8a5a6b" stroke-width="2.5" stroke-linecap="round"/>${flame(fx, 54)}<circle cx="${fx}" cy="40" r="26" fill="transparent"/></g>`;
  });
  // small candles on the lower tier
  [48, 66, 274, 292].forEach(xx => c += `<g class="candle"><rect x="${xx - 4}" y="160" width="8" height="28" rx="3" fill="#fff4ea" stroke="#f08fae" stroke-width="1.5"/><path d="M${xx} 160v-6" stroke="#8a5a6b" stroke-width="2"/>${flame(xx, 154).replace(/-36/g, '-26').replace(/-24/g, '-18')}<circle cx="${xx}" cy="146" r="16" fill="transparent"/></g>`);
  add('#candles', c);
})();

const candles = $$('.candle');
const cakeMsg = $('#birthdayMsg');
let cakeDone = false;
function checkAllOut() {
  if (cakeDone || candles.some(c => !c.classList.contains('out'))) return;
  cakeDone = true;
  $('#relight').hidden = false; $('#blow').hidden = true; $('#cakeHint').hidden = true;
  const r = $('#cakeSvg').getBoundingClientRect();
  FX.confetti(r.left + r.width / 2, r.top + r.height * .3, 90);
  setTimeout(() => FX.confetti(r.left + r.width * .2, r.top + r.height * .45, 40), 250);
  setTimeout(() => FX.confetti(r.left + r.width * .8, r.top + r.height * .45, 40), 450);
  Panda.react('celebration', PANDA_LINES.blown, { cheer: 3200, flowers: 5, hold: 4200, busy: 7000 });
  cakeMsg.classList.add('open');
  setTimeout(() => cakeMsg.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'center' }), 500);
}
candles.forEach(c => c.addEventListener('click', () => { if (c.classList.contains('out')) return; c.classList.add('out'); Panda.pose('blowing', 1200); checkAllOut(); }));
$('#blow').addEventListener('click', async () => {
  Panda.react('blowing', 'Hoooo...', { hold: 2500, ms: 1500, busy: 6000 });
  for (const c of candles) { if (!c.classList.contains('out')) { c.classList.add('out'); await wait(reduce ? 0 : 170); } }
  checkAllOut();
});
$('#relight').addEventListener('click', () => {
  candles.forEach(c => c.classList.remove('out')); cakeDone = false; cakeMsg.classList.remove('open');
  $('#relight').hidden = true; $('#blow').hidden = false; $('#cakeHint').hidden = false;
  Panda.react('happy', 'Ooh, another wish? Go for it!', { hold: 2500 });
});

/* =============== envelope =============== */
const env = $('#envelope'), envWrap = $('#envWrap'), letterSheet = $('#letterSheet');
env.addEventListener('click', async () => {
  if (state.letterOpen) return;
  state.letterOpen = true;
  env.classList.add('open'); envWrap.classList.add('open'); env.setAttribute('aria-expanded', 'true');
  $('#letterPrompt').textContent = 'A letter from Harshit.';
  Panda.react('surprised', null, { hold: 1200, busy: 6000 });
  const r = env.getBoundingClientRect(); FX.rise('sparkle', r.left + r.width / 2, r.top + r.height * .4, 10, 120); FX.rise('heart', r.left + r.width / 2, r.top + r.height * .5, 5, 100);
  await wait(reduce ? 0 : 1500);
  letterSheet.classList.add('open');
  letterSheet.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
  Panda.react('happy', PANDA_LINES.letterOpen, { hold: 2600, busy: 6000 });
  setTimeout(() => { Panda.pose('sitting'); updatePeek(); }, 3200);
});

/* =============== gift =============== */
const giftBtn = $('#giftBox'), giftArea = $('.gift-area'), giftSheet = $('#giftSheet');
giftBtn.addEventListener('click', async () => {
  if (state.giftOpen) return;
  state.giftOpen = true;
  giftBtn.classList.add('open'); giftArea.classList.add('open'); giftBtn.setAttribute('aria-expanded', 'true');
  $('#giftPrompt').textContent = 'A small note, just for you.';
  const r = giftBtn.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height * .35;
  FX.rise('sparkle', cx, cy, 16, 110); FX.rise('heart', cx, cy, 10, 90); FX.rise('star', cx, cy, 5, 100); FX.rise('clover', cx, cy, 3, 90);
  FX.burst('sparkle', cx, cy, 14, { min: 80, max: 260, g: 40, w1: 10, w2: 20 });
  Panda.react('celebration', PANDA_LINES.giftOpen, { cheer: 2400, flowers: 3, hold: 3200, busy: 6000 });
  await wait(reduce ? 0 : 1200);
  giftSheet.classList.add('open');
  giftSheet.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
  setTimeout(() => { Panda.pose('sitting'); updatePeek(); }, 3400);
});

/* =============== peony shower =============== */
const showerBtn = $('#showerBtn'); showerBtn.classList.add('pulse');
let showering = false;
showerBtn.addEventListener('click', () => {
  if (showering) return; showering = true; showerBtn.classList.remove('pulse'); showerBtn.disabled = true;
  Panda.setPeek(false);
  const secs = reduce ? 2.5 : 6;
  FX.startShower(secs);
  FX.confetti(innerWidth * .5, innerHeight * .55, 50);
  setTimeout(() => FX.confetti(innerWidth * .25, innerHeight * .6, 25), 900);
  setTimeout(() => FX.confetti(innerWidth * .75, innerHeight * .6, 25), 1500);
  Panda.react('celebration', PANDA_LINES.showerGo, { cheer: secs * 1000, flowers: 6, hold: secs * 1000, busy: 12000, ms: 4000 });
  const t = setInterval(() => Panda.throwPeonies(3), 1800); setTimeout(() => clearInterval(t), secs * 1000);
  setTimeout(() => { $('#finalWish').classList.add('open'); $('#finalWish').scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'center' }); }, 1500);
  setTimeout(() => { showering = false; showerBtn.disabled = false; showerBtn.textContent = 'Shower again 🌸'; }, secs * 1000 + 800);
});

/* =============== music: user-activated only =============== */
const Music = (() => {
  const btn = $('#music'), label = $('.music-label', btn);
  let on = false, mode = null, audio, ctx, master, timer, next = 0, step = 0;
  const hz = m => 440 * Math.pow(2, (m - 69) / 12);
  const prog = [[48,[60,64,67]],[45,[57,60,64]],[41,[57,60,65]],[43,[59,62,67]],[48,[60,64,67]],[52,[59,64,67]],[41,[57,60,65]],[43,[59,62,67]]];
  const mel = [[3,5,4],[2,4,3],[3,4,5],[4,3,2],[3,5,6],[4,5,3],[3,4,2],[4,3,1]];   // indexes into chord tones across 2 octaves
  const EIGHTH = .4;
  function setUI() { btn.setAttribute('aria-pressed', on); btn.setAttribute('aria-label', on ? 'Pause music' : 'Play music'); label.textContent = on ? 'Music on' : 'Music off'; }
  function note(f, t, vel, dur, bell = true) {
    const o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'sine'; o.frequency.value = f; o.connect(g); g.connect(master);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vel, t + .006); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
    o.start(t); o.stop(t + dur + .05);
    if (bell) { const o2 = ctx.createOscillator(), g2 = ctx.createGain(); o2.type = 'sine'; o2.frequency.value = f * 4.01; o2.connect(g2); g2.connect(master);
      g2.gain.setValueAtTime(0, t); g2.gain.linearRampToValueAtTime(vel * .18, t + .004); g2.gain.exponentialRampToValueAtTime(.0001, t + .35); o2.start(t); o2.stop(t + .4); }
  }
  function schedule(s, t) {
    const bar = Math.floor(s / 8) % 8, i = s % 8, [root, tones] = prog[bar];
    const arp = [tones[0], tones[1], tones[2], tones[1] + 12, tones[2] + 12, tones[1] + 12, tones[2], tones[1]];
    note(hz(arp[i] + 12), t, .09, 1.6);
    if (i === 0) { note(hz(root), t, .16, 2.6, false); note(hz(root + 12), t, .06, 2.2, false); }
    const m = mel[bar], pos = [0, 3, 6].indexOf(i);
    if (pos >= 0) { const idx = m[pos], base = tones[idx % 3] + (idx >= 3 ? 12 : 0) + 12; note(hz(base + 12), t + .01, .13, 2.2); }
    if (i === 0 && bar % 4 === 0) note(hz(96), t + .02, .035, 2.8);   // soft chime
  }
  function startSynth() {
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return false;
    if (!ctx) {
      ctx = new AC(); master = ctx.createGain(); master.gain.value = 0;
      const conv = ctx.createConvolver(), len = ctx.sampleRate * 2.2, buf = ctx.createBuffer(2, len, ctx.sampleRate);
      for (let ch = 0; ch < 2; ch++) { const d = buf.getChannelData(ch); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3); }
      conv.buffer = buf; const wet = ctx.createGain(); wet.gain.value = .5;
      master.connect(ctx.destination); master.connect(conv); conv.connect(wet); wet.connect(ctx.destination);
    }
    ctx.resume(); mode = 'synth'; next = ctx.currentTime + .1;
    master.gain.cancelScheduledValues(ctx.currentTime); master.gain.linearRampToValueAtTime(.8, ctx.currentTime + 1.5);
    clearInterval(timer); timer = setInterval(() => { while (next < ctx.currentTime + .6) { schedule(step++, next); next += EIGHTH; } }, 150);
    return true;
  }
  function stopSynth() { if (!ctx) return; clearInterval(timer); master.gain.cancelScheduledValues(ctx.currentTime); master.gain.linearRampToValueAtTime(0, ctx.currentTime + .4); setTimeout(() => { if (!on) ctx.suspend(); }, 500); }
  async function turnOn() {
    on = true; setUI();
    if (typeof MUSIC_FILE === 'string' && MUSIC_FILE && mode !== 'synth') {
      try { audio = audio || Object.assign(new Audio(MUSIC_FILE), { loop: true, volume: .6 }); await audio.play(); mode = 'file'; return; }
      catch (e) { audio = null; }
    }
    if (!startSynth()) { on = false; setUI(); }
  }
  function turnOff() { on = false; setUI(); if (mode === 'file' && audio) audio.pause(); else stopSynth(); }
  btn.addEventListener('click', () => (on ? turnOff() : turnOn()));
  document.addEventListener('visibilitychange', () => { if (document.hidden && on) { turnOff(); } });
  setUI();
})();

})();
