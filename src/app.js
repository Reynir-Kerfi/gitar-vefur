// Gagnvirkni vefsins. Allt efni er í HTML; hér er aðeins spilun og val.
import * as T from './theory.js';
import * as D from './draw.js';
import * as S from './sound.js';

const $$ = (q, r = document) => [...r.querySelectorAll(q)];
const midis = (name, i = 0) => { const a = T.shapes(name); return T.shapeMidi(a[Math.min(i, a.length - 1)]); };
const store = { get: k => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch { /* geymsla lokuð */ } } };

let stopNow = null;
function stop() { if (stopNow) { const f = stopNow; stopNow = null; f(); } S.silence(); }

// Spilar röð atburða: [{t, play, show}] á taktfastan hátt og endurtekur ef loop.
function run(btn, events, total, loop, clear) {
  stop();
  const label = btn.textContent; btn.textContent = 'Stöðva'; btn.setAttribute('aria-pressed', 'true');
  const ctx = S.audio(); let start = ctx.currentTime + 0.12, i = 0, on = true; const timers = new Set();
  const tick = () => {
    if (!on) return;
    while (on) {
      if (i >= events.length) { if (!loop) { if (ctx.currentTime > start + total) stop(); break; } i = 0; start += total; }
      const e = events[i], at = start + e.t;
      if (at > ctx.currentTime + 0.25) break;
      e.play(at);
      const id = setTimeout(() => { timers.delete(id); if (on) e.show(); }, Math.max(0, (at - ctx.currentTime) * 1000)); timers.add(id);
      i++;
    }
    if (on) setTimeout(tick, 60);
  };
  stopNow = () => { on = false; timers.forEach(clearTimeout); btn.textContent = label; btn.removeAttribute('aria-pressed'); clear(); };
  tick();
}
// Lengd áttundaparts: hraði er slög á mínútu (í 6/8 er slagið áttundapartur).
const eighth = (bpm, meter) => 60 / bpm / (meter.endsWith('/8') ? 1 : 2);
const swing = (k, on) => (on && k % 2 ? 0.33 : 0);

document.addEventListener('click', e => {
  const b = e.target.closest('[data-play]');
  if (b) { S.audio(); S.strum(midis(b.dataset.play, +(b.dataset.shape || 0))); return; }
  const n = e.target.closest('[data-m]');
  if (n) S.pluck(+n.dataset.m);
  const v = e.target.closest('a.vf[data-yt]');
  if (v && !document.documentElement.dataset.forskodun) {
    e.preventDefault(); const f = document.createElement('iframe');
    f.className = 'vf'; f.title = v.dataset.title; f.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen'; f.allowFullscreen = true;
    f.referrerPolicy = 'strict-origin-when-cross-origin';
    f.src = `https://www.youtube-nocookie.com/embed/${v.dataset.yt}?autoplay=1&rel=0`; v.replaceWith(f); stop();
  }
  const g = e.target.closest('[data-skipta]');
  if (g) { const w = g.closest('.fb'); const d = w.classList.toggle('deg'); g.textContent = d ? 'Sýna nótur' : 'Sýna þrep'; }
});

// Ásláttur
$$('.stro').forEach(w => {
  const { slag, hradi, takt, skokk } = w.dataset, btn = w.querySelector('.play'), slots = $$('.slot', w);
  btn.addEventListener('click', () => {
    if (btn.getAttribute('aria-pressed')) return stop();
    const e8 = eighth(+hradi, takt), m = midis(w.dataset.grip || 'G');
    run(btn, [...slag].map((c, k) => ({ t: (k + swing(k, skokk)) * e8, play: at => c !== '-' && S.strum(m, at, c === 'U', k ? 0.3 : 0.4, 0.7), show: () => slots.forEach((s, j) => s.classList.toggle('hit', j === k)) })), slag.length * e8, true, () => slots.forEach(s => s.classList.remove('hit')));
  });
});

// Tab
$$('.tabw').forEach(w => {
  const btn = w.querySelector('.play'); if (!btn) return;
  const bars = JSON.parse(w.dataset.tab), { hradi, takt, skokk } = w.dataset, spd = w.querySelector('input');
  btn.addEventListener('click', () => {
    if (btn.getAttribute('aria-pressed')) return stop();
    const e8 = eighth(+hradi * (spd ? spd.value / 100 : 1), takt), ev = []; let t = 0;
    const els = $$('.tabbar', w).map(b => $$('.tev', b)), all = els.flat();
    bars.forEach((b, bi) => D.parseTab(b).forEach((n, k) => {
      const at0 = (t + (n.dur === 1 ? swing(t, skokk) : 0)) * e8, el = els[bi][k];
      ev.push({ t: at0, play: at => n.notes.forEach(p => S.pluck(T.midiAt(p.s, p.f), at, 0.5, Math.max(n.dur * e8 * 1.4, 0.4))), show: () => all.forEach(x => x.classList.toggle('hit', x === el)) }); t += n.dur;
    }));
    run(btn, ev, t * e8, false, () => all.forEach(x => x.classList.remove('hit')));
  });
});

// Hljómagangar og tóntegundaskipti
$$('.prog').forEach(w => {
  const d = JSON.parse(w.dataset.prog), btn = w.querySelector('.play'), cells = $$('.bars button', w), info = w.querySelector('.now'), sel = w.querySelector('select'), spd = w.querySelector('input');
  let shift = 0, cur = 0;
  const minor = /m$/.test(d.lykill), name = c => T.transpose(c, shift, minor && /^m/.test(T.parseChord(c).type));
  const chords = i => d.takt[i].split(' ').map(c => (shift ? name(c) : c));
  const show = i => {
    cur = i; cells.forEach((c, j) => c.setAttribute('aria-pressed', j === i));
    const cs = chords(i);
    info.innerHTML = D.chordCard(cs[0]) + `<div><h4>Taktur ${i + 1}: ${cs.join(' og ')} (${d.rom[i].replace(' ', ' og ')})</h4><p>${d.skyring[i] || ''}</p><p>Nótur í gripinu: <strong>${T.chordNotes(cs[0]).map(n => n.note).join(', ')}</strong></p></div>`;
  };
  cells.forEach((c, i) => c.addEventListener('click', () => { show(i); if (!stopNow) { S.audio(); S.strum(midis(chords(i)[0])); } }));
  const setKey = n => { shift = n; cells.forEach((c, i) => { c.querySelector('strong').textContent = chords(i).join(' '); }); show(cur); };
  sel?.addEventListener('change', () => { stop(); setKey(+sel.value); });
  w.addEventListener('tonflutningur', e => { stop(); setKey(e.detail); });
  spd?.addEventListener('input', () => { w.querySelector('output').textContent = spd.value; });
  btn.addEventListener('click', () => {
    if (btn.getAttribute('aria-pressed')) return stop();
    const e8 = eighth(+spd.value, d.takttegund || '4/4'), n = d.slag.length, ev = [];
    d.takt.forEach((_, i) => { const cs = chords(i).map(c => midis(c)); [...d.slag].forEach((c, k) => ev.push({ t: (i * n + k + swing(k, d.skokk)) * e8, play: at => c !== '-' && S.strum(cs[Math.floor(k / n * cs.length)], at, c === 'U', k ? 0.28 : 0.4, d.skokk ? 0.35 : 0.8), show: () => { if (!k) show(i); } })); });
    run(btn, ev, d.takt.length * n * e8, true, () => {});
  });
  show(0);
});

// Tónflutningur á lagasíðum
$$('.song').forEach(w => {
  const minor = w.dataset.moll === '1', out = w.querySelector('.tonn'); let n = 0;
  const orig = new Map();
  $$('[data-c]', w).forEach(el => orig.set(el, el.dataset.c));
  const move = k => {
    n = ((k % 12) + 12) % 12; const f = c => (n ? T.transpose(c, n, minor && /^m/.test(T.parseChord(c).type)) : c);
    orig.forEach((c, el) => { el.textContent = f(c); });
    const g = w.querySelector('.songgrips'); g.innerHTML = JSON.parse(g.dataset.grip).map(c => D.chordCard(f(c))).join('');
    $$('.prog', w).forEach(p => p.dispatchEvent(new CustomEvent('tonflutningur', { detail: n })));
    out.textContent = f(w.dataset.lykill);
    const note = w.querySelector('.tabnote'); if (note) note.hidden = !n;
  };
  w.querySelector('[data-upp]')?.addEventListener('click', () => move(n + 1));
  w.querySelector('[data-nidur]')?.addEventListener('click', () => move(n - 1));
});

// Gripasafn
$$('#gripasafn').forEach(w => {
  const [r, t] = $$('select', w), out = w.querySelector('.out');
  const f = () => {
    const c = r.value + t.value, i = T.CHORDS[t.value], ns = T.chordNotes(c);
    out.innerHTML = `<h2>${c}</h2><p>${r.value} ${i.name} (${i.en}). Nóturnar eru <strong>${ns.map(n => `${n.note} (${n.deg})`).join(', ')}</strong>.</p><div class="grips">${T.shapes(c).map((_, k) => D.chordCard(c, k)).join('')}</div>`;
    store.set('grip', JSON.stringify([r.value, t.value]));
  };
  try { const s = JSON.parse(store.get('grip')); if (s && T.ROOTS.includes(s[0]) && s[1] in T.CHORDS) { r.value = s[0]; t.value = s[1]; } } catch { /* ekkert vistað */ }
  r.addEventListener('change', f); t.addEventListener('change', f); f();
});

// Skalasíða
$$('#skalasafn').forEach(w => {
  const [r, t] = $$('select', w), out = w.querySelector('.fb .scroll'), txt = w.querySelector('.out'), btn = w.querySelector('.play');
  const info = JSON.parse(w.dataset.skalar);
  const root = () => T.niceRoot(r.value, T.SCALES[t.value].deg.includes('b3'));
  const f = () => {
    stop(); const s = T.SCALES[t.value], k = info[t.value], ns = T.scaleNotes(root(), t.value);
    out.innerHTML = D.neckSvg(D.scaleDots(root(), t.value, 15), { frets: 15, label: `${s.name} í ${root()}` });
    txt.innerHTML = `<h2>${root()} ${s.name.toLowerCase()}</h2><p><strong>${ns.map(n => n.note).join(' – ')}</strong> &nbsp; þrep ${s.deg.join(' ')}</p><p>${k.blaer}. ${k.notkun}</p><p>Hvar heyrist hann? ${k.log}</p><h3>Grip sem passa við</h3><div class="grips">${k.hljomar.map(c => D.chordCard(root() + c)).join('')}</div>`;
    const l = w.querySelector('.kafli'); l.href = l.dataset[k.kafli.replace(/-/g, '')]; store.set('skali', JSON.stringify([r.value, t.value]));
  };
  btn.addEventListener('click', () => {
    if (btn.getAttribute('aria-pressed')) return stop();
    const base = 45 + (T.pc(root()) - 9 + 12) % 12, up = T.scaleNotes(root(), t.value).map(n => base + (n.pc - T.pc(root()) + 12) % 12).concat(base + 12), seq = [...up, ...up.slice(0, -1).reverse()], dots = $$('.dot', w);
    run(btn, seq.map((m, i) => ({ t: i * 0.3, play: at => S.pluck(m, at, 0.6, 0.5), show: () => dots.forEach(d => d.classList.toggle('hit', +d.dataset.m === m)) })), seq.length * 0.3, false, () => dots.forEach(d => d.classList.remove('hit')));
  });
  try { const s = JSON.parse(store.get('skali')); if (s && T.ROOTS.includes(s[0]) && s[1] in T.SCALES) { r.value = s[0]; t.value = s[1]; } } catch { /* ekkert vistað */ }
  r.addEventListener('change', f); t.addEventListener('change', f); f();
});

// Lagalisti: sía
$$('.sia').forEach(w => w.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  $$('button', w).forEach(x => x.setAttribute('aria-pressed', x === b));
  $$('#lagalisti li').forEach(li => { li.hidden = b.dataset.f !== '' && !li.dataset.f.split(' ').includes(b.dataset.f); });
}));

// Gítarinn á forsíðunni: strjúktu yfir strengina.
$$('.guitar').forEach(svg => {
  const strings = $$('.gs', svg), dots = svg.querySelector('.gd'), pads = $$('.pads button'); let chord = 'Em', last = null;
  const geo = JSON.parse(svg.dataset.geo);
  const set = c => {
    chord = c; pads.forEach(p => p.setAttribute('aria-pressed', p.dataset.g === c));
    const sh = T.shapes(c)[0], ns = T.chordNotes(c), m = T.shapeMidi(sh);
    dots.innerHTML = sh.frets.map((f, i) => {
      const y = geo.y[5 - i]; if (f === null) return `<path d="M${geo.nut - 26} ${y - 7}l14 14m0-14l-14 14" stroke="#fff" stroke-width="4"/>`;
      if (!f) return ''; const n = ns.find(k => k.pc === m[i] % 12), x = (geo.f[f - 1] + geo.f[f]) / 2;
      return `<circle cx="${x}" cy="${y}" r="13.5" fill="${n.deg === '1' ? '#ff8a3c' : '#fff'}"/><text x="${x}" y="${y + 6}" text-anchor="middle" font-weight="700" font-size="16" fill="#1a0f08">${n.note}</text>`;
    }).join('');
  };
  const hit = i => { const sh = T.shapes(chord)[0], f = sh.frets[5 - i]; if (f === null) return; S.pluck(T.midiAt(i + 1, f)); const el = strings[i]; el.classList.remove('on'); el.getBoundingClientRect(); el.classList.add('on'); };
  const pos = e => { const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(svg.getScreenCTM().inverse()); return p.y; };
  svg.addEventListener('pointerdown', e => { S.audio(); const y = pos(e); last = y; let b = 0; geo.y.forEach((v, i) => { if (Math.abs(v - y) < Math.abs(geo.y[b] - y)) b = i; }); if (Math.abs(geo.y[b] - y) < 14) hit(b); });
  svg.addEventListener('pointermove', e => { const y = pos(e); if (last !== null && (e.buttons || e.pointerType === 'mouse') && navigator.userActivation?.hasBeenActive !== false) geo.y.forEach((v, i) => { if ((last - v) * (y - v) < 0) hit(i); }); last = y; });
  svg.addEventListener('pointerleave', () => { last = null; });
  pads.forEach(p => p.addEventListener('click', () => { set(p.dataset.g); S.audio(); S.strum(T.shapeMidi(T.shapes(chord)[0])); strings.forEach((s, i) => { if (T.shapes(chord)[0].frets[5 - i] !== null) { s.classList.remove('on'); s.getBoundingClientRect(); s.classList.add('on'); } }); }));
  set('Em');
});
addEventListener('pagehide', stop); document.addEventListener('visibilitychange', () => { if (document.hidden) stop(); });
addEventListener('hashchange', () => { if (document.documentElement.dataset.forskodun) stop(); });
