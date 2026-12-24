// Sannreynir tónfræðina og efnið. Keyrt áður en vefurinn er birtur.
import fs from 'node:fs';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import * as T from './src/theory.js';
import * as D from './src/draw.js';
const J = f => JSON.parse(fs.readFileSync(f, 'utf8')); let n = 0; const ok = (c, m) => { n++; assert.ok(c, m); };

// Þekktar nótur, óháð formúlunum.
const known = { C: 'C E G', Cm: 'C Eb G', A7: 'A C# E G', D7: 'D F# A C', E7: 'E G# B D', B7: 'B D# F# A', 'F#7': 'F# A# C# E', Bm7: 'B D F# A', Gmaj7: 'G B D F#', F7: 'F A C Eb', Em: 'E G B', Bdim: 'B D F' };
for (const [c, v] of Object.entries(known)) { ok(T.chordNotes(c).map(x => x.note).join(' ') === v, c); }
const sc = { 'A blus': 'A C D Eb E G', 'A moll-penta': 'A C D E G', 'G dur-penta': 'G A B D E', 'A hljomhaefur-moll': 'A B C D E F G#', 'G dur': 'G A B C D E F#', 'A mixolydisk': 'A B C# D E F# G', 'A dorisk': 'A B C D E F# G' };
for (const [k, v] of Object.entries(sc)) { const [r, id] = k.split(' '); ok(T.scaleNotes(r, id).map(x => x.note).join(' ') === v, k); }
for (const id in T.SCALES) for (const r of T.ROOTS) { const s = T.scaleNotes(r, id); ok(s.every(x => T.pc(x.note) === x.pc), r + id); ok(new Set(s.map(x => x.pc)).size === s.length, r + id); }

// Hvert form: aðeins nótur úr gripinu og ekkert vantar nema fimmundin; spilanlegt með fjórum fingrum.
for (const t in T.CHORDS) for (const r of T.ROOTS) {
  const notes = T.chordNotes(r + t), sh = T.shapes(r + t); ok(sh.length > 0, 'vantar form: ' + r + t);
  for (const s of sh) {
    const p = T.shapeMidi(s).filter(m => m !== null).map(m => m % 12), id = `${r + t} ${s.frets}`;
    ok(p.every(x => notes.some(k => k.pc === x)), 'röng nóta í ' + id);
    ok(notes.every(k => p.includes(k.pc) || (k.deg === '5' && notes.length > 3)), 'nótu vantar í ' + id);
    const fr = s.frets.filter(f => f); ok(Math.max(...fr) - Math.min(...fr) <= 4, 'of langt bil ' + id); ok(Math.min(...s.frets.map(f => f ?? 0)) >= 0, id);
    s.frets.forEach((f, i) => ok(!f === !s.fingers[i], 'fingur passar ekki ' + id));
    for (let g = 1; g < 5; g++) ok(new Set(s.frets.filter((_, i) => s.fingers[i] === g)).size <= 1, 'sami fingur í tveimur böndum ' + id);
  }
}
const barLen = m => { const [a, b] = m.split('/').map(Number); return a * 8 / b; };
const tab = J('content/tabs.json'), pcs = (r, id) => T.scaleNotes(r, id).map(x => x.pc);
const midi = t => D.parseTab(t).flatMap(e => e.notes.map(p => T.midiAt(p.s, p.f)));
for (const [k, t] of Object.entries(tab)) for (const b of t.taktar || t.skokkgrip.map(D.shuffleBar)) ok(D.parseTab(b.t).reduce((a, e) => a + e.dur, 0) === barLen(t.takttegund), 'taktlengd í ' + k);
for (const [k, r, id] of [['dur-c', 'C', 'dur'], ['dur-einn-strengur', 'C', 'dur'], ['penta-a', 'A', 'moll-penta'], ['moll-a', 'A', 'moll'], ['setning-a', 'A', 'moll-penta']]) for (const b of tab[k].taktar) ok(midi(b.t).every(m => pcs(r, id).includes(m % 12)), k);

const lessons = fs.readdirSync('content/kennsla'), ids = lessons.map(f => f.slice(3, -3));
for (const f of lessons.map(x => 'kennsla/' + x).concat('blus.md')) { const t = fs.readFileSync('content/' + f, 'utf8'); for (const q of ['Hvað er þetta?', 'Af hverju virkar þetta?', 'Í hvað nota ég þetta?', 'Hvernig æfi ég þetta?', 'Hvað læri ég næst?']) ok(t.includes('## ' + q), `${f}: vantar „${q}“`); }
for (const f of fs.readdirSync('content/log')) {
  const s = J('content/log/' + f); ok(s.id + '.json' === f, f);
  for (const k of ['titill', 'hofundar', 'lykill', 'hradi', 'capo', 'stig', 'slag', 'afhverju', 'rettur']) ok(s[k], `${f}: vantar ${k}`);
  ok(s.kennsla.every(k => ids.includes(k)), f); ok(s.slag.length === barLen(s.takttegund), 'ásláttur ' + f);
  const used = new Set([...(s.texti || []).flatMap(v => v.l.flatMap(l => [...l.matchAll(/\[([^\]]+)\]/g)].map(m => m[1]))), ...(s.lidir || []).flatMap(l => l.r.flat()), ...(s.taktar ? s.taktar.takt.flatMap(c => c.split(' ')) : [])]);
  for (const c of used) ok(s.grip.includes(c), `${f}: mynd vantar af ${c}`); for (const c of s.grip) ok(used.has(c), `${f}: ${c} er ekki notað`);
  if (s.taktar) { ok(s.taktar.takt.length === s.taktar.rom.length && s.taktar.rom.length === s.taktar.skyring.length, f);
    const D_ = { I: 0, i: 0, IV: 5, iv: 5, V: 7, vi: 9, bVI: 8, ii: 2 }; s.taktar.takt.forEach((c, i) => c.split(' ').forEach((x, j) => ok((T.pc(T.parseChord(x).root) - T.pc(s.lykill.replace('m', '')) + 12) % 12 === D_[s.taktar.rom[i].split(' ')[j]], `${f} taktur ${i + 1}`))); }
  if (s.tab?.taktar) { const last = s.tab.taktar.length - 1; s.tab.taktar.forEach((b, i) => { const l = D.parseTab(b.t).reduce((a, e) => a + e.dur, 0); ok(l === barLen(s.takttegund) || b.upp || i === last, `${f} tab ${i + 1}`); ok(midi(b.t).every(m => pcs('G', 'dur').includes(m % 12)), f); }); }
}
const vids = J('content/myndbond.json');
for (const [k, l] of Object.entries(vids)) for (const v of [l].flat()) { ok(/^[\w-]{11}$/.test(v.id), 'slóð í ' + k); for (const f of ['titill', 'ras', 'synir', 'laera', 'stig', 'mal']) ok(v[f], `myndband ${k}: vantar ${f}`); }
for (const f of fs.readdirSync('content/log')) for (const k of J('content/log/' + f).myndbond) ok(vids[k], `${f}: myndband ${k} vantar`);
for (const f of [...lessons.map(x => 'kennsla/' + x), 'blus.md']) for (const m of fs.readFileSync('content/' + f, 'utf8').matchAll(/^@myndband (\S+)/gm)) ok(vids[m[1]], `${f}: myndband ${m[1]} vantar`);
// Allir innri tenglar þurfa að vísa á síðu sem er til.
execFileSync('node', ['build.js']);
const walk = d => fs.readdirSync(d, { withFileTypes: true }).flatMap(e => (e.isDirectory() ? walk(d + '/' + e.name) : [d + '/' + e.name]));
for (const f of walk('dist').filter(x => x.endsWith('.html'))) { const h = fs.readFileSync(f, 'utf8'); ok(!/undefined|NaN|\[object/.test(h), 'villa í ' + f); for (const m of h.matchAll(/(?:href|src)="(\/[^"#]*)"/g)) ok(fs.existsSync('dist' + m[1] + (m[1].endsWith('/') ? 'index.html' : '')), `${f}: brotinn tengill ${m[1]}`); }
console.log(`Allt stenst: ${n} athuganir.`);
