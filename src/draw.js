// Allar teikningar vefsins: gripamyndir, gítarháls, tabs og ásláttur. Skilar SVG sem texta.
import { shapes, shapeMidi, sharpName, chordNotes, degClass, midiAt, scaleNotes, parseChord, pc } from './theory.js';

const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
const noteFor = (midi, notes) => (notes.find(n => n.pc === midi % 12) || { note: sharpName(midi) });

export function chordSvg(name, shape) {
  const notes = chordNotes(name);
  const midi = shapeMidi(shape);
  const used = shape.frets.filter(f => f);
  const max = Math.max(...used), min = Math.min(...used);
  const start = max <= 4 ? 1 : min;
  const rows = Math.max(4, max - start + 1);
  const x0 = 34, dx = 24, y0 = 40, dy = 31, x = i => x0 + i * dx, y = f => y0 + (f - start + 0.5) * dy;
  const H = y0 + rows * dy + 34;
  let s = `<rect x="${x0 - 9}" y="${y0}" width="${5 * dx + 18}" height="${rows * dy}" fill="var(--wood)"/>`;
  for (let r = 1; r <= rows; r++) s += `<path d="M${x0 - 9} ${y0 + r * dy}h${5 * dx + 18}" stroke="var(--fret)" stroke-width="2"/>`;
  for (const f of [3, 5, 7, 9]) if (f >= start && f < start + rows) s += `<circle cx="${x0 + 2.5 * dx}" cy="${y(f)}" r="4.5" fill="var(--inlay)" opacity=".45"/>`;
  s += start === 1 ? `<rect x="${x0 - 10}" y="${y0 - 6}" width="${5 * dx + 20}" height="7" rx="1.5" fill="var(--bone)" stroke="var(--wood)" stroke-width=".7"/>`
    : `<path d="M${x0 - 9} ${y0}h${5 * dx + 18}" stroke="var(--fret)" stroke-width="2"/><text x="${x0 - 14}" y="${y(start) + 5}" text-anchor="end" class="lbl">${start}</text>`;
  for (let i = 0; i < 6; i++) s += `<path d="M${x(i)} ${y0}v${rows * dy}" stroke="var(--string)" stroke-width="${2.6 - i * 0.3}"/>`;
  // Þvergrip: sami fingur á fleiri en einum streng í sama bandi.
  const barred = new Set();
  for (let f = 1; f <= 4; f++) {
    const at = shape.fingers.map((g, i) => (g === f ? i : -1)).filter(i => i >= 0);
    if (at.length > 1 && at.every(i => shape.frets[i] === shape.frets[at[0]])) {
      const a = at[0], b = at[at.length - 1];
      s += `<rect x="${x(a) - 10.5}" y="${y(shape.frets[a]) - 10.5}" width="${(b - a) * dx + 21}" height="21" rx="10.5" fill="var(--pearl)"/>`;
      at.forEach(i => barred.add(i));
    }
  }
  shape.frets.forEach((f, i) => {
    if (f === null) { s += `<path d="M${x(i) - 5} ${y0 - 21}l10 10m0-10l-10 10" stroke="var(--ink)" stroke-width="2.4" stroke-linecap="round"/>`; return; }
    const n = noteFor(midi[i], notes), root = n.deg === '1';
    if (f === 0) s += `<circle cx="${x(i)}" cy="${y0 - 16}" r="5.5" fill="${root ? 'var(--red)' : 'none'}" stroke="${root ? 'var(--red)' : 'var(--ink)'}" stroke-width="2.2"/>`;
    else {
      if (root || !barred.has(i)) s += `<circle cx="${x(i)}" cy="${y(f)}" r="10.5" fill="${root ? 'var(--red)' : 'var(--pearl)'}"/>`;
      if (shape.fingers[i]) s += `<text x="${x(i)}" y="${y(f) + 5}" text-anchor="middle" class="fing" fill="${root ? '#fff' : '#1d0b0e'}">${shape.fingers[i]}</text>`;
    }
    s += `<text x="${x(i)}" y="${H - 14}" text-anchor="middle" class="lbl${root ? ' root' : ''}">${n.note}</text>`;
  });
  const alt = shape.frets.map((f, i) => `strengur ${6 - i} ${f === null ? 'ekki spilaður' : f === 0 ? 'opinn' : 'band ' + f}`).join(', ');
  return `<svg class="grip" viewBox="0 0 188 ${H}" role="img" aria-label="Gripið ${esc(name)}: ${alt}">${s}</svg>`;
}

export function chordCard(name, i = 0) {
  const all = shapes(name), sh = all[Math.min(i, all.length - 1)];
  const { root } = parseChord(name);
  const bass = shapeMidi(sh).find(m => m !== null) % 12;
  const b = chordNotes(name).find(n => n.pc === bass);
  const extra = bass === pc(root) ? '' : `, ${b.note} í bassa`;
  return `<button type="button" class="gripcard" data-play="${esc(name)}" data-shape="${i}"><strong>${esc(name)}</strong>${chordSvg(name, sh)}<span>${sh.kind}${extra}</span></button>`;
}

const X = n => 46 + (n === 0 ? -22 : (n - 0.5) * 62);
// dots: [{s, f, note, deg, dim}]
export function neckSvg(dots, { frets = 12, label = 'Gítarháls', from = 0 } = {}) {
  const y = s => 24 + (s - 1) * 32, W = 46 + frets * 62 + 12;
  let g = `<rect x="46" y="8" width="${W - 46}" height="192" fill="var(--wood)"/>`;
  for (let f = 1; f <= frets; f++) {
    g += `<path d="M${46 + f * 62} 8v192" stroke="var(--fret)" stroke-width="3"/>`;
    if ([3, 5, 7, 9, 15].includes(f)) g += `<circle cx="${X(f)}" cy="104" r="7" fill="var(--inlay)" opacity=".5"/>`;
    if (f === 12) g += `<circle cx="${X(f)}" cy="72" r="7" fill="var(--inlay)" opacity=".5"/><circle cx="${X(f)}" cy="136" r="7" fill="var(--inlay)" opacity=".5"/>`;
    g += `<text x="${X(f)}" y="222" text-anchor="middle" class="lbl">${f}</text>`;
  }
  g += '<rect x="40" y="6" width="7" height="196" rx="2" fill="var(--bone)" stroke="var(--wood)" stroke-width=".7"/>';
  for (let s = 1; s <= 6; s++) g += `<path d="M46 ${y(s)}H${W}" stroke="var(--string)" stroke-width="${1 + s * 0.32}"/>`;
  for (const d of dots) {
    if (d.f > frets) continue;
    const c = degClass(d.deg), cx = X(d.f), cy = y(d.s);
    const body = c === 'r' ? `<rect x="${cx - 14}" y="${cy - 14}" width="28" height="28" rx="6" class="d r"/>` : `<circle cx="${cx}" cy="${cy}" r="14" class="d ${c}"/>`;
    g += `<g class="dot k-${c}${d.dim ? ' dim' : ''}" data-m="${midiAt(d.s, d.f)}" data-s="${d.s}" data-f="${d.f}">${body}<text x="${cx}" y="${cy + 5}" text-anchor="middle" class="tn">${d.note}</text><text x="${cx}" y="${cy + 5}" text-anchor="middle" class="td">${d.deg}</text></g>`;
  }
  return `<svg class="neck" viewBox="0 0 ${W} 230" role="img" aria-label="${esc(label)}" style="--w:${W}px">${g}</svg>`;
}

export function scaleDots(root, id, frets = 12, range) {
  const ns = scaleNotes(root, id), out = [];
  for (let s = 1; s <= 6; s++) for (let f = 0; f <= frets; f++) {
    const n = ns.find(k => k.pc === midiAt(s, f) % 12);
    if (n) out.push({ s, f, note: n.note, deg: n.deg, dim: range && (f < range[0] || f > range[1]) });
  }
  return out;
}

export function strumSvg(pattern, meter = '4/4') {
  const [b, u] = meter.split('/').map(Number);
  const n = pattern.length, dx = 44, W = n * dx + 12;
  const six = u === 8;
  let g = '';
  [...pattern].forEach((c, i) => {
    const x = 28 + i * dx, on = six ? i % 3 === 0 : i % 2 === 0;
    const count = six ? i + 1 : on ? i / 2 + 1 : 'og';
    g += `<g data-i="${i}" class="slot${on ? ' on' : ''}">`;
    if (c === 'D') g += `<path d="M${x} 12v44m-11-13l11 14l11-14" class="arr"/>`;
    else if (c === 'U') g += `<path d="M${x} 58v-34m-8 10l8-11l8 11" class="arr up"/>`;
    else g += `<circle cx="${x}" cy="36" r="3" class="hvild"/>`;
    g += `<text x="${x}" y="86" text-anchor="middle" class="cnt">${count}</text></g>`;
  });
  const words = [...pattern].map(c => ({ D: 'niður', U: 'upp', '-': 'hvíld' }[c])).join(', ');
  return `<svg class="strum" viewBox="0 0 ${W} 94" role="img" aria-label="Ásláttur í ${b}/${u}: ${words}" style="--w:${W}px">${g}</svg>`;
}

// Tab: "strengur.band:lengd" þar sem lengd er í áttundapörtum. "+" tengir nótur sem hljóma saman, "r" er þögn.
export function parseTab(str) {
  return str.trim().split(/\s+/).map(tok => {
    const [n, d] = tok.split(':');
    return { notes: n === 'r' ? [] : n.split('+').map(p => { const [s, f] = p.split('.').map(Number); return { s, f }; }), dur: +d };
  });
}
export function tabBar(bar, index, meter) {
  const ev = parseTab(bar.t), len = ev.reduce((a, e) => a + e.dur, 0);
  const u = meter.endsWith('/8') ? 3 : 2;
  const dx = 27, W = Math.max(len * dx + 26, 80), y = s => 34 + (s - 1) * 17;
  let g = `<text x="8" y="15" class="tc">${esc(bar.c || '')}</text>`;
  for (let s = 1; s <= 6; s++) g += `<path d="M0 ${y(s)}H${W}" class="tl"/>`;
  g += `<path d="M${W - 1} ${y(1)}V${y(6)}" class="tb"/>`;
  let t = 0;
  ev.forEach((e, k) => {
    const x = 18 + t * dx;
    g += `<g class="tev" data-k="${k}">`;
    for (const n of e.notes) g += `<rect x="${x - 9}" y="${y(n.s) - 9}" width="18" height="18" rx="5" class="tbg"/><text x="${x}" y="${y(n.s) + 6}" text-anchor="middle" class="tf">${n.f}</text>`;
    g += '</g>';
    t += e.dur;
  });
  if (!bar.upp) for (let b = 0; b < len / u; b++) g += `<text x="${18 + b * u * dx}" y="138" text-anchor="middle" class="tk">${meter.endsWith('/8') ? b * 3 + 1 : b + 1}</text>`;
  return `<div class="tabbar" data-bar="${index}"><svg viewBox="0 0 ${W} 144" style="--w:${W}px" role="img" aria-label="Taktur ${index + 1}, ${esc(bar.c || '')}: ${ev.map(e => e.notes.map(n => `strengur ${n.s} band ${n.f}`).join(' og ') || 'þögn').join(', ')}">${g}</svg>${bar.l ? `<span>${esc(bar.l)}</span>` : ''}</div>`;
}

// Undirleikur búinn til út frá gripinu sjálfu, svo nóturnar eru alltaf úr gripinu.
export function pickBar(chord, pattern, times = 1) {
  const sh = shapes(chord)[0], bassI = sh.frets.findIndex(f => f !== null);
  const one = pattern.split(' ').map(tok => {
    const [n, d] = tok.split(':');
    return (n === 'r' ? 'r' : n.split('+').map(p => { const s = p === 'b' ? 6 - bassI : +p; return `${s}.${sh.frets[6 - s]}`; }).join('+')) + ':' + d;
  }).join(' ');
  return { c: chord, t: Array(times).fill(one).join(' ') };
}
const SHUF = { A7: [5, 4], D7: [4, 3], E7: [6, 5] };
export function shuffleBar(chord) {
  const [a, b] = SHUF[chord];
  return { c: chord, t: [2, 2, 4, 4, 2, 2, 4, 4].map(f => `${a}.0+${b}.${f}:1`).join(' ') };
}
