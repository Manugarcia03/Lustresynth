// Run with: node tests/logic.test.mjs
import assert from 'node:assert/strict';
import { fingersUp, classifyChord, Stabilizer, assignHands, rightControls } from '../src/gesture.js';
import { chordPcs, chordName, voiceLead, KEYS } from '../src/music.js';

// Builds 21 MediaPipe-style points for a hand. up = [thumb, index, middle, ring, little].
function makeHand(up, { cx = 0.3, cy = 0.75, s = 0.12, mirror = false } = {}) {
  const pts = [];
  const m = mirror ? -1 : 1;
  const put = (x, y) => pts.push({ x: cx + x * s * m, y: cy + y * s, z: 0 });
  put(0, 0);
  const fingers = [
    { base: [-0.32, -0.22], dir: [-0.62, -0.78], len: [0.32, 0.27, 0.22], thumb: true },
    { base: [-0.27, -0.92], dir: [-0.04, -1], len: [0.36, 0.26, 0.22] },
    { base: [0, -0.98], dir: [0, -1], len: [0.4, 0.28, 0.24] },
    { base: [0.24, -0.92], dir: [0.04, -1], len: [0.36, 0.26, 0.2] },
    { base: [0.45, -0.8], dir: [0.1, -1], len: [0.28, 0.2, 0.17] }
  ];
  fingers.forEach((f, i) => {
    let [x, y] = f.base;
    put(x, y);
    if (up[i]) f.len.forEach((l) => { x += f.dir[0] * l; y += f.dir[1] * l; put(x, y); });
    else if (f.thumb) [[-0.18, -0.42], [-0.02, -0.56], [0.1, -0.62]].forEach((p) => put(p[0], p[1]));
    else [[0.02, -0.18], [0.03, -0.06], [0.02, 0.06]].forEach((p) => put(f.base[0] + p[0], f.base[1] + p[1]));
  });
  return pts;
}

let passed = 0;
const test = (name, fn) => { fn(); passed++; console.log('ok  ' + name); };

const shapes = [
  ['I, one finger', [0, 1, 0, 0, 0], 0],
  ['ii, two fingers', [0, 1, 1, 0, 0], 1],
  ['iii, three fingers', [0, 1, 1, 1, 0], 2],
  ['IV, four fingers thumb tucked', [0, 1, 1, 1, 1], 3],
  ['V, open hand', [1, 1, 1, 1, 1], 4],
  ['vi, little finger only', [0, 0, 0, 0, 1], 5],
  ['fist mutes', [0, 0, 0, 0, 0], 'mute'],
  ['I with thumb out is still I', [1, 1, 0, 0, 0], 0]
];
for (const [name, up, want] of shapes) {
  for (const mirror of [false, true]) {
    test(name + (mirror ? ' (other hand)' : ''), () => {
      const hand = makeHand(up.map(Boolean), { mirror });
      const got = fingersUp(hand);
      assert.deepEqual(got.slice(1), up.slice(1).map(Boolean), 'fingers ' + JSON.stringify(got));
      assert.equal(classifyChord(got), want);
    });
  }
}

test('in-between shapes keep the last chord', () => {
  assert.equal(classifyChord([false, false, true, true, false]), null);
});

test('stabilizer waits 100 ms before switching', () => {
  const s = new Stabilizer(100);
  assert.equal(s.update(0, 0), null);
  assert.equal(s.update(0, 120), 0);
  assert.equal(s.update(4, 130), 0);
  assert.equal(s.update(4, 200), 0);
  assert.equal(s.update(4, 231), 4);
  assert.equal(s.update(null, 240), 4);
});

test('hands are split by screen side and mirrored', () => {
  const a = makeHand([0, 1, 0, 0, 0], { cx: 0.75 });
  const b = makeHand([1, 1, 1, 1, 1], { cx: 0.25 });
  const { left, right } = assignHands([a, b]);
  assert.ok(left[0].x < 0.5 && right[0].x > 0.5);
  assert.equal(classifyChord(fingersUp(left)), 0);
  const one = assignHands([makeHand([1, 1, 1, 1, 1], { cx: 0.2 })]);
  assert.equal(one.left, null);
  assert.ok(one.right);
});

test('right hand height sets volume, side sets brightness', () => {
  const high = rightControls(makeHand([1, 1, 1, 1, 1], { cx: 0.9, cy: 0.35 }));
  const low = rightControls(makeHand([1, 1, 1, 1, 1], { cx: 0.55, cy: 0.95 }));
  assert.ok(high.volume > low.volume);
  assert.ok(high.brightness > low.brightness);
  assert.ok(high.volume <= 1 && low.volume >= 0);
});

test('chords in C major, G major, A minor and E minor', () => {
  assert.deepEqual([0, 1, 2, 3, 4, 5].map((d) => chordName(0, d)), ['C', 'Dm', 'Em', 'F', 'G', 'Am']);
  assert.deepEqual([0, 1, 2, 3, 4, 5].map((d) => chordName(7, d)), ['G', 'Am', 'Bm', 'C', 'D', 'Em']);
  assert.deepEqual(chordPcs(0, 5), [9, 0, 4]);
  assert.equal(KEYS.length, 24);
  const aMinor = KEYS.findIndex((k) => k.name === 'A minor');
  assert.deepEqual([0, 1, 2, 3, 4, 5].map((d) => chordName(aMinor, d)), ['Am', 'C', 'Dm', 'Em', 'F', 'G']);
  const eMinor = KEYS.findIndex((k) => k.name === 'E minor');
  assert.deepEqual([0, 1, 2, 3, 4, 5].map((d) => chordName(eMinor, d)), ['Em', 'G', 'Am', 'Bm', 'C', 'D']);
});

test('voice leading moves notes as little as possible', () => {
  const c = voiceLead(chordPcs(0, 0), null);
  const f = voiceLead(chordPcs(0, 3), c);
  const moved = c.reduce((s, n, i) => s + Math.abs(n - f[i]), 0);
  assert.ok(moved <= 4, 'C to F moved ' + moved + ' semitones: ' + c + ' -> ' + f);
  for (const v of [c, f]) assert.ok(v[2] - v[0] <= 12 && v[0] >= 52 && v[2] <= 79);
});

console.log(`\n${passed} checks passed`);

// ---------- Song mode ----------
const { SONGS, songSteps, advance } = await import('../src/songs.js');
test('every song uses only the six shapes and a real key', () => {
  for (const s of SONGS) {
    assert.ok(KEYS[s.key], s.title + ' key');
    for (const sec of s.sections) for (const d of sec.chords) assert.ok(Number.isInteger(d) && d >= 0 && d <= 5, s.title);
  }
});
test('song steps merge a chord held across bars', () => {
  const steps = songSteps(SONGS.find((s) => s.id === 'stand-by-me'));
  assert.deepEqual(steps.map((x) => x.deg), [0, 5, 3, 4, 0]);
});
test('song advances only on the expected chord and loops', () => {
  const steps = songSteps(SONGS.find((s) => s.id === 'birds'));
  assert.equal(advance(steps, 0, 5), 0);
  assert.equal(advance(steps, 0, 0), 1);
  assert.equal(advance(steps, steps.length - 1, steps[steps.length - 1].deg), 0);
});
test('Birds of a Feather reads D Bm Em A in D major', () => {
  const s = SONGS.find((x) => x.id === 'birds');
  assert.deepEqual(s.sections[0].chords.slice(0, 4).map((d) => chordName(s.key, d)), ['D', 'Bm', 'Em', 'A']);
});
test('lovely reads C Em Bm in E minor', () => {
  const s = SONGS.find((x) => x.id === 'lovely');
  assert.deepEqual(s.sections[0].chords.slice(0, 3).map((d) => chordName(s.key, d)), ['C', 'Em', 'Bm']);
});
test('chord names are spelled for the key', () => {
  const name = (key, d) => chordName(KEYS.findIndex((k) => k.name === key), d);
  assert.equal(name('E major', 2), 'G♯m');
  assert.equal(name('A♭ major', 3), 'D♭');
  assert.equal(name('F major', 3), 'B♭');
  assert.equal(name('E minor', 3), 'Bm');
});
console.log(passed + ' checks passed (with song mode)');

// ---------- Timing and lyrics ----------
const { songTimeline, parseLyrics, alignLyrics, chordDegree } = await import('../src/songs.js');
test('every song has a tempo, a meter and chord lengths that fill whole bars', () => {
  for (const s of SONGS) {
    assert.ok(s.bpm > 30 && s.bpm < 220 && s.meter >= 2, s.title + ' timing');
    const tl = songTimeline(s);
    assert.equal(tl.length % s.meter, 0, s.title + ' fills whole bars');
    for (const sec of s.sections) if (sec.durs) assert.equal(sec.durs.length, sec.chords.length, s.title + ' durs');
  }
});
test('the timeline merges a held chord into one segment', () => {
  const tl = songTimeline(SONGS.find((s) => s.id === 'stand-by-me'));
  assert.deepEqual(tl.segs.map((x) => [x.deg, x.end - x.start]), [[0, 8], [5, 8], [3, 4], [4, 4], [0, 8]]);
});
test('chord names map to the six shapes in any key', () => {
  assert.equal(chordDegree('F#m', 9), 5);
  assert.equal(chordDegree('Bm', 16), 3);
  assert.equal(chordDegree('G7', 7), 0);
  assert.equal(chordDegree('C/G', 7), 3);
  assert.equal(chordDegree('Bb', 7), null);
});
test('Amazing Grace lyrics line up with every chord change', () => {
  const ag = SONGS.find((s) => s.id === 'amazing-grace');
  const a = alignLyrics(parseLyrics(ag.lyrics), ag);
  assert.equal(a.markers, 10);
  assert.equal(a.matched, 10);
  assert.equal(a.mismatch, null);
  assert.equal(a.length, 48);
  const first = a.lines[0].tokens;
  assert.equal(first[0].text, 'A');
  assert.equal(first[0].start, -1);
  assert.equal(first.find((t) => t.text.startsWith('sweet')).start, 6);
});
test('chords written above the words are read too, and headers skipped', () => {
  const lines = parseLyrics('[Verse 1]\n G              C        G\nAmazing grace, how sweet the sound\nChorus:\n');
  assert.equal(lines.length, 1);
  assert.deepEqual(lines[0].map((p) => p.chord), ['G', 'C', 'G']);
  assert.equal(lines[0].map((p) => p.text).join(''), 'Amazing grace, how sweet the sound');
});
test('a chord that does not match the song is reported with its line', () => {
  const ag = SONGS.find((s) => s.id === 'amazing-grace');
  const a = alignLyrics(parseLyrics('[G]Amazing grace\n[Am]how sweet'), ag);
  assert.deepEqual(a.mismatch, { line: 2, expected: 3, found: 'Am' });
});
test('lyrics longer than the song loop the song', () => {
  const s = SONGS.find((x) => x.id === 'someone-like-you');
  const text = Array(3).fill('[A]one [E]two [F#m]three [D]four').join('\n');
  const a = alignLyrics(parseLyrics(text), s);
  assert.equal(a.markers, 12);
  assert.equal(a.length, songTimeline(s).length * 2);
});
console.log(passed + ' checks passed (with timing and lyrics)');

// ---------- Words only ----------
const { alignPlain, plainStanzas, hasChords } = await import('../src/songs.js');
globalThis.__songs = await import('../src/songs.js');
test('plain lyrics split into sections; a repeated one is a chorus', () => {
  const st = plainStanzas('[Verse 1]\nline a\nline b\n\nhook one\nhook two\n\nline c\n\nhook one\nhook two');
  assert.deepEqual(st.map((x) => [x.type, x.lines.length]), [['verse', 2], ['chorus', 2], ['verse', 1], ['chorus', 2]]);
  assert.equal(hasChords('line a\nline b'), false);
  assert.equal(hasChords('[G]line a'), true);
});
test('words only: each line takes its phrase and the chords land on words', () => {
  const sb = { key: 9, meter: 4, beat: 4, phrases: [8, 8, 16], sections: [{ name: 'Verse', chords: [0, 0, 5, 5, 3, 4, 0, 0] }] }; // a song with no song map
  const a = alignPlain('When the night has come\nAnd the land is dark\nAnd the moon is the only light we see\n\nWhen the night has come', sb);
  assert.deepEqual(a.lines.map((l) => l.start), [0, 8, 16, 32]);
  assert.equal(a.lines[0].tokens[0].chord, 0);
  assert.equal(a.lines[1].tokens[0].chord, 5);
  assert.equal(a.length, 40);
});
test('tapped line times replace the automatic ones', () => {
  const s = SONGS.find((x) => x.id === 'someone-like-you');
  const a = alignPlain('one\ntwo\nthree', s, [1, 10, 17]);
  assert.deepEqual(a.lines.map((l) => l.start), [1, 10, 17]);
});
test('Silent Night and Jingle Bells words match every chord change', () => {
  for (const id of ['silent-night', 'jingle-bells']) {
    const s = SONGS.find((x) => x.id === id);
    const a = alignLyrics(parseLyrics(s.lyrics), s);
    assert.equal(a.mismatch, null, id);
    assert.equal(a.markers, songTimeline(s).segs.length, id);
  }
});
console.log(passed + ' checks passed (with words only)');

test('lovely: 28 pasted lines follow its song map after the intro', () => {
  const s = SONGS.find((x) => x.id === 'lovely');
  const a = alignPlain(Array.from({ length: 28 }, (_, i) => 'line ' + (i + 1) + ' has some words').join('\n'), s);
  assert.equal(a.map, 'lines');
  assert.deepEqual(a.lines.slice(0, 6).map((l) => l.start), [24, 28, 32, 36, 40, 48]); // verse a bar a line, pre-chorus two
  assert.deepEqual(a.lines[1].tokens.filter((t) => t.chord !== null).map((t) => t.chord), [0, 3]); // Em then Bm
  assert.deepEqual(a.lines[4].tokens.filter((t) => t.chord !== null).map((t) => t.chord), [4, 0, 3]); // C Em Bm
});
console.log(passed + ' checks passed (with song maps)');

test('in a song, the wanted chord switches at once and passing shapes are skipped', () => {
  const s = new Stabilizer(100);
  const opts = { fast: [3, 5], slowMs: 260, muteMs: 400 };
  s.update(0, 0, opts); assert.equal(s.update(0, 300, opts), 0);
  assert.equal(s.update(2, 310, opts), 0);   // passing through three fingers
  assert.equal(s.update(1, 400, opts), 0);   // and two
  assert.equal(s.update(5, 450, opts), 5);   // the wanted chord takes over at once
  assert.equal(s.update('mute', 500, opts), 5);
  assert.equal(s.update('mute', 700, opts), 5); // a quick fist doesn't cut the sound
  assert.equal(s.update('mute', 950, opts), 'mute');
});
console.log(passed + ' checks passed (with smooth changes)');

test('every song map fits the song: whole bars, its key\'s shapes, a sensible length', () => {
  const { formTimeline } = globalThis.__songs;
  for (const s of SONGS.filter((x) => x.form)) {
    const tl = formTimeline(s);
    assert.equal(tl.length % s.meter, 0, s.title + ' whole bars');
    for (const g of tl.segs) assert.ok(g.deg >= 0 && g.deg <= 5, s.title);
    const minutes = tl.length / s.bpm;
    assert.ok(minutes > 2 && minutes < 5.5, s.title + ' lasts ' + minutes.toFixed(1) + ' min');
  }
});
test('pasted words find their sections by headers, or spread over the song', () => {
  const s = SONGS.find((x) => x.id === 'stand-by-me');
  const h = alignPlain('[Verse 1]\na b c\nd e f\n\n[Chorus]\ng h i\n\n[Verse 2]\nj k l', s);
  assert.equal(h.map, 'headers');
  assert.equal(h.lines[0].start, 32); // after the intro
  assert.equal(h.lines[2].start, 96); // the chorus, after a 64-beat verse
  const b = alignPlain('one line\ntwo line\nthree line', s);
  assert.equal(b.map, 'block');
  assert.ok(b.lines.every((l) => l.start >= 32));
});
console.log(passed + ' checks passed (with song maps for every song)');
