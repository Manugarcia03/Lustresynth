// Song library for song mode, written as chord degrees 0-5 of the song's key,
// i.e. the six hand shapes: major key I ii iii IV V vi; minor key i III iv v VI VII.
// key is an index into KEYS in music.js (0-11 major, 12-23 minor).
//
// Timing: bpm is the song's tempo, meter the beats in a bar, beat how many
// beats each chord in `chords` lasts (a section can list its own `durs`).
// Progressions checked against published chord charts, Dec 2026; tempos from
// published sheet music and tempo databases. Chord lengths marked "check by
// ear" are a best first guess, to confirm while play-testing.
//
// Lyrics: only public-domain songs ship with words. Players can paste their
// own for any song (saved in their browser only, see parseLyrics below).

import { KEYS, DEGREES } from './music.js';

export const SONGS = [
  { id: 'birds', title: 'BIRDS OF A FEATHER', artist: 'Billie Eilish', key: 2, bpm: 105, meter: 4, beat: 4, // D major: D Bm Em A, a bar each
    sections: [{ name: 'Verse', chords: [0, 5, 1, 4, 0, 5, 1, 4] }, { name: 'Chorus', chords: [0, 5, 1, 4, 0, 5, 1, 4] }] },
  { id: 'made-for', title: 'What Was I Made For?', artist: 'Billie Eilish', key: 0, bpm: 78, meter: 4, beat: 4, // C major; chord lengths: check by ear
    sections: [{ name: 'Verse', chords: [0, 2, 3, 0, 2, 3, 0, 2, 3] }, { name: 'Verse ending', chords: [5, 2, 3, 2, 1, 4] }] },
  { id: 'ocean-eyes', title: 'ocean eyes', artist: 'Billie Eilish', key: 7, bpm: 145, meter: 4, beat: 4, // G major; chord lengths: check by ear
    sections: [{ name: 'Verse', chords: [3, 4, 5, 3, 4, 5, 3, 4, 5, 0, 3] }, { name: 'Chorus', chords: [3, 4, 5, 3, 4, 5, 3, 4, 5, 0, 3] }] },
  { id: 'lovely', title: 'lovely', artist: 'Billie Eilish & Khalid', key: 16, bpm: 115, meter: 4, beat: 4, // E minor: C Em Bm; chord lengths: check by ear
    sections: [{ name: 'Verse', chords: [4, 0, 3, 4, 0, 3] }, { name: 'Chorus', chords: [4, 0, 3, 4, 0, 3] }] },
  { id: 'let-it-be', title: 'Let It Be', artist: 'The Beatles', key: 0, bpm: 72, meter: 4, beat: 2, // C major, two chords a bar
    sections: [{ name: 'Verse', chords: [0, 4, 5, 3, 0, 4, 3, 0] }, { name: 'Chorus', chords: [5, 4, 3, 0, 0, 4, 3, 0] }] },
  { id: 'someone-like-you', title: 'Someone Like You', artist: 'Adele', key: 9, bpm: 67, meter: 4, beat: 4, // A major: A E F#m D, a bar each
    sections: [{ name: 'Verse', chords: [0, 4, 5, 3, 0, 4, 5, 3] }] },
  { id: 'stand-by-me', title: 'Stand by Me', artist: 'Ben E. King', key: 9, bpm: 118, meter: 4, beat: 4, // A major: A A F#m F#m D E A A
    sections: [{ name: 'Verse', chords: [0, 0, 5, 5, 3, 4, 0, 0] }] },
  { id: 'perfect', title: 'Perfect', artist: 'Ed Sheeran', key: 8, bpm: 63, meter: 4, beat: 4, // A-flat major, 12/8 counted in four
    sections: [{ name: 'Verse', chords: [0, 5, 3, 4, 0, 5, 3, 4] }, { name: 'Chorus', chords: [5, 3, 0, 4, 5, 3, 0, 4] }] },
  { id: 'amazing-grace', title: 'Amazing Grace', artist: 'Traditional, words by John Newton (1779)', key: 7, bpm: 76, meter: 3, beat: 3, // G major, in three
    sections: [{ name: 'Verse 1', chords: [0, 3, 0, 4, 0, 3, 0, 5, 4, 0], durs: [6, 3, 9, 6, 6, 3, 3, 3, 3, 6] }],
    lyrics: 'A[G]mazing grace, how [C]sweet the [G]sound,\nthat saved a wretch like [D]me.\nI [G]once was lost, but [C]now am [G]found,\nwas [Em]blind, but [D]now I [G]see.' }
];

// The chord changes to play, in order. A chord held across bars counts once,
// because you can only "play" a chord by changing to it.
export function songSteps(song) {
  const steps = [];
  song.sections.forEach((sec, s) => {
    for (const deg of sec.chords) {
      if (steps.length && steps[steps.length - 1].deg === deg) continue;
      steps.push({ deg, section: s });
    }
  });
  return steps;
}

// Where the song goes after you play `deg`, from position `pos` (the chord
// you were asked for). Returns the new position, or pos if it wasn't the one.
export function advance(steps, pos, deg) {
  if (!steps.length || steps[pos].deg !== deg) return pos;
  let next = (pos + 1) % steps.length;
  if (next === 0 && steps[0].deg === deg && steps.length > 1) next = 1; // looping onto the same chord
  return next;
}

// The song as timed chord segments, in beats from the first downbeat.
// A chord held across bars is one segment.
export function songTimeline(song) {
  const segs = [];
  let t = 0;
  song.sections.forEach((sec, s) => {
    sec.chords.forEach((deg, i) => {
      const len = sec.durs ? sec.durs[i] : song.beat;
      const last = segs[segs.length - 1];
      if (last && last.deg === deg) last.end += len;
      else segs.push({ deg, start: t, end: t + len, section: s });
      t += len;
    });
  });
  return { segs, length: t, meter: song.meter, bpm: song.bpm };
}

// ---------- Lyrics ----------
// A player pastes words with chords from any chord sheet, in either form:
//   [G]Amazing grace, how [C]sweet the [G]sound
// or chords on the line above the words. Lustre only uses the chords to know
// where each change falls in the words; the chords it plays come from the song.

const CHORD_RE = /^([A-G])([#b♯♭]?)(m(?!aj)|min)?[a-zA-Z0-9+#°ø()]*(\/[A-G][#b♯♭]?)?$/;
const ROOTS = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };

export function parseChord(s) {
  const m = CHORD_RE.exec(s.trim());
  if (!m) return null;
  let pc = ROOTS[m[1]];
  if (m[2] === '#' || m[2] === '♯') pc += 1;
  if (m[2] === 'b' || m[2] === '♭') pc -= 1;
  return { pc: (pc + 12) % 12, minor: !!m[3] };
}

// Which of the six shapes a chord is in a key, or null if it isn't one of them.
// Matched on the root, so G7 or Gsus2 still count as G.
export function chordDegree(name, keyIdx) {
  const c = typeof name === 'string' ? parseChord(name) : name;
  if (!c) return null;
  const k = KEYS[keyIdx];
  const offs = k.minor ? [0, 3, 5, 7, 8, 10] : DEGREES.map((d) => d.offset);
  const i = offs.indexOf((c.pc - k.pc + 12) % 12);
  return i < 0 ? null : i;
}

const isChordLine = (line) => {
  const parts = line.trim().split(/\s+/).filter((p) => p && !/^[|\-x\d]+$/i.test(p));
  return parts.length > 0 && parts.every((p) => parseChord(p));
};

// Text to lines of pieces: { text, chord } where chord (if any) starts at the
// beginning of that piece's text.
export function parseLyrics(text) {
  const raw = String(text || '').replace(/\r/g, '').split('\n');
  const lines = [];
  for (let i = 0; i < raw.length; i++) {
    let line = raw[i].replace(/\s+$/, '');
    if (!line.trim()) continue;
    if (/^\s*[\[(]?\s*(intro|verse|chorus|pre-?chorus|bridge|outro|refrain|hook|interlude|instrumental|solo|tag|ending)\b[^\]]*[\])]?\s*:?\s*$/i.test(line)) continue;
    if (isChordLine(line)) {
      const next = raw[i + 1];
      const chords = [];
      line.replace(/\S+/g, (tok, at) => { if (parseChord(tok)) chords.push({ at, name: tok }); return tok; });
      if (next && next.trim() && !isChordLine(next) && !/\[[^\]]*\]/.test(next)) {
        // Chords above words: cut the lyric line at each chord's column.
        i++;
        const words = next.replace(/\s+$/, '');
        // Cut at each chord's column, moved back to the start of its word.
        const cuts = chords.map((c) => {
          let at = Math.min(c.at, words.length);
          while (at > 0 && at < words.length && /\S/.test(words[at - 1]) && /\S/.test(words[at])) at--;
          return at;
        });
        for (let k = 1; k < cuts.length; k++) if (cuts[k] < cuts[k - 1]) cuts[k] = cuts[k - 1];
        const pieces = [];
        if (cuts[0] > 0) pieces.push({ text: words.slice(0, cuts[0]), chord: null });
        chords.forEach((c, k) => pieces.push({ text: words.slice(cuts[k], k + 1 < cuts.length ? cuts[k + 1] : words.length), chord: c.name }));
        pieces.row = i + 1;
        lines.push(pieces);
      } else {
        const bar = chords.map((c) => ({ text: '', chord: c.name })); // instrumental bar
        bar.row = i + 1;
        lines.push(bar);
      }
      continue;
    }
    // Inline [G] chords. Brackets that aren't chords (like [Verse 2]) are dropped.
    const pieces = [];
    let cur = { text: '', chord: null };
    const re = /\[([^\]]*)\]/g;
    let last = 0, m;
    while ((m = re.exec(line))) {
      cur.text += line.slice(last, m.index);
      last = re.lastIndex;
      if (!parseChord(m[1])) continue;
      if (cur.text || cur.chord) pieces.push(cur);
      cur = { text: '', chord: m[1].trim() };
    }
    cur.text += line.slice(last);
    if (cur.text || cur.chord) pieces.push(cur);
    pieces.row = i + 1;
    if (pieces.some((p) => p.text.trim() || p.chord)) lines.push(pieces);
  }
  return lines;
}

// Words to beats. The k-th chord change in the lyrics lines up with the k-th
// chord change of the song (looping the song if the lyrics run longer); words
// between two changes share that time, weighted by length. Words before the
// first chord are the pickup, sung in the last beat before the song starts.
export function alignLyrics(lines, song, keyIdx = song.key) {
  const tl = songTimeline(song);
  const N = tl.segs.length;
  const segAt = (k) => {
    const s = tl.segs[k % N], c = Math.floor(k / N) * tl.length;
    return { deg: s.deg, start: s.start + c, end: s.end + c, section: s.section };
  };
  // Pass 1: give every piece an anchor (segment index) or none.
  let k = -1, markers = 0, matched = 0, mismatch = null;
  const flat = [];
  lines.forEach((pieces, li) => pieces.forEach((p) => {
    let anchor = null;
    if (p.chord) {
      const deg = chordDegree(p.chord, keyIdx);
      const nextSeg = segAt(k + 1);
      if (k >= 0 && deg !== null && deg === segAt(k).deg && deg !== nextSeg.deg) {
        anchor = null; // the same chord written again while it's held
      } else {
        k++;
        markers++;
        anchor = k;
        if (deg === nextSeg.deg) matched++;
        else if (!mismatch) mismatch = { line: pieces.row || li + 1, expected: nextSeg.deg, found: p.chord };
      }
    }
    flat.push({ line: li, text: p.text, anchor });
  }));
  const segCount = Math.max(N, k + 1);
  const cycles = Math.ceil(segCount / N);
  const length = cycles * tl.length;
  // Pass 2: time every word between anchors.
  const words = [];
  flat.forEach((p, i) => {
    const parts = p.text.match(/\S+\s*/g) || (p.anchor !== null ? [''] : []);
    parts.forEach((w, j) => words.push({ line: p.line, text: w, anchor: j === 0 ? p.anchor : null }));
  });
  let groupStart = 0;
  const firstAnchor = words.findIndex((w) => w.anchor !== null);
  const assign = (from, to, t0, t1) => {
    const ws = words.slice(from, to);
    const total = ws.reduce((a, w) => a + Math.max(1, w.text.trim().length), 0) || 1;
    let acc = 0;
    ws.forEach((w) => {
      const len = Math.max(1, w.text.trim().length);
      w.start = t0 + (t1 - t0) * acc / total;
      acc += len;
      w.end = t0 + (t1 - t0) * acc / total;
    });
  };
  if (firstAnchor < 0) {
    assign(0, words.length, 0, length);
  } else {
    if (firstAnchor > 0) assign(0, firstAnchor, -1, 0);
    groupStart = firstAnchor;
    for (let i = firstAnchor + 1; i <= words.length; i++) {
      if (i === words.length || words[i].anchor !== null) {
        const a = segAt(words[groupStart].anchor);
        const t1 = i === words.length ? length : segAt(words[i].anchor).start;
        assign(groupStart, i, a.start, Math.max(a.start + 0.25, t1));
        groupStart = i;
      }
    }
  }
  const out = lines.map(() => []);
  words.forEach((w) => out[w.line].push({ text: w.text, start: w.start, end: w.end, chord: w.anchor !== null ? segAt(w.anchor).deg : null }));
  const segs = [];
  for (let i = 0; i < cycles * N; i++) segs.push(segAt(i));
  return {
    lines: out.filter((l) => l.length).map((tokens) => ({ tokens, start: tokens[0].start, end: tokens[tokens.length - 1].end })),
    segs, length, markers, matched, mismatch
  };
}
