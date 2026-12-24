// Gítarhljóð búið til í vafranum (Karplus-Strong). Engar hljóðskrár.
let ctx, out; const cache = new Map();
export function audio() {
  if (!ctx) {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    out = ctx.createDynamicsCompressor(); const g = ctx.createGain(); g.gain.value = 0.55; out.connect(g); g.connect(ctx.destination);
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}
function buffer(midi) {
  if (cache.has(midi)) return cache.get(midi);
  const sr = ctx.sampleRate, N = Math.round(sr / (440 * 2 ** ((midi - 69) / 12))), len = Math.floor(sr * 2.4);
  const b = ctx.createBuffer(1, len, sr), d = b.getChannelData(0), r = new Float32Array(N);
  let p = 0; for (let i = 0; i < N; i++) { p = p * 0.45 + (Math.random() * 2 - 1) * 0.55; r[i] = p; }
  for (let i = 0; i < len; i++) { const j = i % N, v = r[j]; d[i] = v * Math.min(1, (len - i) / 4000); r[j] = (v + r[(j + 1) % N]) * 0.4985; }
  cache.set(midi, b); return b;
}
const live = new Set();
export function pluck(midi, when = 0, vol = 0.6, dur = 2.2) {
  audio();
  const s = ctx.createBufferSource(), g = ctx.createGain(), t = Math.max(ctx.currentTime, when);
  s.buffer = buffer(midi); g.gain.setValueAtTime(vol, t); g.gain.setTargetAtTime(0, t + dur, 0.06);
  s.connect(g); g.connect(out); s.start(t); s.stop(t + dur + 0.4); live.add(s); s.onended = () => live.delete(s);
}
export function strum(midis, when, up = false, vol = 0.34, dur = 1.6) {
  audio(); const t = when || ctx.currentTime + 0.01, ns = midis.filter(m => m !== null);
  (up ? [...ns].reverse().slice(0, 4) : ns).forEach((m, i) => pluck(m, t + i * 0.014, up ? vol * 0.7 : vol, dur));
}
export function silence() { live.forEach(s => { try { s.stop(); } catch { /* þegar hætt */ } }); live.clear(); }
