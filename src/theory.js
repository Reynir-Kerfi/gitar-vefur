// Tónfræðin á bak við vefinn. Notuð bæði þegar vefurinn er byggður og í vafranum.
export const LETTERS = ['C', 'D', 'E', 'F', 'G', 'A', 'B'];
const LETTER_PC = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const DEGREE_PC = [0, 2, 4, 5, 7, 9, 11];
export const ROOTS = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'];
const SHARPS = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];

// Strengir 6 til 1, frá dýpsta E upp í hæsta e (MIDI).
export const TUNING = [40, 45, 50, 55, 59, 64];

export const pc = n => ((LETTER_PC[n[0]] + [...n.slice(1)].reduce((a, c) => a + (c === '#' ? 1 : -1), 0)) % 12 + 12) % 12;

export function degreeSemis(d) {
  const m = d.match(/^([b#]*)(\d+)$/);
  const n = +m[2] - 1;
  return DEGREE_PC[n % 7] + 12 * Math.floor(n / 7) + [...m[1]].reduce((a, c) => a + (c === '#' ? 1 : -1), 0);
}

// Nafn nótu út frá grunntóni og þrepi, t.d. spell('A','b3') = 'C'.
export function spell(root, degree) {
  const n = +degree.match(/\d+/)[0] - 1;
  const letter = LETTERS[(LETTERS.indexOf(root[0]) + n) % 7];
  const target = (pc(root) + degreeSemis(degree)) % 12;
  let diff = (target - LETTER_PC[letter] + 12) % 12;
  if (diff > 6) diff -= 12;
  if (Math.abs(diff) > 1) return ROOTS[target];
  return letter + (diff === 1 ? '#' : diff === -1 ? 'b' : '');
}

export const SCALES = {
  dur: { name: 'Dúr', en: 'major', deg: ['1', '2', '3', '4', '5', '6', '7'] },
  moll: { name: 'Náttúrulegur moll', en: 'natural minor', deg: ['1', '2', 'b3', '4', '5', 'b6', 'b7'] },
  'moll-penta': { name: 'Moll-pentatónískur', en: 'minor pentatonic', deg: ['1', 'b3', '4', '5', 'b7'] },
  'dur-penta': { name: 'Dúr-pentatónískur', en: 'major pentatonic', deg: ['1', '2', '3', '5', '6'] },
  blus: { name: 'Blússkali', en: 'blues scale', deg: ['1', 'b3', '4', 'b5', '5', 'b7'] },
  'hljomhaefur-moll': { name: 'Hljómhæfur moll', en: 'harmonic minor', deg: ['1', '2', 'b3', '4', '5', 'b6', '7'] },
  'laghaefur-moll': { name: 'Laghæfur moll', en: 'melodic minor', deg: ['1', '2', 'b3', '4', '5', '6', '7'] },
  dorisk: { name: 'Dórískur', en: 'Dorian', deg: ['1', '2', 'b3', '4', '5', '6', 'b7'] },
  frygisk: { name: 'Frýgískur', en: 'Phrygian', deg: ['1', 'b2', 'b3', '4', '5', 'b6', 'b7'] },
  lydisk: { name: 'Lýdískur', en: 'Lydian', deg: ['1', '2', '3', '#4', '5', '6', '7'] },
  mixolydisk: { name: 'Mixólýdískur', en: 'Mixolydian', deg: ['1', '2', '3', '4', '5', '6', 'b7'] },
  lokrisk: { name: 'Lókrískur', en: 'Locrian', deg: ['1', 'b2', 'b3', '4', 'b5', 'b6', 'b7'] }
};

export const CHORDS = {
  '': { name: 'dúr', en: 'major', deg: ['1', '3', '5'] },
  m: { name: 'moll', en: 'minor', deg: ['1', 'b3', '5'] },
  7: { name: 'sjöund', en: 'dominant 7th', deg: ['1', '3', '5', 'b7'] },
  m7: { name: 'moll sjöund', en: 'minor 7th', deg: ['1', 'b3', '5', 'b7'] },
  maj7: { name: 'stór sjöund', en: 'major 7th', deg: ['1', '3', '5', '7'] },
  sus2: { name: 'sus2', en: 'suspended 2nd', deg: ['1', '2', '5'] },
  sus4: { name: 'sus4', en: 'suspended 4th', deg: ['1', '4', '5'] },
  add9: { name: 'add9', en: 'added 9th', deg: ['1', '3', '5', '9'] },
  6: { name: 'sexund', en: '6th', deg: ['1', '3', '5', '6'] },
  9: { name: 'níund', en: '9th', deg: ['1', '3', '5', 'b7', '9'] },
  5: { name: 'kraftgrip', en: 'power chord', deg: ['1', '5'] },
  dim: { name: 'minnkað', en: 'diminished', deg: ['1', 'b3', 'b5'] },
  dim7: { name: 'minnkuð sjöund', en: 'diminished 7th', deg: ['1', 'b3', 'b5', 'bb7'] },
  m7b5: { name: 'hálfminnkað', en: 'half-diminished', deg: ['1', 'b3', 'b5', 'b7'] },
  aug: { name: 'stækkað', en: 'augmented', deg: ['1', '3', '#5'] }
};

export function parseChord(name) {
  const m = name.match(/^([A-G][b#]?)(.*)$/);
  if (!m || !(m[2] in CHORDS)) throw new Error('Óþekkt grip: ' + name);
  return { root: m[1], type: m[2] };
}
export function chordNotes(name) {
  const { root, type } = parseChord(name);
  return CHORDS[type].deg.map(d => ({ deg: d, note: spell(root, d), pc: (pc(root) + degreeSemis(d) + 12) % 12 }));
}
export function scaleNotes(root, id) {
  return SCALES[id].deg.map(d => ({ deg: d, note: spell(root, d), pc: (pc(root) + degreeSemis(d)) % 12 }));
}
// Eðlilegast er að skrifa C#m og G#m frekar en Dbm og Abm.
export function niceRoot(root, minor) {
  return minor ? ({ Db: 'C#', Ab: 'G#', Gb: 'F#' }[root] || root) : root;
}
export function transpose(chord, semis, minorKey) {
  const { root, type } = parseChord(chord);
  let r = ROOTS[(pc(root) + semis + 120) % 12];
  if (type.startsWith('m') && type !== 'maj7' || minorKey) r = niceRoot(r, true);
  return r + type;
}

// Opin grip: bönd frá streng 6 til 1, fingur undir (0 = enginn).
const OPEN = {
  E: ['022100', '023100'], Em: ['022000', '023000'], E7: ['020100', '020100'], Em7: ['020000', '020000'], Emaj7: ['021100', '031200'], Esus4: ['022200', '023400'],
  A: ['x02220', '001230'], Am: ['x02210', '002310'], A7: ['x02020', '002030'], Am7: ['x02010', '002010'], Amaj7: ['x02120', '002130'], Asus2: ['x02200', '001200'], Asus4: ['x02230', '001240'], A6: ['x02222', '001111'],
  D: ['xx0232', '000132'], Dm: ['xx0231', '000231'], D7: ['xx0212', '000213'], Dm7: ['xx0211', '000211'], Dmaj7: ['xx0222', '000111'], Dsus2: ['xx0230', '000130'], Dsus4: ['xx0233', '000134'], D6: ['xx0202', '000102'],
  G: ['320003', '210003'], G7: ['320001', '320001'], Gmaj7: ['320002', '310002'], G6: ['320000', '210000'], Gadd9: ['320203', '210304'],
  C: ['x32010', '032010'], C7: ['x32310', '032410'], Cmaj7: ['x32000', '032000'], Cadd9: ['x32030', '021030'],
  F: ['xx3211', '003211'], Fmaj7: ['xx3210', '003210'], F7: ['xx1211', '001211'],
  B7: ['x21202', '021304'], Bm: ['xx4432', '003421'], Bm7: ['x20202', '010203'],
  A5: ['x022xx', '001200'], E5: ['022xxx', '012000'], D5: ['xx023x', '000120'], D9: ['x54555', '021333']
};
// Færanleg grip: [form, tegund, strengur með grunntóni, bönd miðað við grunntón, fingur]
const M = 'x';
const MOVABLE = [
  ['E', '', 6, [0, 2, 2, 1, 0, 0], '134211'], ['E', 'm', 6, [0, 2, 2, 0, 0, 0], '134111'], ['E', '7', 6, [0, 2, 0, 1, 0, 0], '131211'],
  ['E', 'm7', 6, [0, 2, 0, 0, 0, 0], '131111'], ['E', 'maj7', 6, [0, M, 1, 1, 0, M], '103420'], ['E', 'sus4', 6, [0, 2, 2, 2, 0, 0], '123411'], ['E', '5', 6, [0, 2, 2, M, M, M], '134000'],
  ['A', '', 5, [M, 0, 2, 2, 2, 0], '012341'], ['A', 'm', 5, [M, 0, 2, 2, 1, 0], '013421'], ['A', '7', 5, [M, 0, 2, 0, 2, 0], '013141'],
  ['A', 'm7', 5, [M, 0, 2, 0, 1, 0], '013121'], ['A', 'maj7', 5, [M, 0, 2, 1, 2, 0], '013241'], ['A', 'sus2', 5, [M, 0, 2, 2, 0, 0], '013411'], ['A', 'sus4', 5, [M, 0, 2, 2, 3, 0], '012341'],
  ['A', '5', 5, [M, 0, 2, 2, M, M], '013400'], ['A', 'dim', 5, [M, 0, 1, 2, 1, M], '012430'], ['A', 'm7b5', 5, [M, 0, 1, 0, 1, M], '013240'], ['A', 'dim7', 5, [M, 0, 1, -1, 1, M], '023140'],
  ['C', 'aug', 5, [M, 0, -1, -2, -2, M], '032110'], ['C', '9', 5, [M, 0, -1, 0, 0, M], '021330'], ['C', 'add9', 5, [M, 0, -1, -3, 0, -3], '032141'], ['C', '6', 5, [M, 0, -1, -1, -2, M], '042310']
];
const ch = (s, i) => (s[i] === 'x' ? null : parseInt(s[i], 10));

// Skilar öllum formum sem vefurinn þekkir fyrir gripið, einfaldasta fyrst.
export function shapes(name) {
  const { root, type } = parseChord(name);
  const out = [];
  const key = OPEN[name] ? name : Object.keys(OPEN).find(k => { const p = parseChord(k); return p.type === type && pc(p.root) === pc(root); });
  if (key) {
    const [f, g] = OPEN[key];
    out.push({ frets: [0, 1, 2, 3, 4, 5].map(i => ch(f, i)), fingers: [...g].map(Number), kind: f.includes('0') ? 'Opið grip' : 'Einfalt grip' });
  }
  const mov = [];
  for (const [form, t, str, rel, fing] of MOVABLE) {
    if (t !== type) continue;
    let base = (pc(root) - TUNING[6 - str] % 12 + 12) % 12;
    const low = Math.min(...rel.filter(r => r !== M));
    if (base + low < 1) base += 12;
    if (base > 14) continue;
    const frets = rel.map(r => (r === M ? null : base + r));
    if (out.some(o => o.frets.join() === frets.join())) continue;
    mov.push({ base, frets, fingers: [...fing].map(Number), kind: `Færanlegt ${form}-form` });
  }
  return out.concat(mov.sort((a, b) => a.base - b.base));
}
export const shapeMidi = s => s.frets.map((f, i) => (f === null ? null : TUNING[i] + f));

// Hvaða nóta er á streng (6..1) og bandi, og hvaða þrep í skala eða gripi.
export const midiAt = (string, fret) => TUNING[6 - string] + fret;
export const sharpName = midi => SHARPS[midi % 12];

export const ROMAN = ['I', 'ii', 'iii', 'IV', 'V', 'vi', 'vii°'];
export function keyChords(root, minor) {
  const deg = SCALES[minor ? 'moll' : 'dur'].deg;
  const types = minor ? ['m', 'dim', '', 'm', 'm', '', ''] : ['', 'm', 'm', '', '', 'm', 'dim'];
  const rom = minor ? ['i', 'ii°', 'III', 'iv', 'v', 'VI', 'VII'] : ROMAN;
  return deg.map((d, i) => ({ chord: spell(root, d) + types[i], roman: rom[i] }));
}
// Þrepaflokkur sem ræður lit á öllum myndum.
export const degClass = d => (d === '1' ? 'r' : /^b?3$/.test(d) ? 't' : /^[b#]?5$/.test(d) ? 'f' : /7$/.test(d) ? 's' : 'o');
