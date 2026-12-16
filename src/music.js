// Music theory helpers: keys, diatonic chords, voice leading. No audio here.

export const NOTE_NAMES = ['C', 'C♯', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'A♭', 'A', 'B♭', 'B'];

// 24 keys: 0-11 major, 12-23 minor. Pass the index around.
export const KEYS = [
  ...NOTE_NAMES.map((name, pc) => ({ name: name + ' major', pc, minor: false })),
  ...NOTE_NAMES.map((name, pc) => ({ name: name + ' minor', pc, minor: true }))
];

// In a minor key the six gestures play i, III, iv, v, VI, VII (natural minor,
// skipping the diminished ii). Same chords as the relative major, centred on i.
const MINOR = [
  { n: 'i', offset: 0, minor: true },
  { n: 'III', offset: 3, minor: false },
  { n: 'iv', offset: 5, minor: true },
  { n: 'v', offset: 7, minor: true },
  { n: 'VI', offset: 8, minor: false },
  { n: 'VII', offset: 10, minor: false }
];
const degreeIn = (keyIdx, deg) => (KEYS[keyIdx].minor ? MINOR[deg] : DEGREES[deg]);

export function numeral(keyIdx, deg) {
  return degreeIn(keyIdx, deg).n;
}

// The six chords the left hand can play, in order of the gesture chart.
export const DEGREES = [
  { n: 'I', offset: 0, minor: false, hint: 'One finger', fingers: [0, 1, 0, 0, 0] },
  { n: 'ii', offset: 2, minor: true, hint: 'Two fingers', fingers: [0, 1, 1, 0, 0] },
  { n: 'iii', offset: 4, minor: true, hint: 'Three fingers', fingers: [0, 1, 1, 1, 0] },
  { n: 'IV', offset: 5, minor: false, hint: 'Four fingers, thumb tucked', fingers: [0, 1, 1, 1, 1] },
  { n: 'V', offset: 7, minor: false, hint: 'Open hand', fingers: [1, 1, 1, 1, 1] },
  { n: 'vi', offset: 9, minor: true, hint: 'Little finger only', fingers: [0, 0, 0, 0, 1] }
];

// Chord light per degree, from motion spec v1.
export const CHORD_LIGHTS = ['#4fd8c4', '#7d8cff', '#b48cff', '#ff8fb3', '#ffb86b', '#9a6bff'];

export function chordPcs(keyIdx, deg) {
  const d = degreeIn(keyIdx, deg);
  const root = (KEYS[keyIdx].pc + d.offset) % 12;
  return [root, (root + (d.minor ? 3 : 4)) % 12, (root + 7) % 12];
}

// Chord names are spelled for the key: sharp keys use sharps (E major has
// G♯m, not A♭m), flat keys use flats (A♭ major has D♭, not C♯).
const SHARPS = ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B'];
const FLATS = ['C', 'D♭', 'D', 'E♭', 'E', 'F', 'G♭', 'G', 'A♭', 'A', 'B♭', 'B'];
function spelling(keyIdx) {
  const k = KEYS[keyIdx];
  const major = k.minor ? (k.pc + 3) % 12 : k.pc; // a minor key spells like its relative major
  return [0, 7, 2, 9, 4, 11].includes(major) ? SHARPS : FLATS; // C G D A E B use sharps
}

export function chordName(keyIdx, deg) {
  const d = degreeIn(keyIdx, deg);
  return spelling(keyIdx)[(KEYS[keyIdx].pc + d.offset) % 12] + (d.minor ? 'm' : '');
}

// Pick the voicing of a triad, inside [lo, hi], that moves least from the
// previous voicing, so chord changes sound smooth.
export function voiceLead(pcs, prev, lo = 52, hi = 79) {
  const options = pcs.map((pc) => {
    const out = [];
    for (let m = lo; m <= hi; m++) if (((m % 12) + 12) % 12 === pc) out.push(m);
    return out;
  });
  const ref = prev && prev.length === 3 ? [...prev].sort((a, b) => a - b) : [60, 64, 67];
  let best = null;
  let bestCost = Infinity;
  for (const a of options[0]) for (const b of options[1]) for (const c of options[2]) {
    const v = [a, b, c].sort((x, y) => x - y);
    if (v[2] - v[0] > 12) continue;
    const cost = v.reduce((s, n, i) => s + Math.abs(n - ref[i]), 0);
    if (cost < bestCost) { bestCost = cost; best = v; }
  }
  return best;
}

// Root note in the bass register (C2 to B2).
export function bassNote(pcs) {
  return 36 + pcs[0];
}
