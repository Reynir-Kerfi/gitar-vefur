// Byggir vefinn úr gagnaskránum í content/. Engir utanaðkomandi pakkar.
// node build.js              -> dist/ tilbúið fyrir GitHub Pages
// node build.js --forskodun  -> forskodun/ allt á einni síðu, til skoðunar fyrir birtingu
import fs from 'node:fs';
import path from 'node:path';
import * as T from './src/theory.js';
import * as D from './src/draw.js';

const PREVIEW = process.argv.includes('--forskodun');
const OUT = PREVIEW ? 'forskodun' : 'dist';
const SITE = 'https://gitar.kerfi.pro';
const read = f => fs.readFileSync(f, 'utf8'), json = f => JSON.parse(read(f));
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const attr = o => esc(JSON.stringify(o));

const tabs = json('content/tabs.json'), skalar = json('content/skalar.json'), videos = json('content/myndbond.json');
const songs = fs.readdirSync('content/log').filter(f => f.endsWith('.json')).map(f => json('content/log/' + f));
const ORDER = ['krummavisur', 'heims-um-bol', 'a-sprengisandi', 'sofdu-unga-astin-min', 'stal-og-hnifur', 'romeo-og-julia', 'frankie-and-johnny', 'sweet-home-chicago', 'key-to-the-highway', 'the-thrill-is-gone', 'amazing-grace'];
songs.sort((a, b) => (ORDER.indexOf(a.id) + 1 || 99) - (ORDER.indexOf(b.id) + 1 || 99));
const parseMd = f => { const [h, ...b] = read(f).split('\n\n'); return { meta: Object.fromEntries(h.split('\n').map(l => { const i = l.indexOf(':'); return [l.slice(0, i), l.slice(i + 1).trim()]; })), body: b.join('\n\n') }; };
const lessons = fs.readdirSync('content/kennsla').sort().map((f, i) => ({ id: f.slice(3, -3), n: i + 1, ...parseMd('content/kennsla/' + f) }));
const STIG = { 1: 'Byrjendur', 2: 'Miðstig', 3: 'Lengra komnir' };
const FLOKKUR = { islenskt: 'Íslenskt', blus: 'Blús', erlent: 'Erlent' };

/* ---------- Einingar ---------- */
const inline = s => esc(s).replace(/&quot;/g, '"')
  .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>').replace(/\*(.+?)\*/g, '<em>$1</em>')
  .replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2">$1</a>');
const grips = l => `<div class="grips">${l.map(g => { const [n, i] = g.split(':'); return D.chordCard(n, +(i || 0)); }).join('')}</div>`;
const KEY = '<div class="key"><button type="button" class="mini" data-skipta>Sýna þrep</button><span><i class="r"></i>Grunntónn</span><span><i class="t"></i>Þríund</span><span><i class="f"></i>Fimmund</span><span><i class="s"></i>Sjöund</span><span><i class="o"></i>Aðrar</span></div>';
const neck = (id, root, a, b) => {
  const fr = Math.max(+b + 1, 5) > 9 ? 12 : Math.max(+b + 1, 5);
  const dots = D.scaleDots(root, id, fr, [+a, +b]);
  return `<figure class="fb" style="margin-inline:0"><div class="scroll">${D.neckSvg(dots, { frets: fr, label: `${T.SCALES[id].name} í ${root}, bönd ${a} til ${b}` }).replace('class="neck"', `class="neck${fr < 8 ? ' short' : ''}"`)}</div><p style="margin:8px 0 0"><strong>${root} ${T.SCALES[id].name.toLowerCase()}</strong> (${T.SCALES[id].en}): ${T.scaleNotes(root, id).map(n => n.note).join(', ')}</p>${KEY}</figure>`;
};
const strum = (slag, bpm, takt = '4/4', skokk, grip) => `<div class="stro" data-slag="${slag}" data-hradi="${bpm}" data-takt="${takt}"${skokk ? ' data-skokk="1"' : ''}${grip ? ` data-grip="${esc(grip)}"` : ''}>${D.strumSvg(slag, takt)}<div><button type="button" class="mini play">Hlusta</button><div style="font-size:15px;margin-top:6px">${takt}${skokk ? ', skokktaktur (shuffle)' : ''}, ${bpm} ${takt.endsWith('/8') ? 'áttundapartar' : 'slög'} á mínútu</div></div></div>`;
function tabBars(t) {
  if (t.taktar) return t.taktar;
  if (t.skokkgrip) return t.skokkgrip.map(D.shuffleBar);
  return t.plokkgrip.map(c => D.pickBar(c, t.plokk));
}
const tabView = (t, takt, skokk) => { const bars = tabBars(t); return `<div class="box tabw" data-tab="${attr(bars.map(b => b.t))}" data-hradi="${t.hradi}" data-takt="${takt}"${skokk ? ' data-skokk="1"' : ''}><div class="ctl"><button type="button" class="mini play">Hlusta</button><label>Hraði <input type="range" min="40" max="110" value="80" aria-label="Hraði í prósentum"></label>${t.texti ? `<strong>${esc(t.texti)}</strong>` : ''}</div><div class="tab">${bars.map((b, i) => D.tabBar(b, i, takt)).join('')}</div></div>`; };
const fn = r => { const x = r.split(' ')[0]; return /^(I|i)$/.test(x) ? 'f1' : /^(IV|iv)$/.test(x) ? 'f4' : /^(V|v)$/.test(x) ? 'f5' : 'fx'; };
function prog(o, keySel = true) {
  const minor = /m$/.test(o.lykill), home = T.pc(o.lykill.replace(/m$/, ''));
  const opts = T.ROOTS.map(r => { const n = (T.pc(r) - home + 12) % 12; return `<option value="${n}"${n ? '' : ' selected'}>${T.niceRoot(r, minor)}${minor ? 'm' : ''}</option>`; }).join('');
  return `<div class="box prog${o.takt.length > 4 ? ' big' : ''}" data-prog="${attr({ ...o, skyring: (o.skyring || []).map(inline) })}">${o.titill ? `<h3>${esc(o.titill)}</h3>` : ''}<div class="ctl"><button type="button" class="mini play">Spila</button>${keySel ? `<label>Tóntegund <select aria-label="Tóntegund">${opts}</select></label>` : ''}<label>Hraði <input type="range" min="50" max="170" value="${o.hradi}" aria-label="Slög á mínútu"><output>${o.hradi}</output></label></div><ol class="bars">${o.takt.map((c, i) => `<li class="${fn(o.rom[i])}"><button type="button" aria-label="Taktur ${i + 1}, ${esc(c)}"><small><span>${i + 1}</span><span>${o.rom[i]}</span></small><strong>${esc(c)}</strong></button></li>`).join('')}</ol><div class="now" aria-live="off"></div></div>`;
}
const PLAY = '<svg viewBox="0 0 76 76" aria-hidden="true"><circle cx="38" cy="38" r="38" fill="#c8102e"/><path d="M30 22l26 16-26 16z" fill="#fff"/></svg>';
const video = key => {
  const v = videos[key]; if (!v || !v.stadfest) return '';
  return `<section class="vid"><a class="vf" href="https://www.youtube.com/watch?v=${v.id}" data-yt="${v.id}" data-title="${esc(v.titill)}"><div>${PLAY}<span>Spila myndband</span></div></a><div><h3>${esc(v.titill)}</h3><p>${esc(v.ras)} á YouTube</p><p><strong>Hvað sýnir það?</strong> ${esc(v.synir)}</p><p><strong>Hvað á ég að læra?</strong> ${esc(v.laera)}</p><p><strong>Stig:</strong> ${esc(v.stig)}. <strong>Tungumál:</strong> ${esc(v.mal)}.</p></div></section>`;
};
const songList = list => list.map(s => `<li data-f="${s.flokkur.join(' ')} s${s.stig}"><a href="/log/${s.id}/"><div class="st">${esc(s.titill)}<small>${esc(s.undirtitill ? s.undirtitill + '. ' : '')}${esc(s.stutt)}</small></div><div class="chips">${s.grip.map(g => `<span>${esc(g)}</span>`).join('')}</div><div class="meta">${FLOKKUR[s.flokkur[0]]}<br>${STIG[s.stig]}</div></a></li>`).join('');
const keyTable = k => {
  const minor = k.endsWith('m'), list = T.keyChords(k.replace(/m$/, ''), minor);
  return `<div class="tr" role="group" aria-label="Grip í ${k}"><div>${list.map(c => `<button type="button" class="${fn(c.roman)}" data-play="${c.chord}">${c.chord}<small>${c.roman}</small></button>`).join('')}</div></div>`;
};
const buildChord = c => {
  const ns = T.chordNotes(c), r = T.pc(T.parseChord(c).root);
  return `<div class="build">${D.chordCard(c)}<div><p><strong>${c}</strong> = ${ns.map(n => `${n.note} (${n.deg})`).join(' + ')}</p><div class="steps" role="img" aria-label="Hálftónar frá grunntóni: ${ns.map(n => n.note).join(', ')}">${Array.from({ length: 12 }, (_, i) => { const n = ns.find(k => (k.pc - r + 12) % 12 === i); return `<span class="${n ? T.degClass(n.deg) : ''}">${n ? n.note : i}</span>`; }).join('')}</div></div></div>`;
};
const WHOLE = ['C', 'D', 'E', 'F', 'G', 'A', 'B'];
const allNotes = () => {
  const dots = []; for (let s = 1; s <= 6; s++) for (let f = 0; f <= 12; f++) { const m = T.midiAt(s, f), n = T.sharpName(m), w = WHOLE.includes(n); dots.push({ s, f, note: n, deg: w ? '5' : '2' }); }
  return `<figure class="fb" style="margin-inline:0"><div class="scroll">${D.neckSvg(dots, { label: 'Allar nótur á gítarhálsinum, bönd 0 til 12' })}</div><p style="margin-top:8px">Ljósu punktarnir eru heilu nóturnar. Þeir dekkri heita tveimur nöfnum: C# = Db, D# = Eb, F# = Gb, G# = Ab og A# = Bb. Smelltu til að hlusta.</p></figure>`;
};
const strings = () => `<div class="strs">${[['e', 1, 64], ['B', 2, 59], ['G', 3, 55], ['D', 4, 50], ['A', 5, 45], ['E', 6, 40]].map(([n, s, m]) => `<button type="button" data-m="${m}"><b>${n}</b><i style="height:${1 + s}px"></i><span>strengur ${s}</span></button>`).join('')}</div>`;

function words(line) {
  const segs = [...line.matchAll(/(?:\[([^\]]+)\])?([^[]*)/g)].filter(m => m[0]).map(m => ({ c: m[1], t: m[2] }));
  const out = [[]], bare = !segs.some(g => g.c);
  for (const { c, t } of segs) {
    const parts = t.split(/(?<= )/); if (!parts.length) parts.push('');
    parts.forEach((p, i) => { out[out.length - 1].push({ c: i ? null : c, free: t.length > (c || '').length + 2, t: p }); if (p.endsWith(' ')) out.push([]); });
  }
  return `<p class="ln">${out.filter(w => w.length).map(w => `<span class="wd">${w.map(p => `<span class="sy">${bare ? '' : p.c ? `<b${p.free ? ' class="fl"' : ''} data-c="${p.c}">${p.c}</b>` : '<b></b>'}<span>${esc(p.t) || ' '}</span></span>`).join('')}</span>`).join('')}</p>`;
}
const verse = v => `<section><h3>${esc(v.k)}</h3>${v.l.map(words).join('')}</section>`;

function widget(line) {
  const [w, ...a] = line.slice(1).split(' '), rest = a.join(' ');
  switch (w) {
    case 'grip': return grips(a);
    case 'hals': return neck(...a);
    case 'tab': return tabView(tabs[a[0]], tabs[a[0]].takttegund, tabs[a[0]].skokk);
    case 'aslattur': return strum(...a);
    case 'taktar': return prog(JSON.parse(rest));
    case 'myndband': return video(a[0]);
    case 'tontegund': return keyTable(a[0]);
    case 'byggja': return a.map(buildChord).join('');
    case 'allar-notur': return allNotes();
    case 'strengir': return strings();
    case 'blus-log': return `<ul class="songs">${songList(songs.filter(s => s.flokkur.includes('blus')))}</ul>`;
    case 'visa': return `<div class="box lyr" style="columns:1">${verse({ k: 'Vísa í A, þrjár línur yfir tólf takta', l: ['Ég [A7]vaknaði í morgun og veðrið það var grátt.', 'Já, ég [D7]vaknaði í morgun og veðrið það var [A7]grátt.', 'Þá [E7]tók ég fram minn gítar og [D7]spilaði fram á [A7]nátt.'] })}</div>`;
    default: throw new Error('Óþekkt eining: ' + line);
  }
}
function md(src) {
  return src.split(/\n{2,}/).map(b => {
    b = b.trim(); if (!b) return '';
    if (b[0] === '@') return b.split('\n').map(widget).join('');
    if (b.startsWith('### ')) return `<h3>${inline(b.slice(4))}</h3>`;
    if (b.startsWith('## ')) { const [h, ...r] = b.split('\n'); return `<h2>${inline(h.slice(3))}</h2>${r.length ? md(r.join('\n')) : ''}`; }
    if (b.startsWith('> ')) return `<blockquote><p>${inline(b.replace(/^> ?/gm, ' ').trim())}</p></blockquote>`;
    if (b[0] === '|') { const [h, , ...r] = b.split('\n').map(l => l.slice(1, -1).split('|').map(c => inline(c.trim()))); return `<div class="scroll"><table><thead><tr>${h.map(c => `<th>${c}</th>`).join('')}</tr></thead><tbody>${r.map(x => `<tr>${x.map(c => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`; }
    if (/^- /.test(b)) return `<ul>${b.split('\n').map(l => `<li>${inline(l.slice(2))}</li>`).join('')}</ul>`;
    if (/^\d+\. /.test(b)) return `<ol${b.startsWith('1.') ? '' : ` start="${parseInt(b, 10)}"`}>${b.split('\n').map(l => `<li>${inline(l.replace(/^\d+\. /, ''))}</li>`).join('')}</ol>`;
    return `<p>${inline(b.replace(/\n/g, ' '))}</p>`;
  }).join('\n');
}

/* ---------- Gítarinn á forsíðunni ---------- */
function guitar() {
  const nut = 70, L = 1300, f = Array.from({ length: 22 }, (_, n) => +(nut + L * (1 - 2 ** (-n / 12))).toFixed(1)), y = [0, 1, 2, 3, 4, 5].map(i => 263 + i * 24);
  const body = 'M905 252C890 214 838 214 800 176C770 146 790 100 846 98C930 95 985 130 1062 124C1160 116 1228 44 1372 56C1545 70 1640 196 1636 330C1632 492 1520 598 1360 590C1236 584 1172 524 1084 524C1010 524 962 566 890 560C824 554 790 512 822 478C850 450 898 452 905 396Z';
  const mark = n => (f[n - 1] + f[n]) / 2;
  const pu = (x, r) => `<g transform="rotate(${r} ${x} 323)"><rect x="${x - 17}" y="246" width="34" height="154" rx="16" fill="#1d0b0e"/>${y.map(v => `<circle cx="${x}" cy="${v}" r="4.5" fill="#d9d2c8"/>`).join('')}</g>`;
  return `<svg class="guitar" viewBox="0 0 1700 640" preserveAspectRatio="xMinYMid slice" role="img" aria-label="Rafgítar. Strjúktu yfir strengina til að spila gripið sem er valið." data-geo="${attr({ nut, f, y })}">
<defs><linearGradient id="bl" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#c9ecf0"/><stop offset=".55" stop-color="#9fd6df"/><stop offset="1" stop-color="#5fa9b8"/></linearGradient><linearGradient id="wd" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4a221c"/><stop offset="1" stop-color="#2a100e"/></linearGradient><linearGradient id="st" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#9c948c"/></linearGradient></defs>
<path d="${body}" transform="translate(-10 672) scale(1 -1)" fill="#0004"/><rect x="0" y="262" width="960" height="160" fill="#0003"/>
<g transform="translate(0 646) scale(1 -1)"><path d="${body}" fill="url(#bl)"/><path d="${body}" fill="none" stroke="#e9fafb" stroke-width="5" opacity=".8"/>
<path d="M940 214C1010 176 1070 196 1150 186C1210 180 1246 214 1300 214L1420 214C1440 262 1440 330 1424 398C1420 470 1380 520 1310 506C1230 492 1190 456 1100 462C1020 468 978 502 930 488C900 478 930 440 936 404Z" fill="#fbf6ee"/><path d="M940 214C1010 176 1070 196 1150 186C1210 180 1246 214 1300 214L1420 214" fill="none" stroke="#1d0b0e33" stroke-width="3"/></g>
<path d="M0 236L70 246L1004 242V404L70 400L0 410Z" fill="#d9a066"/><rect x="70" y="248" width="930" height="150" fill="url(#wd)"/>
${f.slice(1).map(x => `<rect x="${x - 2}" y="248" width="4.5" height="150" fill="url(#st)"/>`).join('')}
${[3, 5, 7, 9, 15, 17, 19, 21].map(n => `<circle cx="${mark(n)}" cy="323" r="8.5" fill="#f3e9dc"/>`).join('')}<circle cx="${mark(12)}" cy="286" r="8.5" fill="#f3e9dc"/><circle cx="${mark(12)}" cy="360" r="8.5" fill="#f3e9dc"/>
<rect x="62" y="244" width="10" height="158" rx="2" fill="#f7f0e2"/>
${pu(1064, 0)}${pu(1170, 0)}${pu(1290, 9)}
<rect x="1358" y="240" width="58" height="166" rx="8" fill="url(#st)" stroke="#6d655e"/>${y.map(v => `<rect x="1364" y="${v - 8}" width="40" height="16" rx="3" fill="#f4f1ec" stroke="#6d655e"/>`).join('')}
${[[1310, 186], [1376, 192]].map(([a, b]) => `<circle cx="${a + 2}" cy="${b + 7}" r="24" fill="#0003"/><circle cx="${a}" cy="${b}" r="24" fill="#1d0b0e"/><circle cx="${a}" cy="${b}" r="15" fill="#3a1d20"/><path d="M${a} ${b - 22}v10" stroke="#fff" stroke-width="3"/>`).join('')}
<ellipse cx="1500" cy="172" rx="34" ry="15" transform="rotate(32 1500 172)" fill="url(#st)" stroke="#6d655e"/><circle cx="1500" cy="172" r="7" fill="#1d0b0e"/>
${y.map((v, i) => `<rect class="gs" x="0" y="${v - (1.3 + i * 0.38)}" width="1384" height="${2.6 + i * 0.76}" fill="url(#st)"/>`).join('')}
<g class="gd"></g></svg>`;
}

/* ---------- Síður ---------- */
const NAV = [['/namsleid/', 'Námsleið'], ['/log/', 'Lög'], ['/blus/', 'Blús'], ['/grip/', 'Grip'], ['/skalar/', 'Skalar']];
const pages = [];
const page = (url, title, desc, html) => pages.push({ url, title, desc, html });
const head = (title, lead, { crumb = '', en = '', facts = '' } = {}) => `<div class="head"><div class="w">${crumb ? `<p class="crumb">${crumb}</p>` : ''}<h1>${esc(title)}${en ? `<span class="en">${esc(en)}</span>` : ''}</h1><p>${esc(lead)}</p>${facts}</div></div>`;
const lessonUrl = id => `/kennsla/${id}/`, byId = id => lessons.find(l => l.id === id);
const fretList = () => `<ol class="frets">${lessons.map((l, i) => `${i === 0 || lessons[i - 1].meta.stig !== l.meta.stig ? `</ol><span class="lvl">${{ 1: 'Fyrstu skrefin', 2: 'Skilja tónlistina', 3: 'Allur hálsinn' }[l.meta.stig]}</span><ol class="frets" style="margin:0;border:0" start="${l.n}">` : ''}<li class="${[3, 5, 7, 9, 12].includes(l.n) ? 'mark' : ''}"><a href="${lessonUrl(l.id)}"><i><b class="dotn">${l.n}</b></i><div class="t">${esc(l.meta.titill)}<small>${esc(l.meta.en)}</small></div><em>${esc(l.meta.stutt)}</em></a></li>`).join('')}</ol>`.replace('<ol class="frets"></ol>', '<div class="frets"></div>');

const blusProg = JSON.parse(byId('tolf-takta-blus').body.match(/^@taktar (.+)$/m)[1]);
page('/', 'Gítar – lærðu á gítar á íslensku', 'Kennsluefni og lög fyrir gítar á íslensku. Grip, skalar, blús og íslensk lög, með skýringum á því hvernig allt tengist.',
  `<div class="hero"><div class="w"><h1>Lærðu á gítar og skildu hvað þú spilar</h1><p>Grip, skalar, taktur og lög á einum stað. Veldu grip og strjúktu yfir strengina.</p><div class="pads" role="group" aria-label="Veldu grip">${['Em', 'Am', 'C', 'G', 'D', 'A7'].map(g => `<button type="button" data-g="${g}">${g}</button>`).join('')}</div></div>${guitar()}</div>
<section class="neckway"><div class="w"><h2>Tólf bönd, tólf kaflar</h2><p class="in">Námsleiðin fylgir gítarhálsinum. Hver kafli byggir á þeim sem á undan kom og endar á því hvað er best að læra næst.</p>${fretList()}</div></section>
<section class="band blue"><div class="w"><h2>Hvaða grip er í hverjum takti, og af hverju?</h2><p style="max-width:40em">Svona er 12 takta blús útskýrður. Smelltu á takt til að sjá ástæðuna. Rautt er heima, blátt er ferð að heiman og gult er spenna.</p>${prog({ ...blusProg, titill: '' }).replace('class="box', 'style="color:var(--ink)" class="box')}<a class="btn alt" href="/blus/">Allt um blús</a></div></section>
<section class="band"><div class="w"><h2>Lög til að spila</h2><p>Við hvert lag eru gripin, áslátturinn og skýring á því af hverju gripin virka saman.</p><ul class="songs">${songList(songs)}</ul></div></section>`);

page('/namsleid/', 'Námsleið', 'Tólf kaflar frá fyrsta gripi að kirkjutóntegundum.', `${head('Námsleið', 'Tólf kaflar í réttri röð. Taktu þér þann tíma sem þú þarft í hvern þeirra.')}<section class="neckway" style="padding-top:20px"><div class="w">${fretList()}</div></section>`);

for (const l of lessons) {
  const nx = lessons[l.n], pv = lessons[l.n - 2];
  page(lessonUrl(l.id), l.meta.titill, l.meta.stutt, `${head(l.meta.titill, l.meta.stutt, { en: l.meta.en, crumb: `<a href="/namsleid/">Námsleið</a>, kafli ${l.n} af 12. ${STIG[l.meta.stig]}` })}<div class="w"><article>${md(l.body)}<nav class="next" aria-label="Kaflar">${pv ? `<a href="${lessonUrl(pv.id)}">Fyrri kafli: ${esc(pv.meta.titill)}</a>` : '<span></span>'}${nx ? `<a class="btn" href="${lessonUrl(nx.id)}">Næsti kafli: ${esc(nx.meta.titill)}</a>` : '<a class="btn" href="/log/">Velja lag</a>'}</nav></article></div>`);
}
const bl = parseMd('content/blus.md');
page('/blus/', 'Blúsinn', bl.meta.stutt, `${head(bl.meta.titill, bl.meta.stutt, { en: bl.meta.en })}<div class="w"><article>${md(bl.body)}</article></div>`);

page('/log/', 'Lög', 'Íslensk lög, blús og fleira með gripum, ásláttum og tabs.', `${head('Lög', 'Íslensk lög, blús og fleira. Hvert lag vísar í kennsluefnið sem það notar.')}<div class="w band" style="padding-top:28px"><div class="ctl sia" role="group" aria-label="Sía lög">${[['', 'Öll'], ['islenskt', 'Íslensk'], ['blus', 'Blús'], ['erlent', 'Erlend'], ['s1', 'Fyrir byrjendur']].map(([f, n], i) => `<button type="button" class="mini" data-f="${f}" aria-pressed="${!i}">${n}</button>`).join('')}</div><ul class="songs" id="lagalisti">${songList(songs)}</ul></div>`);

for (const s of songs) {
  const minor = /m$/.test(s.lykill), bars = s.taktar && { ...s.taktar, slag: s.slag, hradi: s.hradi, skokk: s.skokk, lykill: s.lykill, takttegund: s.takttegund };
  const [sid, sroot, a, b] = s.skali;
  const facts = `<dl class="facts"><div><dt>Tóntegund</dt><dd class="tonn">${s.lykill}</dd></div><div><dt>Taktur</dt><dd>${s.takttegund}${s.skokk ? ', skokk' : ''}</dd></div><div><dt>Æfingahraði</dt><dd>${s.hradi} ${s.takttegund.endsWith('/8') ? 'áttundapartar' : 'slög'} á mín.</dd></div><div><dt>Capo</dt><dd>${esc(s.capo)}</dd></div><div><dt>Stig</dt><dd>${STIG[s.stig]}</dd></div></dl>`;
  const vids = s.myndbond.map(video).join('');
  const shuffleTab = s.blus ? `<h2>Undirleikur í tabs</h2><p>${s.lykill === 'Bm' ? 'Plokkmynstur yfir gripin fjögur, eitt á hvert grip.' : 'Hefðbundið skokk yfir gripin í laginu. Þetta er okkar útsetning, ekki nótur af upptökunni.'}</p>${s.lykill === 'Bm' ? tabView({ hradi: s.hradi, plokk: 'b:1 3:1 2:1 3:1 1:1 3:1 2:1 3:1', plokkgrip: s.grip }, s.takttegund) : tabView({ hradi: s.hradi, taktar: s.taktar.takt.map(c => c === 'B7' ? { c, t: Array(4).fill('5.2+4.1+3.2+2.0:2').join(' ') } : D.shuffleBar(c)) }, s.takttegund, true)}` : '';
  page(`/log/${s.id}/`, s.titill, `${s.stutt} Grip: ${s.grip.join(', ')}.`, `<div class="song" data-lykill="${s.lykill}" data-moll="${minor ? 1 : 0}">${head(s.titill, s.stutt, { crumb: '<a href="/log/">Lög</a>', facts, en: s.undirtitill || '' })}<div class="w"><article>
<p style="color:var(--soft);margin-top:20px">${esc(s.hofundar)}</p>
<h2>Gripin</h2><div class="ctl"><button type="button" class="mini" data-nidur>Lækka um hálftón</button><button type="button" class="mini" data-upp>Hækka um hálftón</button></div><div class="songgrips grips" data-grip="${attr(s.grip)}">${s.grip.map(g => D.chordCard(g)).join('')}</div>
<h2>Áslátturinn</h2>${strum(s.slag, s.hradi, s.takttegund, s.skokk, s.grip[0])}
<h2>Af hverju þessi grip?</h2><p>${inline(s.afhverju)}</p>
${bars ? `<h2>Hvaða grip er í hverjum takti?</h2>${prog(bars, false)}` : ''}
${s.lidir ? `<h2>Hljómagangurinn</h2><div class="box lyr" style="columns:1">${s.lidir.map(l => `<section><h3>${esc(l.k)}</h3>${l.r.map(r => `<p style="font:400 30px/1.35 Shrikhand,serif;margin:0">${r.map(c => `<span data-c="${c}">${c}</span>`).join(' &nbsp; ')}</p>`).join('')}</section>`).join('')}</div>` : ''}
${s.texti ? `<h2>Texti og grip</h2><div class="lyr">${s.texti.map(verse).join('')}</div>` : ''}
${s.tab ? `<h2>${s.tab.tegund === 'Laglína' ? 'Laglínan í tabs' : 'Undirleikur í tabs'}</h2>${s.tab.aths ? `<p>${esc(s.tab.aths)}</p>` : ''}<p class="tabnote" hidden><strong>Tabið er í upphaflegri tóntegund, ${s.lykill}.</strong></p>${tabView(s.tab, s.takttegund, s.skokk)}` : shuffleTab}
${vids ? `<h2>Myndband</h2>${vids}` : ''}
<h2>Spilaðu sóló yfir lagið</h2><p>Þessi skali passar við lagið í ${s.lykill}.</p>${neck(sid, sroot, a, b)}
<h2>Lærðu meira</h2><div class="links">${s.kennsla.map(k => `<a href="${lessonUrl(k)}">${esc(byId(k).meta.titill)}</a>`).join('')}${s.flokkur.includes('blus') ? '<a href="/blus/">Blúsinn</a>' : ''}${(s.tenglar || []).map(([n, u]) => `<a href="${u}" rel="noopener">${esc(n)}</a>`).join('')}</div>
<p style="margin-top:28px;font-size:15px;color:var(--soft)">${esc(s.rettur)}</p></article></div></div>`);
}

const rootSel = (id, d) => `<label>Grunntónn <select id="${id}">${T.ROOTS.map(r => `<option${r === d ? ' selected' : ''}>${r}</option>`).join('')}</select></label>`;
page('/grip/', 'Gripasafn', 'Öll helstu gítargrip með myndum, nótum og fingrasetningu.', `${head('Gripasafn', 'Veldu grunntón og tegund. Smelltu á mynd til að hlusta.')}<div class="w"><article><div id="gripasafn" style="padding-top:24px"><div class="ctl">${rootSel('g-rot', 'A')}<label>Tegund <select id="g-teg">${['', 'm', '7', 'm7', 'maj7', 'sus2', 'sus4', 'add9', '6', '9', '5', 'dim', 'dim7', 'm7b5', 'aug'].map(k => [k, T.CHORDS[k]]).map(([k, c]) => `<option value="${k}">${c.name} (${c.en})</option>`).join('')}</select></label></div><div class="out"></div></div>
<h2>Opnu gripin sem allir þurfa</h2><p>Lærðu þau í <a href="/kennsla/fyrstu-gripin/">kaflanum um fyrstu gripin</a>.</p>${grips(['C', 'A', 'G', 'E', 'D', 'Am', 'Em', 'Dm', 'A7', 'E7', 'D7', 'G7', 'C7', 'B7', 'F', 'Bm'])}<h2>Hvernig les ég nöfnin?</h2><p>Bókstafurinn er grunntónninn. Það sem á eftir kemur segir hvaða nótum er bætt við. Uppskriftirnar eru útskýrðar í kaflanum <a href="/kennsla/hvernig-grip-verda-til/">Hvernig grip verða til</a>.</p></article></div>`);

const kafliData = [...new Set(Object.values(skalar).map(s => s.kafli))].map(k => `data-${k.replace(/-/g, '')}="${lessonUrl(k)}"`).join(' ');
page('/skalar/', 'Skalar og hálsinn', 'Allir helstu gítarskalar á öllum hálsinum, með gripum sem passa við.', `${head('Skalar og hálsinn', 'Sjáðu hvern skala á öllum hálsinum, hvaða grip passa við hann og hvar hann heyrist.')}<div class="w"><article><div id="skalasafn" style="padding-top:24px" data-skalar="${attr(skalar)}"><div class="ctl">${rootSel('s-rot', 'A')}<label>Skali <select id="s-teg">${Object.keys(skalar).map(k => `<option value="${k}">${T.SCALES[k].name} (${T.SCALES[k].en})</option>`).join('')}</select></label><button type="button" class="mini play">Hlusta</button></div><div class="fb"><div class="scroll"></div>${KEY}</div><div class="out"></div><p><a class="btn kafli" ${kafliData} href="${lessonUrl('pentatonik')}">Lesa kaflann um þennan skala</a></p></div>
<h2>Allar nótur á hálsinum</h2><p>Útskýrt í kaflanum um <a href="/kennsla/notur-a-halsinum/">nóturnar á hálsinum</a>.</p>${allNotes()}</article></div>`);

/* ---------- Úttak ---------- */
const footer = '<footer><div class="w"><p><strong>Gítar</strong><br>Ókeypis gítarkennsla á íslensku.</p><p>Vefurinn notar B og Bb, ekki H. <a href="/kennsla/stilling/">Sjá skýringu</a>.</p><p>Textar og tabs eru aðeins birtir í heild þegar verkið er úr höfundarétti. Myndbönd eru frá YouTube og í eigu höfunda sinna.</p></div></footer>';
const header = url => `<a class="skip" href="#efni">Beint í efnið</a><header class="top"><div class="w"><a class="logo" href="/">Gítar</a><nav aria-label="Aðalvalmynd">${NAV.map(([h, n]) => `<a href="${h}"${url.startsWith(h) || (h === '/namsleid/' && url.startsWith('/kennsla/')) ? ' aria-current="page"' : ''}>${n}</a>`).join('')}</nav></div></header>`;
fs.rmSync(OUT, { recursive: true, force: true }); fs.mkdirSync(OUT, { recursive: true });
for (const f of ['theory.js', 'draw.js', 'sound.js', 'app.js']) fs.copyFileSync('src/' + f, path.join(OUT, f));
fs.writeFileSync(path.join(OUT, 'style.css'), read('src/style.css').replaceAll('FONTS', 'fonts'));
fs.cpSync('static/fonts', path.join(OUT, 'fonts'), { recursive: true });
const icon = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="14" fill="#c8102e"/><path d="M14 0v64M26 0v64M38 0v64M50 0v64" stroke="#fff" stroke-width="3"/><path d="M0 22h64M0 46h64" stroke="#fff" stroke-width="2" opacity=".5"/><circle cx="26" cy="34" r="10" fill="#f5b92e"/></svg>';

if (PREVIEW) {
  const slug = u => (u === '/' ? 'forsida' : u.replace(/^\/|\/$/g, '').replace(/\//g, '-'));
  let body = header('/').replace(' href="#efni"', ' href="#efni" hidden') + `<main id="efni">${pages.map(p => `<div class="sida" id="p-${slug(p.url)}" data-t="${esc(p.title)}" hidden>${p.html}</div>`).join('\n')}</main>` + footer;
  body = body.replace(/((?:href|data-[a-z]+)=")(\/[a-z0-9\-/]*)"/g, (_, a, u) => `${a}#${slug(u)}"`);
  fs.writeFileSync(path.join(OUT, 'index.html'), `<!DOCTYPE html>
<html lang="is" data-forskodun="1"><head><meta charset="utf-8"><title>Gítarvefur forskoðun</title><meta name="claude:search" content="Forskoðun á íslenskum gítarkennsluvef með gripum, skölum, 12 takta blús og lögum. Lesandinn velur grip, hlustar og skoðar kennslukafla. Rauður grunnur, ljósblár rafgítar og gítarháls. Guitar lessons in Icelandic."><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="style.css"></head><body>${body}
<script>{const go=()=>{const h=location.hash.slice(1)||'forsida';const t=document.getElementById('p-'+h);if(!t)return;document.querySelectorAll('.sida').forEach(s=>{s.hidden=s!==t});document.querySelectorAll('header nav a').forEach(a=>{const k=a.hash.slice(1);a.toggleAttribute('aria-current',h===k||h.startsWith(k+'-')||(k==='namsleid'&&h.startsWith('kennsla')))});scrollTo(0,0)};addEventListener('hashchange',go);go()}</script>
<script type="module" src="app.js"></script></body></html>`);
} else {
  for (const p of [...pages, { url: '/404.html', title: 'Síða fannst ekki', desc: 'Síðan fannst ekki.', html: `${head('Þessi síða er ekki til', 'Slóðin er röng eða síðan hefur verið færð.')}<div class="w band"><a class="btn" href="/">Aftur á forsíðu</a></div>` }]) {
    const file = path.join(OUT, p.url.endsWith('.html') ? p.url : p.url + 'index.html');
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, `<!DOCTYPE html>
<html lang="is"><head><meta charset="utf-8"><title>${esc(p.url === '/' ? p.title : p.title + ' – Gítar')}</title><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="description" content="${esc(p.desc)}"><link rel="canonical" href="${SITE}${p.url}"><meta property="og:title" content="${esc(p.title)}"><meta property="og:description" content="${esc(p.desc)}"><meta property="og:locale" content="is_IS"><meta name="theme-color" content="#c8102e"><link rel="icon" href="/favicon.svg" type="image/svg+xml"><link rel="preload" href="/fonts/shrikhand-latin-400-normal.woff2" as="font" type="font/woff2" crossorigin><link rel="stylesheet" href="/style.css"></head><body>${header(p.url)}<main id="efni">${p.html}</main>${footer}<script type="module" src="/app.js"></script></body></html>`);
  }
  fs.writeFileSync(path.join(OUT, 'favicon.svg'), icon);
  fs.writeFileSync(path.join(OUT, 'CNAME'), 'gitar.kerfi.pro\n');
  fs.writeFileSync(path.join(OUT, '.nojekyll'), '');
  fs.writeFileSync(path.join(OUT, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${pages.map(p => `<url><loc>${SITE}${p.url}</loc></url>`).join('')}</urlset>\n`);
  fs.writeFileSync(path.join(OUT, 'robots.txt'), `User-agent: *\nAllow: /\nSitemap: ${SITE}/sitemap.xml\n`);
}
console.log(`${pages.length} síður í ${OUT}/`);
