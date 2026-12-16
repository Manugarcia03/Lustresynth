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
//
// phrases: the timing map for pasted words. How many beats each sung line
// takes, in order (cycled): most lines here last two bars, Stand by Me goes
// 2, 2 and 4 bars. Worked out from the songs' published charts; check by ear.

import { KEYS, DEGREES } from './music.js';

export const SONGS = [
  { id: 'birds', title: 'BIRDS OF A FEATHER', artist: 'Billie Eilish', key: 2, bpm: 105, meter: 4, beat: 8, phrases: [8], // D major: D Bm Em A, two bars each
    form: {loops: {v: {chords: [0, 5, 1, 4], durs: [8, 8, 8, 8]}, w: {chords: [0, 5, 1, 4], durs: [8, 8, 8, 8]}, d: {chords: [0], durs: [16]}}, sections: [{name: 'Intro', type: 'intro', loop: 'd'}, {name: 'Verse 1', type: 'verse', loop: 'v', times: 2}, {name: 'Pre-chorus', type: 'pre', loop: 'w'}, {name: 'Pre-chorus', type: 'pre', loop: 'v'}, {name: 'Chorus', type: 'chorus', loop: 'v'}, {name: 'Verse 2', type: 'verse', loop: 'v', times: 2}, {name: 'Pre-chorus', type: 'pre', loop: 'w'}, {name: 'Pre-chorus', type: 'pre', loop: 'v'}, {name: 'Chorus', type: 'chorus', loop: 'v'}, {name: 'Post-chorus', type: 'post', loop: 'v'}]},
    sections: [{ name: 'Verse', chords: [0, 5, 1, 4, 0, 5, 1, 4] }, { name: 'Chorus', chords: [0, 5, 1, 4, 0, 5, 1, 4] }] },
  { id: 'made-for', title: 'What Was I Made For?', artist: 'Billie Eilish', key: 0, bpm: 78, meter: 4, beat: 4, phrases: [8], // C major; chord lengths: check by ear
    form: {intro: {chords: [0, 2, 3, 0, 2, 3], durs: [4, 2, 2, 4, 2, 2]}, loops: {l: {chords: [0, 2, 3], durs: [4, 2, 2]}, verse: {chords: [0, 2, 3, 0, 2, 3, 0, 2, 3, 5, 2, 3], durs: [4, 2, 2, 4, 2, 2, 4, 2, 2, 4, 2, 2]}, chorus: {chords: [1, 4, 0, 2, 3, 0, 2, 3, 0, 2, 3, 0, 2, 3, 5, 2, 3], durs: [4, 4, 4, 2, 2, 4, 2, 2, 4, 2, 2, 4, 2, 2, 4, 2, 2]}, last: {chords: [0, 2, 3, 0, 2, 3, 0, 2, 3, 5, 2, 3, 1, 4], durs: [4, 2, 2, 4, 2, 2, 4, 2, 2, 4, 2, 2, 4, 4]}}, sections: [{name: 'Verse 1', type: 'verse', loop: 'verse'}, {name: 'Verse 2', type: 'verse', loop: 'verse'}, {name: 'Chorus', type: 'chorus', loop: 'chorus'}, {name: 'Post-chorus', type: 'post', loop: 'l', times: 2}, {name: 'Verse 3', type: 'verse', loop: 'verse'}, {name: 'Chorus', type: 'chorus', loop: 'chorus'}, {name: 'Verse 4', type: 'verse', loop: 'last'}]},
    sections: [{ name: 'Verse', chords: [0, 2, 3, 0, 2, 3, 0, 2, 3] }, { name: 'Verse ending', chords: [5, 2, 3, 2, 1, 4] }] },
  { id: 'ocean-eyes', title: 'ocean eyes', artist: 'Billie Eilish', key: 7, bpm: 145, meter: 4, beat: 4, phrases: [16], // G major; chord lengths: check by ear
    form: {intro: {chords: [3, 4, 5, 3, 4, 5, 3, 4, 5, 0, 3], durs: [2, 2, 4, 2, 2, 4, 2, 2, 4, 4, 4]}, loops: {verse: {chords: [3, 4, 5, 3, 4, 5, 3, 4, 5, 0, 3, 3, 4, 5, 3, 4, 5, 3, 4, 5, 0, 3, 0, 3], durs: [2, 2, 4, 2, 2, 4, 2, 2, 4, 4, 4, 2, 2, 4, 2, 2, 4, 2, 2, 4, 4, 4, 4, 4]}, chorus: {chords: [3, 4, 5, 3, 4, 5, 3, 4, 5, 0, 3, 3, 4, 5, 3, 4, 5, 3, 4, 5, 0, 3, 0, 3], durs: [2, 2, 4, 2, 2, 4, 2, 2, 4, 4, 4, 2, 2, 4, 2, 2, 4, 2, 2, 4, 4, 4, 4, 4]}, inst: {chords: [3, 4, 5, 3, 4, 5, 3, 4, 5, 0, 3, 3, 4, 5, 3, 4, 5, 3, 4, 5, 0, 3, 0, 3], durs: [2, 2, 4, 2, 2, 4, 2, 2, 4, 4, 4, 2, 2, 4, 2, 2, 4, 2, 2, 4, 4, 4, 4, 4]}}, sections: [{name: 'Verse 1', type: 'verse', loop: 'verse'}, {name: 'Chorus', type: 'chorus', loop: 'chorus'}, {name: 'Verse 2', type: 'verse', loop: 'verse'}, {name: 'Chorus', type: 'chorus', loop: 'chorus'}, {name: 'Instrumental', type: 'instrumental', loop: 'inst'}, {name: 'Chorus', type: 'chorus', loop: 'chorus'}]},
    sections: [{ name: 'Verse', chords: [3, 4, 5, 3, 4, 5, 3, 4, 5, 0, 3] }, { name: 'Chorus', chords: [3, 4, 5, 3, 4, 5, 3, 4, 5, 0, 3] }] },
  { id: 'lovely', title: 'lovely', artist: 'Billie Eilish & Khalid', key: 16, bpm: 58, meter: 4, beat: 4, phrases: [4], // E minor: C for a bar, then Em and Bm share a bar (checked against published chord sheets)
    form: {intro: {chords: [0, 4, 0, 3, 4, 0, 3], durs: [8, 4, 2, 2, 4, 2, 2]}, loops: {v: {chords: [4, 0, 3], durs: [4, 2, 2]}}, sections: [{name: 'Verse 1', type: 'verse', loop: 'v', times: 2, lines: 4}, {name: 'Pre-chorus', type: 'pre', loop: 'v', times: 4, lines: 4}, {name: 'Chorus', type: 'chorus', loop: 'v', times: 2, lines: 4}, {name: 'Verse 2', type: 'verse', loop: 'v', times: 2, lines: 4}, {name: 'Pre-chorus', type: 'pre', loop: 'v', times: 4, lines: 4}, {name: 'Chorus', type: 'chorus', loop: 'v', times: 2, lines: 4}, {name: 'Outro', type: 'outro', loop: 'v', times: 4, lines: 4}]},
    sections: [{ name: 'Verse', chords: [4, 0, 3, 4, 0, 3], durs: [4, 2, 2, 4, 2, 2] }, { name: 'Chorus', chords: [4, 0, 3, 4, 0, 3], durs: [4, 2, 2, 4, 2, 2] }] },
  { id: 'let-it-be', title: 'Let It Be', artist: 'The Beatles', key: 0, bpm: 72, meter: 4, beat: 2, phrases: [8], // C major, two chords a bar
    form: {intro: {chords: [0, 4, 5, 3, 0, 4, 3, 0], durs: [2, 2, 2, 2, 2, 2, 2, 2]}, loops: {vh: {chords: [0, 4, 5, 3, 0, 4, 3, 0], durs: [2, 2, 2, 2, 2, 2, 2, 2]}, ch: {chords: [5, 4, 3, 0, 0, 4, 3, 0], durs: [2, 2, 2, 2, 2, 2, 2, 2]}}, sections: [{name: 'Verse 1', type: 'verse', loop: 'vh', times: 2}, {name: 'Chorus', type: 'chorus', loop: 'ch', times: 2}, {name: 'Verse 2', type: 'verse', loop: 'vh', times: 2}, {name: 'Chorus', type: 'chorus', loop: 'ch', times: 2}, {name: 'Instrumental', type: 'instrumental', loop: 'vh', times: 3}, {name: 'Chorus', type: 'chorus', loop: 'ch', times: 2}, {name: 'Verse 3', type: 'verse', loop: 'vh', times: 2}, {name: 'Chorus', type: 'chorus', loop: 'ch', times: 2}]},
    sections: [{ name: 'Verse', chords: [0, 4, 5, 3, 0, 4, 3, 0] }, { name: 'Chorus', chords: [5, 4, 3, 0, 0, 4, 3, 0] }] },
  { id: 'someone-like-you', title: 'Someone Like You', artist: 'Adele', key: 9, bpm: 67, meter: 4, beat: 4, phrases: [8], // A major: A E F#m D, a bar each
    form: {intro: {chords: [0, 4, 5, 3], durs: [4, 4, 4, 4]}, loops: {vl: {chords: [0, 4, 5, 3], durs: [4, 4, 4, 4]}, pre: {chords: [4, 5, 3, 4, 5, 3], durs: [4, 4, 8, 4, 4, 8]}, ch: {chords: [0, 4, 5, 3], durs: [2, 2, 2, 2]}, br: {chords: [4, 5, 3, 4, 5, 3, 1, 2, 3], durs: [4, 4, 4, 4, 4, 4, 2, 2, 4]}}, sections: [{name: 'Verse 1', type: 'verse', loop: 'vl', times: 3}, {name: 'Pre-chorus', type: 'pre', loop: 'pre'}, {name: 'Chorus', type: 'chorus', loop: 'ch', times: 4}, {name: 'Verse 2', type: 'verse', loop: 'vl', times: 2}, {name: 'Pre-chorus', type: 'pre', loop: 'pre'}, {name: 'Chorus', type: 'chorus', loop: 'ch', times: 4}, {name: 'Bridge', type: 'bridge', loop: 'br'}, {name: 'Chorus', type: 'chorus', loop: 'ch', times: 4}, {name: 'Chorus', type: 'chorus', loop: 'ch', times: 4}]},
    sections: [{ name: 'Verse', chords: [0, 4, 5, 3, 0, 4, 5, 3] }] },
  { id: 'stand-by-me', title: 'Stand by Me', artist: 'Ben E. King', key: 9, bpm: 118, meter: 4, beat: 4, phrases: [8, 8, 16], // A major: A A F#m F#m D E A A
    form: {intro: {chords: [0, 5, 3, 4, 0], durs: [8, 8, 4, 4, 8]}, loops: {s: {chords: [0, 5, 3, 4, 0], durs: [8, 8, 4, 4, 8]}}, sections: [{name: 'Verse 1', type: 'verse', loop: 's', times: 2}, {name: 'Chorus', type: 'chorus', loop: 's'}, {name: 'Verse 2', type: 'verse', loop: 's', times: 2}, {name: 'Chorus', type: 'chorus', loop: 's'}, {name: 'Instrumental', type: 'instrumental', loop: 's', times: 2}, {name: 'Chorus', type: 'chorus', loop: 's'}, {name: 'Chorus', type: 'chorus', loop: 's'}]},
    sections: [{ name: 'Verse', chords: [0, 0, 5, 5, 3, 4, 0, 0] }] },
  { id: 'perfect', title: 'Perfect', artist: 'Ed Sheeran', key: 8, bpm: 63, meter: 4, beat: 4, phrases: [8], // A-flat major, 12/8 counted in four
    form: {intro: {chords: [0], durs: [4]}, loops: {v: {chords: [0, 5, 3, 4], durs: [4, 4, 4, 4]}, pre: {chords: [0, 5, 3, 0, 4, 0, 5, 3, 4], durs: [8, 2, 2, 2, 2, 4, 4, 4, 4]}, ch: {chords: [5, 3, 0, 4, 5, 3, 0, 4, 5, 3, 0, 4, 5, 3, 0, 4, 0, 4, 5, 4, 3, 4], durs: [2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 1, 1, 1, 1, 2, 2]}, inter: {chords: [0, 5, 3, 4], durs: [8, 8, 8, 8]}}, sections: [{name: 'Verse 1', type: 'verse', loop: 'v', times: 2}, {name: 'Pre-chorus', type: 'pre', loop: 'pre'}, {name: 'Chorus', type: 'chorus', loop: 'ch'}, {name: 'Verse 2', type: 'verse', loop: 'v', times: 2}, {name: 'Pre-chorus', type: 'pre', loop: 'pre'}, {name: 'Chorus', type: 'chorus', loop: 'ch'}, {name: 'Interlude', type: 'instrumental', loop: 'inter'}, {name: 'Chorus', type: 'chorus', loop: 'ch'}]},
    sections: [{ name: 'Verse', chords: [0, 5, 3, 4, 0, 5, 3, 4] }, { name: 'Chorus', chords: [5, 3, 0, 4, 5, 3, 0, 4] }] },
  { id: 'amazing-grace', title: 'Amazing Grace', artist: 'Traditional, words by John Newton (1779)', key: 7, bpm: 76, meter: 3, beat: 3, // G major, in three
    sections: [{ name: 'Verse 1', chords: [0, 3, 0, 4, 0, 3, 0, 5, 4, 0], durs: [6, 3, 9, 6, 6, 3, 3, 3, 3, 6] }],
    lyrics: 'A[G]mazing grace, how [C]sweet the [G]sound,\nthat saved a wretch like [D]me.\nI [G]once was lost, but [C]now am [G]found,\nwas [Em]blind, but [D]now I [G]see.' },
  { id: 'silent-night', title: 'Silent Night', artist: 'Traditional, words by Joseph Mohr (1818)', key: 0, bpm: 84, meter: 3, beat: 3, // C major, in three
    sections: [{ name: 'Verse 1', chords: [0, 4, 0, 3, 0, 3, 0, 4, 0, 4, 0], durs: [12, 6, 6, 6, 6, 6, 6, 6, 9, 3, 6] }],
    lyrics: '[C]Silent night, holy night,\n[G]All is calm, [C]all is bright,\n[F]Round yon virgin [C]mother and child,\n[F]Holy infant so [C]tender and mild,\n[G]Sleep in heavenly [C]peace,\nsleep in [G]heavenly [C]peace.' },
  { id: 'jingle-bells', title: 'Jingle Bells', artist: 'Traditional, by James Lord Pierpont (1857)', key: 7, bpm: 120, meter: 4, beat: 4, // G major, the chorus
    sections: [{ name: 'Chorus', chords: [0, 3, 0, 4, 0, 3, 0, 4, 0], durs: [16, 4, 4, 8, 16, 4, 4, 4, 4] }],
    lyrics: '[G]Jingle bells, jingle bells, jingle all the way,\n[C]Oh what fun it [G]is to ride in a [D]one-horse open sleigh, hey!\n[G]Jingle bells, jingle bells, jingle all the way,\n[C]Oh what fun it [G]is to ride in a [D]one-horse open [G]sleigh!' }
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

const HEADER_RE = /^\s*(?:\[\s*(intro|verse|chorus|pre-?chorus|post-?chorus|bridge|outro|refrain|hook|interlude|instrumental|solo|tag|ending)\b[^\]]*\]|\(\s*(intro|verse|chorus|pre-?chorus|post-?chorus|bridge|outro|refrain|hook|interlude|instrumental|solo|tag|ending)\b[^)]*\)|(intro|verse|chorus|pre-?chorus|post-?chorus|bridge|outro|refrain|hook|interlude|instrumental|solo|tag|ending)(?:\s*\d+)?(?:\s*x\s*\d+)?\s*:?)\s*$/i;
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

const isHeader = (line) => HEADER_RE.test(line);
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
    if (isHeader(line)) continue;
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

// ---------- Words only ----------
// Plain lyrics, with no chords: sections come from blank lines and headers
// like [Chorus] (a section that repeats word for word is a chorus too). Each
// line gets its phrase from the song's timing map, the chords follow the song,
// and the chord letters land on the word sung when each chord starts.


export function hasChords(text) {
  return parseLyrics(text).some((pieces) => pieces.some((p) => p.chord));
}

function headerType(name) {
  const n = name.toLowerCase();
  if (/pre/.test(n)) return 'pre';
  if (/post/.test(n)) return 'post';
  if (/chorus|refrain|hook/.test(n)) return 'chorus';
  if (/bridge/.test(n)) return 'bridge';
  if (/intro/.test(n)) return 'intro';
  if (/outro|ending|tag/.test(n)) return 'outro';
  if (/interlude|instrumental|solo/.test(n)) return 'instrumental';
  return 'verse';
}

export function plainStanzas(text) {
  const out = [];
  let cur = null, nextType = null;
  for (const raw of String(text || '').replace(/\r/g, '').split('\n')) {
    const line = raw.trim();
    if (!line) { if (cur) { out.push(cur); cur = null; } continue; }
    const h = HEADER_RE.exec(line);
    if (h) { const name = h[1] || h[2] || h[3]; if (cur) { out.push(cur); cur = null; } nextType = headerType(name); continue; }
    if (/^\[[^\]]*\]$/.test(line)) continue; // other [notes]
    if (!cur) { cur = { type: nextType, typed: !!nextType, lines: [] }; nextType = null; }
    cur.lines.push(line.replace(/\[[^\]]*\]/g, '').replace(/\s+/g, ' ').trim());
  }
  if (cur) out.push(cur);
  const seen = new Map();
  out.forEach((st) => { const k = st.lines.join('\n').toLowerCase(); seen.set(k, (seen.get(k) || 0) + 1); });
  out.forEach((st) => { if (!st.type) st.type = seen.get(st.lines.join('\n').toLowerCase()) > 1 ? 'chorus' : 'verse'; });
  return out.filter((st) => st.lines.length);
}

const sectionFor = (song, type) => (type === 'chorus' && song.sections.find((x) => /chorus/i.test(x.name))) || song.sections[0];

// sync: optional array of line start times (beats) tapped by the player.
// With a song map (form) whose line count matches the paste, each line takes
// its part's length; otherwise lines follow the stanzas and the phrase map.
function pushChords(segs, pattern, from, to, sectionIdx, name) {
  let c = from, i = 0;
  while (c < to - 1e-9) {
    const deg = pattern.chords[i % pattern.chords.length];
    const len = Math.min(pattern.durs ? pattern.durs[i % pattern.chords.length] : pattern.beat, to - c);
    const last = segs[segs.length - 1];
    if (last && last.deg === deg && Math.abs(last.end - c) < 1e-9 && last.name === name) last.end += len;
    else segs.push({ deg, start: c, end: c + len, section: sectionIdx, name });
    c += len; i++;
  }
}
export function formSections(song) {
  const f = song.form;
  const total = (d) => d.reduce((x, y) => x + y, 0);
  return f.sections.map((x) => ({ ...x, beats: total(f.loops[x.loop].durs) * (x.times || 1) }));
}
export function formTimeline(song) {
  const f = song.form, segs = [];
  let t = 0;
  if (f.intro) { const len = f.intro.durs.reduce((x, y) => x + y, 0); pushChords(segs, f.intro, 0, len, 0, 'Intro'); t = len; }
  formSections(song).forEach((x) => { pushChords(segs, f.loops[x.loop], t, t + x.beats, 0, x.name); t += x.beats; });
  return { segs, length: t };
}

export function alignPlain(text, song, sync = null) {
  const stanzas = plainStanzas(text);
  const phrases = song.phrases || [song.meter * 2];
  const segs = [], lineSpans = [];
  const allLines = stanzas.flatMap((st) => st.lines);
  const sum = (arr) => arr.reduce((x, y) => x + y, 0);
  const form = song.form;
  let t = 0, map = null;
  // Lines share their section's time by length (ad-libs in brackets count less).
  const weight = (line) => line.replace(/\([^)]*\)/g, '').trim().length + 8;
  const spread = (lines, a, b) => {
    const w = lines.map(weight), tot = sum(w) || 1;
    let acc = 0;
    lines.forEach((text, i) => { const s0 = a + (b - a) * acc / tot; acc += w[i]; lineSpans.push({ text, start: s0, end: a + (b - a) * acc / tot }); });
  };
  if (form) {
    // The song map knows how long each section lasts. Stanzas go to sections:
    // by line count when it matches exactly, one stanza per sung section when
    // the counts match, by their headers otherwise; one block spreads over the
    // whole song. Intro and instrumental sections stay without words.
    if (form.intro) { const len = sum(form.intro.durs); pushChords(segs, form.intro, 0, len, 0, 'Intro'); t = len; }
    const secs = formSections(song);
    const sung = secs.map((x, i) => i).filter((i) => secs[i].type !== 'instrumental');
    const assign = new Map();
    if (sung.every((i) => secs[i].lines) && sum(sung.map((i) => secs[i].lines)) === allLines.length) {
      let k = 0;
      sung.forEach((i) => { assign.set(i, allLines.slice(k, k + secs[i].lines)); k += secs[i].lines; });
      map = 'lines';
    } else if (stanzas.length > 1 && stanzas.length === sung.length) {
      sung.forEach((i, k) => assign.set(i, stanzas[k].lines));
      map = 'sections';
    } else if (stanzas.some((st) => st.typed)) {
      let from = 0;
      stanzas.forEach((st) => {
        let i = sung.find((j) => j >= from && !assign.has(j) && secs[j].type === (st.type || 'verse'));
        if (i === undefined) i = sung.find((j) => j >= from && !assign.has(j));
        if (i === undefined) { const proto = secs.find((x) => x.type === st.type) || secs[sung[0]]; secs.push({ ...proto }); i = secs.length - 1; sung.push(i); }
        assign.set(i, st.lines);
        from = i + 1;
      });
      map = 'headers';
    } else {
      map = 'block';
    }
    const t0 = t;
    secs.forEach((x, i) => {
      pushChords(segs, form.loops[x.loop], t, t + x.beats, 0, x.name);
      if (assign.has(i)) spread(assign.get(i), t, t + x.beats);
      t += x.beats;
    });
    if (map === 'block') {
      // every line over all the sung sections, skipping instrumental ones
      const sungBeats = sum(sung.map((i) => secs[i].beats));
      const toReal = (x) => {
        let c = t0;
        for (const sx of secs) {
          if (sx.type === 'instrumental') { c += sx.beats; continue; }
          if (x <= sx.beats + 1e-9) return c + x;
          x -= sx.beats; c += sx.beats;
        }
        return c;
      };
      const w = allLines.map(weight), tot = sum(w) || 1;
      let acc = 0;
      allLines.forEach((text, k) => {
        const a = acc / tot * sungBeats; acc += w[k];
        const b = acc / tot * sungBeats;
        lineSpans.push({ text, start: toReal(a), end: toReal(b - 1e-6) });
      });
    }
  } else {
    stanzas.forEach((st) => {
      const sec = sectionFor(song, st.type);
      const start = t;
      let pi = 0; // each section starts its phrasing again
      st.lines.forEach((text) => { const len = phrases[pi++ % phrases.length]; lineSpans.push({ text, start: t, end: t + len }); t += len; });
      pushChords(segs, { chords: sec.chords, durs: sec.durs, beat: song.beat }, start, t, song.sections.indexOf(sec), sec.name);
    });
  }
  let length = t;
  if (sync && sync.length === lineSpans.length) {
    lineSpans.forEach((l, i) => { l.start = sync[i]; l.end = i + 1 < sync.length ? sync[i + 1] : sync[i] + phrases[0]; });
    length = Math.max(length, Math.ceil(lineSpans[lineSpans.length - 1].end));
    if (segs.length && segs[segs.length - 1].end < length) segs[segs.length - 1].end = length;
  }
  const segAt = (x) => segs.find((g) => x >= g.start && x < g.end);
  const lines = lineSpans.map((l) => {
    const words = l.text.match(/\S+\s*/g) || [];
    const span = (l.end - l.start) * 0.9; // the last bit of a line is usually a held note
    const total = words.reduce((a, w) => a + w.trim().length, 0) || 1;
    let acc = 0;
    const tokens = words.map((w) => {
      const s0 = l.start + span * acc / total;
      acc += w.trim().length;
      return { text: w, start: s0, end: l.start + span * acc / total, chord: null };
    });
    if (tokens.length) tokens[tokens.length - 1].end = l.end;
    return { tokens, start: l.start, end: l.end };
  }).filter((l) => l.tokens.length);
  // Chord letters: each chord change goes on the word being sung when it
  // starts (or the next free word), in the line where it happens.
  segs.forEach((g) => {
    const l = lines.find((x) => g.start >= x.start - 0.01 && g.start < x.end);
    if (!l) return;
    let i = l.tokens.findIndex((tk) => g.start >= tk.start - 0.01 && g.start < tk.end);
    if (i < 0) i = l.tokens.findIndex((tk) => tk.start >= g.start);
    while (i >= 0 && i < l.tokens.length && l.tokens[i].chord !== null) i++;
    if (i >= 0 && i < l.tokens.length && l.tokens[i].start < g.end) l.tokens[i].chord = g.deg;
  });
  return { lines, segs, length, sections: stanzas.length, lineCount: lineSpans.length, map };
}
