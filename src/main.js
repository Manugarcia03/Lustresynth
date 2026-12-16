import { KEYS, DEGREES, CHORD_LIGHTS, chordPcs, chordName, numeral, voiceLead, bassNote } from './music.js';
import { fingersUp, classifyChord, Stabilizer, assignHands, rightControls, HandSmoother } from './gesture.js';
import { Engine, SOUND_PRESETS } from './audio.js';
import { Renderer, hexToRgb } from './visuals.js';
import { SONGS, songTimeline, formTimeline, formSections, parseLyrics, alignLyrics, alignPlain, hasChords } from './songs.js';

const $ = (id) => document.getElementById(id);
const video = $('cam');
const renderer = new Renderer($('stage'));
const engine = new Engine();
const stab = new Stabilizer(100);
const smoothL = new HandSmoother();
const smoothR = new HandSmoother();

engine.onNote = (m) => renderer.pluck(m);

const state = {
  keyIdx: 0,
  degree: null,          // 0..5, or null when silent
  voicing: null,
  lastLeftSeen: 0,
  keyboardChord: null,   // set by keys 1-6, cleared when a left hand shows up
  camMode: 'dim',
  visMode: 'mercury',
  volume: 0.7,
  brightness: 0.5,
  colFrom: hexToRgb(CHORD_LIGHTS[0]),
  colTo: hexToRgb(CHORD_LIGHTS[0]),
  colStart: 0
};

// ---------- UI ----------
[['Major', false], ['Minor', true]].forEach(([label, minor]) => {
  const group = document.createElement('optgroup');
  group.label = label;
  KEYS.forEach((k, i) => { if (k.minor === minor) group.appendChild(new Option(k.name, i)); });
  $('key').appendChild(group);
});
SOUND_PRESETS.forEach((p) => $('sound').add(new Option(p.label, p.id)));

// Chord names with ♯ and ♭ set as small raised marks: the serif has no
// accidentals, and the fallback glyph leaves a wide gap ("E ♭").
function setChordText(el, name) {
  el.textContent = '';
  const m = /^([A-G])([♯♭]?)(.*)$/.exec(name);
  if (!m || !m[2]) { el.textContent = name; return; }
  const acc = document.createElement('span');
  acc.className = 'acc';
  acc.textContent = m[2];
  el.append(m[1], acc, m[3]);
}

// Hand glyph: the five fingertip dots of the logo, raised fingers filled.
const SVG_NS = 'http://www.w3.org/2000/svg';
const TIPS = [[5.87, 23.38], [9.05, 14.28], [17, 10.8], [24.95, 14.28], [28.78, 21.75]];
function glyph(fingers) {
  const svg = document.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('viewBox', '0 0 34 30');
  svg.setAttribute('class', 'glyph');
  svg.setAttribute('aria-hidden', 'true');
  TIPS.forEach(([x, y], i) => {
    const c = document.createElementNS(SVG_NS, 'circle');
    c.setAttribute('cx', x); c.setAttribute('cy', y);
    svg.appendChild(c);
  });
  setGlyph(svg, fingers);
  return svg;
}
function setGlyph(svg, fingers) {
  [...svg.children].forEach((c, i) => {
    const up = !!(fingers && fingers[i]);
    c.setAttribute('r', up ? 2.7 : 1.4);
    c.setAttribute('class', up ? 'up' : 'down');
  });
}

function renderRail() {
  $('rail-title').textContent = 'Chords in ' + KEYS[state.keyIdx].name;
  const rail = $('rail');
  rail.innerHTML = '';
  DEGREES.forEach((d, i) => {
    const li = document.createElement('li');
    li.style.setProperty('--c', CHORD_LIGHTS[i]);
    li.title = numeral(state.keyIdx, i) + ': ' + d.hint.toLowerCase();
    if (state.degree === i) li.classList.add('on');
    const name = document.createElement('span'); name.className = 'name'; setChordText(name, chordName(state.keyIdx, i));
    li.append(glyph(d.fingers), name);
    rail.appendChild(li);
  });
}

function renderChord() {
  const nameEl = $('chord-name');
  if (state.degree === null) {
    nameEl.innerHTML = '&nbsp;';
    // With the hand in view, the finger readout below says why there is no chord (fist or unknown shape),
    // so this line only speaks when the hand is missing.
    $('chord-meta').textContent = 'Show your left hand to play';
    $('chord-meta').hidden = state.leftInView;
  } else {
    setChordText(nameEl, chordName(state.keyIdx, state.degree));
    $('chord-meta').hidden = true;
    nameEl.style.setProperty('--c', CHORD_LIGHTS[state.degree]);
    document.body.style.setProperty('--chord', CHORD_LIGHTS[state.degree]);
    if (chromeName()) {
      nameEl.classList.remove('wave');
      void nameEl.offsetWidth;
      nameEl.classList.add('wave');
    } else {
      nameEl.classList.add('pop');
      requestAnimationFrame(() => requestAnimationFrame(() => nameEl.classList.remove('pop')));
    }
  }
  document.querySelectorAll('#rail li').forEach((li, i) => li.classList.toggle('on', i === state.degree));
}

$('key').addEventListener('change', (e) => {
  let k = Number(e.target.value);
  // A song keeps its major or minor: picking the other kind keeps the tonic.
  if (song.current && (k >= 12) !== (song.current.key >= 12)) {
    k = (song.current.key >= 12 ? 12 : 0) + KEYS[k].pc;
    e.target.value = String(k);
  }
  state.keyIdx = k;
  state.voicing = null;
  if (state.degree !== null) setChord(state.degree, true);
  renderRail();
  renderSong();
  if (state.degree !== null) setChord(state.degree, true);
});
$('sound').addEventListener('change', (e) => engine.setPreset(e.target.value));

// ---------- Chords ----------
function currentRgb(now) {
  const a = Math.min(1, (now - state.colStart) / 600);
  const e = a * a * (3 - 2 * a);
  return state.colFrom.map((c, i) => Math.round(c + (state.colTo[i] - c) * e));
}

function setChord(deg, force = false) {
  if (deg === state.degree && !force) return;
  const now = performance.now();
  if (deg === null) {
    state.degree = null;
    engine.stop();
    renderer.setNotes([]);
    renderChord();
    return;
  }
  state.colFrom = currentRgb(now);
  state.colTo = hexToRgb(CHORD_LIGHTS[deg]);
  state.colStart = now;
  const pcs = chordPcs(state.keyIdx, deg);
  state.voicing = voiceLead(pcs, state.voicing);
  engine.playChord([bassNote(pcs), ...state.voicing]);
  renderer.setNotes([bassNote(pcs), ...state.voicing]);
  const changed = deg !== state.degree;
  state.degree = deg;
  // Moving to a song's first chord starts it (holding it from before doesn't).
  if (changed && song.current && song.status === 'ready' && deg === song.play.segs[0].deg) { song.status = 'running'; renderSong(); }
  renderChord();
}

window.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    if (!$('speed-menu').hidden) { toggleSpeedMenu(false); $('speed-btn').focus(); }
    else if (song.sync) stopSync('');
    else if (!$('lyrics').hidden) closeLyrics();
    else if (!$('songs').hidden) closeSongs();
    else if (song.chart) toggleChart(false);
    return;
  }
  const typing = ['SELECT', 'INPUT', 'TEXTAREA'].includes(e.target.tagName);
  if (typing || !$('songs').hidden || !$('lyrics').hidden) return;
  if (e.code === 'Space' && song.sync) { e.preventDefault(); tapLine(); return; }
  if (e.code === 'Space' && song.current) { e.preventDefault(); if (e.target.tagName === 'BUTTON') e.target.blur(); playPause(); return; }
  if (e.key >= '1' && e.key <= '6') { state.keyboardChord = Number(e.key) - 1; setChord(state.keyboardChord); }
  else if (e.key === '0') { state.keyboardChord = null; setChord(null); }
  else if (e.key === '[' && song.current) transpose(-1);
  else if (e.key === ']' && song.current) transpose(1);
  else if (e.key === 'c' || e.key === 'C') cycleCamera();
  else if (e.key === 'v' || e.key === 'V') cycleVisuals();
});

const cap = (w) => w.charAt(0).toUpperCase() + w.slice(1);
const CAM_MODES = { off: 0, dim: 0.12, full: 0.85 };
function cycleCamera() {
  const order = ['off', 'dim', 'full'];
  state.camMode = order[(order.indexOf(state.camMode) + 1) % order.length];
  $('cam-val').textContent = cap(state.camMode);
}
$('cam-btn').addEventListener('click', cycleCamera);
// mercury: dust orbits your left hand, one ring per note, chrome chord name (default)
// off: just you, your hands and a plain chord name
function cycleVisuals() {
  const order = ['mercury', 'off'];
  state.visMode = order[(order.indexOf(state.visMode) + 1) % order.length];
  $('vis-val').textContent = cap(state.visMode);
  $('chord-name').classList.toggle('chrome', chromeName());
}
// The chord name is liquid chrome in mercury mode, plain with effects off.
function chromeName() { return state.visMode === 'mercury'; }
$('vis-btn').addEventListener('click', cycleVisuals);

// Live finger readout under the chord name: shows what the camera sees.
function renderLive(up, chosen) {
  setGlyph($('live-glyph'), up);
  $('live').hidden = !up; // no hand: the line above already says so
  $('live-text').textContent = !up ? 'Left hand not in view' : chosen === null ? 'Shape not recognised' : chosen === 'mute' ? 'Muted' : DEGREES[chosen].hint;
}

function renderMeters() {
  const v = Math.round(state.volume * 100), b = Math.round(state.brightness * 100);
  $('vol').textContent = v + '%';
  $('bri').textContent = b + '%';
  $('vol-bar').style.width = v + '%';
  $('bri-bar').style.width = b + '%';
}

// Gear button opens the camera and visuals settings.
$('gear').addEventListener('click', () => {
  const menu = $('view-menu');
  menu.hidden = !menu.hidden;
  $('gear').setAttribute('aria-expanded', String(!menu.hidden));
});
document.addEventListener('click', (e) => {
  if (!e.target.closest('#view-menu') && !e.target.closest('#gear')) { $('view-menu').hidden = true; $('gear').setAttribute('aria-expanded', 'false'); }
  if (!e.target.closest('.speed-wrap') && !$('speed-menu').hidden) toggleSpeedMenu(false);
});

// ---------- Song mode ----------
// Pick a song and the key and tempo follow it. The words (or the chord names,
// when a song has no lyrics yet) sit at the top; one line under the words of
// the chord you're playing drains as its beats pass: when it runs out, change.
// Play along moves at the song's tempo; Practice waits at every change.
const song = {
  current: null, play: null, t: 0, status: 'idle', mode: 'practice', speed: 0.7,
  cheat: true, chart: false, waiting: false, built: { now: -1, next: -1 }
};
const LYRICS_KEY = (id) => 'lustre.lyrics.' + id;
function savedLyrics(id) { try { return localStorage.getItem(LYRICS_KEY(id)); } catch (e) { return null; } }
function lyricsFor(s) { return (s && (savedLyrics(s.id) ?? s.lyrics)) || null; }
// Tapped line times for pasted words, kept with a fingerprint of the words.
const SYNC_KEY = (id) => 'lustre.sync.' + id;
function fingerprint(text) { let h = 5381; for (let i = 0; i < text.length; i++) h = (h * 33 + text.charCodeAt(i)) | 0; return String(h); }
function savedSync(id, text) {
  try { const v = JSON.parse(localStorage.getItem(SYNC_KEY(id)) || 'null'); return v && v.h === fingerprint(text) ? v.starts : null; } catch (e) { return null; }
}
function storeSync(id, text, starts) {
  try { if (starts) localStorage.setItem(SYNC_KEY(id), JSON.stringify({ h: fingerprint(text), starts })); else localStorage.removeItem(SYNC_KEY(id)); } catch (e) { /* keep for this visit */ }
}
const countIn = () => song.current.meter;

// The song as timed lines: words when there are lyrics, chord names otherwise.
function buildPlay() {
  const s = song.current;
  song.base = songTimeline(s);
  const text = lyricsFor(s);
  if (text && hasChords(text)) {
    const a = alignLyrics(parseLyrics(text), s, s.key);
    if (a.markers > 0) { song.play = { segs: a.segs, length: a.length, lines: a.lines, words: true }; addGapLines(song.play, s.meter); return; }
  } else if (text && text.trim()) {
    const a = alignPlain(text, s, song.syncDraft ? null : savedSync(s.id, text));
    if (a.lines.length) { song.play = { segs: a.segs, length: a.length, lines: a.lines, words: true, plain: true }; addGapLines(song.play, s.meter); return; }
  }
  // No words: the chord names, in lines of up to four, each section starting a new line.
  const tl = s.form ? formTimeline(s) : songTimeline(s);
  const lines = [];
  let cur = [];
  const flush = () => { if (cur.length) lines.push({ tokens: cur, start: cur[0].start, end: cur[cur.length - 1].end }); cur = []; };
  tl.segs.forEach((g, i) => {
    if (cur.length === 4 || (i > 0 && g.name !== tl.segs[i - 1].name)) flush();
    cur.push({ start: g.start, end: g.end, chord: g.deg, chordOnly: true });
  });
  flush();
  song.play = { segs: tl.segs, length: tl.length, lines, words: false };
}

// Bars with no words (the intro, instrumental breaks) get their own line of
// chord names, labelled, so it's clear the words haven't started yet.
function addGapLines(play, meter) {
  const out = [];
  let prevEnd = 0;
  play.lines.forEach((l, i) => {
    if (l.start - prevEnd >= meter - 1e-6) {
      const gs = play.segs.filter((g) => g.start >= prevEnd - 1e-6 && g.start < l.start - 1e-6);
      for (let k = 0; k < gs.length; k += 4) {
        const tokens = gs.slice(k, k + 4).map((g) => ({ start: g.start, end: Math.min(g.end, l.start), chord: g.deg, chordOnly: true }));
        out.push({ tokens, start: tokens[0].start, end: tokens[tokens.length - 1].end, label: i === 0 ? 'Intro' : 'Instrumental' });
      }
    }
    out.push(l);
    prevEnd = Math.max(prevEnd, l.end);
  });
  play.lines = out;
}

function selectSong(id, byKeyboard = false) {
  if (song.sync) song.sync = null;
  song.note = '';
  song.current = SONGS.find((x) => x.id === id) || null;
  if (song.current) {
    state.keyIdx = song.current.key;
    $('key').value = String(song.current.key);
    state.voicing = null;
    renderRail();
    if (state.degree !== null) setChord(state.degree, true);
    buildPlay();
    resetSong();
  } else {
    song.play = null;
    song.status = 'idle';
    if (song.chart) toggleChart(false);
  }
  $('song-name').textContent = song.current ? song.current.title : 'Free play';
  closeSongs(byKeyboard);
  renderSong();
}

function resetSong(status = 'ready') {
  song.t = -countIn();
  song.status = status;
  song.waiting = false;
  song.lastBeat = null;
  song.built = { now: -1, next: -1 };
}
function playPause() {
  if (!song.current) return;
  if (song.status === 'running') song.status = 'paused';
  else song.status = 'running';
  renderSong();
}
// Speed: a row of choices under the button, so any speed is two clicks away.
function toggleSpeedMenu(open = $('speed-menu').hidden) {
  $('speed-menu').hidden = !open;
  $('speed-btn').setAttribute('aria-expanded', String(open));
  if (open) {
    const cur = $('speed-menu').querySelector('[aria-checked="true"]');
    if (cur) cur.focus({ focusVisible: false });
  }
}
function setSpeed(v) {
  song.speed = v;
  toggleSpeedMenu(false);
  renderSong();
}
function setMode(mode) {
  song.mode = mode;
  song.waiting = false;
  $('mode-play').setAttribute('aria-checked', String(mode === 'play'));
  $('mode-practice').setAttribute('aria-checked', String(mode === 'practice'));
  $('mode-note').textContent = mode === 'play' ? 'Moves at the song’s tempo. Change when the line under the words runs out.' : 'Waits for you at every chord change, so you can learn the shapes first.';
}

// Sing it higher or lower: same shapes, new key, same major or minor.
function transpose(delta) {
  if (!song.current) return;
  const minor = song.current.key >= 12;
  const pc = (KEYS[state.keyIdx].pc + delta + 12) % 12;
  state.keyIdx = (minor ? 12 : 0) + pc;
  $('key').value = String(state.keyIdx);
  state.voicing = null;
  renderRail();
  if (state.degree !== null) setChord(state.degree, true);
  song.built = { now: -1, next: -1 };
  renderSong();
}
function keyShift() {
  // Semitones from the original key, as the nearest move up or down (-5..+6).
  const d = (KEYS[state.keyIdx].pc - KEYS[song.current.key].pc + 12) % 12;
  return d > 6 ? d - 12 : d;
}
$('key-down').addEventListener('click', () => transpose(-1));
$('key-up').addEventListener('click', () => transpose(1));
$('key-reset').addEventListener('click', () => transpose(-keyShift()));

const segIndexAt = (t) => song.play.segs.findIndex((g) => t >= g.start && t < g.end);
const lineIndexAt = (t) => { let li = 0; song.play.lines.forEach((l, i) => { if (t >= l.start) li = i; }); return li; };

// How quickly a new hand shape takes over. In a song, the chords it wants now
// and next switch at once and other shapes must be held longer, so the shapes
// your hand passes through on the way don't sound. A fist mutes after a beat.
function stabOptions() {
  const opts = { muteMs: 250 };
  if (song.current && song.play && song.status !== 'idle') {
    const t = song.t, segs = song.play.segs;
    const i = t < 0 ? 0 : segIndexAt(t);
    const now = segs[Math.max(0, i)], next = segs[i + 1] || segs[0];
    opts.fast = [now.deg, next.deg];
    opts.slowMs = 260;
    opts.muteMs = 400;
  }
  return opts;
}

// Moves the song clock. Called every frame.
function songTick(dt) {
  if (!song.current || !song.play) return;
  if (song.status !== 'running') return;
  if (song.waiting) {
    const i = song.play.segs.findIndex((g) => g.start >= song.t);
    if (i >= 0 && state.degree === song.play.segs[i].deg) { song.waiting = false; song.t = song.play.segs[i].start; }
    else return;
  }
  let t = song.t + dt * song.current.bpm * song.speed / 60000;
  if (song.mode === 'practice' && !song.sync) {
    for (const g of song.play.segs) {
      if (g.start > 0 && song.t < g.start && t >= g.start && state.degree !== g.deg) { t = g.start - 0.0001; song.waiting = true; break; }
    }
  }
  if (t >= song.play.length) {
    if (song.sync) { stopSync('The song ended before the last line. Try Sync words again.'); return; }
    t = -countIn(); song.built = { now: -1, next: -1 };
  }
  clickBeats(song.t, t);
  song.t = t;
}

// Clicks: every beat of the count-in, then the last beats before each chord
// change (3, 2, 1) and a brighter click on the change itself.
function clickBeats(from, to) {
  const beat = Math.floor(to + 1e-6);
  if (beat === song.lastBeat) return;
  song.lastBeat = beat;
  if (beat < 0) { engine.click(beat === -countIn()); return; }
  const segs = song.play.segs;
  if (beat > 0 && segs.some((x) => x.start === beat)) { engine.click(true); return; }
  const cur = segs.find((x) => beat >= x.start && beat < x.end);
  if (cur && cur.end - beat <= countdownLen(cur)) engine.click(false);
}
const countdownLen = (g) => Math.min(3, g.end - g.start - 1, song.current.meter);

function renderSong() {
  const on = !!song.current;
  document.body.classList.toggle('song-on', on);
  document.body.classList.toggle('song-running', on && song.status === 'running');
  $('song-status').hidden = !on;
  $('prompt').hidden = !on;
  $('chart-btn').hidden = !on;
  $('key-down').hidden = $('key-up').hidden = !on;
  if (!on) { $('cue').hidden = true; return; }
  $('key-reset').hidden = keyShift() === 0;
  $('key-reset').textContent = 'Back to ' + KEYS[song.current.key].name;
  const running = song.status === 'running';
  $('play-btn').setAttribute('aria-label', running ? 'Pause the song' : 'Play the song');
  $('play-icon-pause').style.display = running ? '' : 'none';
  $('play-icon-play').style.display = running ? 'none' : '';
  $('restart-btn').style.visibility = song.status === 'paused' ? '' : 'hidden';
  $('speed-btn').textContent = 'Speed ' + Math.round(song.speed * 100) + '%';
  $('speed-menu').querySelectorAll('[data-speed]').forEach((b) => b.setAttribute('aria-checked', String(Number(b.dataset.speed) === song.speed)));
  $('lyrics-btn').textContent = lyricsFor(song.current) ? 'Lyrics' : 'Add lyrics';
  if (song.chart) renderChart();
}

// The prompt: the line you're on (with its chord letters and the hold line)
// and the next line, words only until its last bar comes round.
function chordLabel(el, deg) { setChordText(el, chordName(state.keyIdx, deg)); }
function buildLine(el, line) {
  el.innerHTML = '';
  if (!line) return;
  line.tokens.forEach((tk) => {
    const s = document.createElement('span');
    s.className = 'tk' + (tk.chordOnly ? ' tk-only' : '');
    const ch = document.createElement('span'); ch.className = 'tk-ch';
    const w = document.createElement('span'); w.className = 'tk-w';
    if (tk.chordOnly) chordLabel(w, tk.chord);
    else { w.textContent = tk.text; if (tk.chord !== null) chordLabel(ch, tk.chord); }
    if (tk.chord !== null && !tk.chordOnly) ch.style.setProperty('--c', CHORD_LIGHTS[tk.chord]);
    const bar = document.createElement('span'); bar.className = 'tk-bar';
    bar.appendChild(document.createElement('i'));
    s.append(ch, w, bar);
    el.appendChild(s);
  });
}

function renderPrompt() {
  if (!song.current || !song.play) return;
  if (song.sync) { renderSyncPrompt(); return; }
  const { lines, segs } = song.play;
  const t = song.t;
  const li = lineIndexAt(t);
  const ni = li + 1 < lines.length ? li + 1 : 0;
  if (song.built.now !== li || song.built.next !== ni || song.built.key !== state.keyIdx) {
    buildLine($('pl-now'), lines[li]);
    buildLine($('pl-next'), ni !== li ? lines[ni] : null);
    song.built = { now: li, next: ni, key: state.keyIdx };
  }
  const line = lines[li];
  const counting = t < 0;
  const si = counting ? 0 : segIndexAt(t);
  const seg = segs[Math.max(0, si)];
  const col = counting ? '#f4f4f6' : CHORD_LIGHTS[seg.deg];
  const inSeg = line.tokens.map((tk) => tk.start >= seg.start && tk.start < seg.end);
  const els = $('pl-now').children;
  // Is the hand on the chord the song needs? (A short grace after each change.)
  const running = song.status === 'running';
  const correct = state.degree === seg.deg;
  const graceOver = !counting && t - seg.start > 0.6;
  const holdCol = counting ? '#f4f4f6' : (correct || !graceOver || !running) ? col : 'rgba(244,244,246,0.3)';
  // The line drains evenly over the part of the chord that falls on this line.
  const nextStart = li + 1 < lines.length ? lines[li + 1].start : song.play.length;
  const winA = counting ? -countIn() : Math.max(seg.start, line.start);
  const winB = counting ? 0 : Math.min(seg.end, nextStart);
  const fLine = Math.max(0, Math.min(1, (t - winA) / Math.max(0.001, winB - winA)));
  const widths = line.tokens.map((tk, i) => (inSeg[i] && els[i] ? els[i].offsetWidth : 0));
  let fillPx = fLine * widths.reduce((a, w) => a + w, 0);
  line.tokens.forEach((tk, i) => {
    const el = els[i];
    if (!el) return;
    const st = t >= tk.end ? 'past' : t >= tk.start ? 'now' : 'future';
    el.dataset.st = st;
    const on = inSeg[i] && song.status !== 'idle';
    el.classList.toggle('held', on);
    if (on) {
      const last = i === line.tokens.length - 1 || !inSeg[i + 1];
      const firstIn = i === 0 || !inSeg[i - 1];
      el.classList.toggle('held-first', firstIn);
      el.classList.toggle('held-last', last);
      el.style.setProperty('--hold', holdCol);
      const f = widths[i] ? fillPx / widths[i] : 0;
      fillPx -= widths[i];
      el.lastChild.firstChild.style.width = (Math.max(0, Math.min(1, f)) * 100).toFixed(1) + '%';
    }
    // A tick beside the chord letter when your hand is on it.
    el.classList.toggle('ok', running && !counting && correct && tk.chord === seg.deg && tk.start === seg.start);
  });
  // Chord letters on the next line fade in during its last bar.
  const next = lines[ni];
  $('pl-next').classList.toggle('show-chords', !!next && ni !== li && t >= (ni > li ? next.start : song.play.length) - song.current.meter);
  // One quiet hint under the words, only when there's something to do.
  const firstName = chordName(state.keyIdx, segs[0].deg);
  let hint = '';
  $('prompt').classList.remove('syncing');
  if (song.status === 'ready') hint = song.note || (state.degree === segs[0].deg || song.cheat ? 'Press Space to start' : 'Play ' + firstName + ' to start, or press Space');
  else if (song.status === 'paused') hint = 'Paused. Press Space to go on';
  else if (line.label) {
    const words = lines.slice(li + 1).find((x) => !x.label && x.start > t);
    const bars = words ? Math.max(1, Math.ceil((words.start - Math.max(t, 0)) / song.current.meter)) : 0;
    hint = line.label + (words ? ': the words start in ' + bars + (bars === 1 ? ' bar' : ' bars') : '');
  }
  if (song.status !== 'ready') song.note = '';
  $('prompt-hint').textContent = hint;
  // Section and progress
  const base = song.base;
  const bt = ((Math.max(0, t) % base.length) + base.length) % base.length;
  const bs = base.segs.find((g) => bt >= g.start && bt < g.end) || base.segs[0];
  $('song-section').textContent = seg.name || song.current.sections[bs.section].name;
  $('song-bar').style.width = Math.round(((t + countIn()) / (song.play.length + countIn())) * 100) + '%';
  // Beside your hand, one instruction at a time:
  //   Next + 3-2-1 dots in the last beats before a change (and the count-in),
  //   Play <chord> when your hand isn't on the chord the song needs,
  //   nothing while you're on the right chord.
  let mode = null, target = seg, left = 0;
  const nextSeg = segs[si + 1] || segs[0];
  if (song.status === 'ready') { mode = 'start'; target = segs[0]; }
  else if (counting && song.status !== 'paused') { mode = 'next'; target = segs[0]; left = Math.ceil(-t - 1e-6); }
  else if (song.waiting) { mode = 'now'; target = segs.find((x) => x.start >= t) || nextSeg; }
  else if (song.status !== 'paused' && seg.end - t <= countdownLen(seg)) { mode = 'next'; target = nextSeg; left = Math.ceil(seg.end - t - 1e-6); }
  else if (!correct && (graceOver || song.status === 'paused')) { mode = 'now'; target = seg; }
  const cue = $('cue');
  cue.hidden = false;
  cue.classList.toggle('show', song.cheat && mode !== null);
  cue.classList.toggle('urgent', mode === 'now');
  const key = mode + ':' + target.deg + ':' + state.keyIdx;
  if (mode !== null && cue.dataset.key !== key) { // keep the last words while it fades out
    cue.dataset.key = key;
    $('cue-label').textContent = mode === 'next' ? (counting ? 'Get ready' : 'Next') : mode === 'start' ? 'Start with' : 'Play';
    cue.style.setProperty('--next', CHORD_LIGHTS[target.deg]);
    setGlyph($('cue-glyph'), DEGREES[target.deg].fingers);
    setChordText($('cue-name'), chordName(state.keyIdx, target.deg));
    $('cue-hint').textContent = DEGREES[target.deg].hint;
  }
  const dots = $('cue-beats').children;
  const total = mode === 'next' ? (counting ? countIn() : countdownLen(seg)) : 0;
  [...dots].forEach((d, i) => { d.hidden = i >= total; d.classList.toggle('on', i < left); });
  if (song.chart) { if (song.current.form) markChartForm(t); else markChart(base.segs.indexOf(bs)); }
  document.body.classList.toggle('song-running', song.status === 'running');
}

// With a song map, the chart lists the intro and each section once, in the
// order they first come, each with its chords and how many beats they last.
function chartModel(s) {
  const f = s.form, blocks = [], runs = [], keys = new Map();
  const total = (d) => d.reduce((x, y) => x + y, 0);
  let t = 0;
  const parts = [];
  if (f.intro) { parts.push({ label: 'Intro', pats: [{ pat: f.intro, start: 0, end: total(f.intro.durs) }] }); t = total(f.intro.durs); }
  formSections(s).forEach((x) => {
    const label = x.name.replace(/\s*\d+$/, '');
    const piece = { pat: f.loops[x.loop], start: t, end: t + x.beats };
    const last = parts[parts.length - 1];
    if (last && last.label === label && label !== 'Intro') last.pats.push(piece); else parts.push({ label, pats: [piece] });
    t += x.beats;
  });
  parts.forEach((p) => {
    const key = p.label + '|' + p.pats.map((x) => x.pat.chords.join('.')).join('/');
    if (!keys.has(key)) { keys.set(key, blocks.length); blocks.push({ label: p.label, pats: p.pats.map((x) => x.pat) }); }
    runs.push({ block: keys.get(key), pieces: p.pats });
  });
  return { blocks, runs, length: t };
}
function chartAt(m, t) {
  t = ((t % m.length) + m.length) % m.length;
  for (const r of m.runs) {
    let offset = 0;
    for (const pc of r.pieces) {
      const n = pc.pat.chords.length;
      if (t >= pc.start && t < pc.end) {
        const loop = pc.pat.durs.reduce((x, y) => x + y, 0);
        let u = (t - pc.start) % loop, j = 0;
        while (u >= pc.pat.durs[j]) { u -= pc.pat.durs[j]; j++; }
        return { block: r.block, j: offset + j, end: t - u + pc.pat.durs[j] };
      }
      offset += n;
    }
  }
  return { block: 0, j: 0, end: 0 };
}
function markChartForm(t) {
  const m = song.chartModel; if (!m) return;
  const now = chartAt(m, Math.max(0, t)), next = chartAt(m, now.end + 1e-6);
  document.querySelectorAll('#chart-body li').forEach((li) => {
    const b = Number(li.dataset.b), j = Number(li.dataset.j);
    li.className = b === now.block && j === now.j ? 'now' : b === next.block && j === next.j ? 'next' : '';
  });
}
function renderChart() {
  if (song.current.form) {
    $('chart-title').textContent = song.current.title;
    $('chart-meta').textContent = song.current.artist + ', ' + KEYS[state.keyIdx].name + ', ' + song.current.bpm + ' bpm';
    const body = $('chart-body');
    body.innerHTML = '';
    const m = song.chartModel = chartModel(song.current);
    m.blocks.forEach((blk, bi) => {
      const wrap = document.createElement('div');
      wrap.className = 'chart-sec';
      const label = document.createElement('span');
      label.textContent = blk.label;
      const ol = document.createElement('ol');
      let j = 0;
      blk.pats.forEach((pat) => pat.chords.forEach((deg, k) => {
        const li = document.createElement('li');
        li.dataset.b = bi; li.dataset.j = j++;
        setChordText(li, chordName(state.keyIdx, deg));
        const beats = document.createElement('small');
        beats.textContent = String(pat.durs[k]);
        beats.setAttribute('aria-label', pat.durs[k] + ' beats');
        li.appendChild(beats);
        li.style.setProperty('--c', CHORD_LIGHTS[deg]);
        ol.appendChild(li);
      }));
      wrap.append(label, ol);
      body.appendChild(wrap);
    });
    return;
  }
  $('chart-title').textContent = song.current.title;
  $('chart-meta').textContent = song.current.artist + ', ' + KEYS[state.keyIdx].name + ', ' + song.current.bpm + ' bpm';
  const body = $('chart-body');
  body.innerHTML = '';
  const base = song.base;
  song.current.sections.forEach((sec, si) => {
    const wrap = document.createElement('div');
    wrap.className = 'chart-sec';
    const label = document.createElement('span');
    label.textContent = sec.name;
    const ol = document.createElement('ol');
    base.segs.forEach((g, i) => {
      if (g.section !== si) return;
      const li = document.createElement('li');
      li.dataset.i = i;
      setChordText(li, chordName(state.keyIdx, g.deg));
      const beats = document.createElement('small');
      beats.textContent = (g.end - g.start) + '';
      beats.setAttribute('aria-label', (g.end - g.start) + ' beats');
      li.appendChild(beats);
      li.style.setProperty('--c', CHORD_LIGHTS[g.deg]);
      ol.appendChild(li);
    });
    wrap.append(label, ol);
    body.appendChild(wrap);
  });
}
function markChart(cur) {
  const n = song.base.segs.length;
  document.querySelectorAll('#chart-body li').forEach((li) => {
    const i = Number(li.dataset.i);
    li.className = i === cur ? 'now' : i === (cur + 1) % n ? 'next' : i < cur ? 'past' : '';
  });
}

function toggleChart(open = !song.chart) {
  song.chart = open && !!song.current;
  $('chart').hidden = !song.chart;
  document.body.classList.toggle('chart-open', song.chart);
  $('chart-btn').setAttribute('aria-expanded', String(song.chart));
  $('chart-btn').textContent = song.chart ? 'Close chart' : 'Open chart';
  if (song.chart) renderChart();
}

function renderSongList() {
  const q = $('song-search').value.trim().toLowerCase();
  const list = $('songs-list');
  list.innerHTML = '';
  const rows = [{ id: null, title: 'Free play', artist: 'Any chords, any key' }]
    .concat(SONGS.filter((x) => !q || (x.title + ' ' + x.artist).toLowerCase().includes(q)));
  rows.forEach((x) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'song-row';
    const playing = (song.current ? song.current.id : null) === x.id;
    if (playing) b.classList.add('on');
    const name = document.createElement('span'); name.className = 'song-name';
    const t = document.createElement('strong'); t.textContent = x.title;
    const a = document.createElement('span'); a.textContent = x.artist;
    name.append(t, a);
    const key = document.createElement('span'); key.className = 'song-key';
    key.textContent = x.id ? KEYS[x.key].name : '';
    const shapes = document.createElement('span'); shapes.className = 'song-shapes';
    if (x.id) {
      const used = [...new Set(x.sections.flatMap((sec) => sec.chords))].sort((m, n) => m - n);
      used.forEach((d) => shapes.appendChild(glyph(DEGREES[d].fingers)));
      shapes.title = used.length + ' shapes';
    }
    const tag = document.createElement('span'); tag.className = 'song-tag';
    if (playing) tag.textContent = 'Playing';
    else if (x.id && lyricsFor(x)) { tag.textContent = 'Lyrics'; tag.classList.add('quiet'); }
    b.append(name, key, shapes, tag);
    b.addEventListener('click', (e) => selectSong(x.id, e.detail === 0));
    list.appendChild(b);
  });
  if (rows.length === 1 && q) {
    const empty = document.createElement('p');
    empty.className = 'songs-empty';
    empty.textContent = 'No songs match “' + $('song-search').value.trim() + '”.';
    list.appendChild(empty);
  }
}

function openSongs() {
  $('songs').hidden = false;
  $('song-btn').setAttribute('aria-expanded', 'true');
  renderSongList();
  $('song-search').focus();
}
function closeSongs(byKeyboard = true) {
  if ($('songs').hidden) return;
  $('songs').hidden = true;
  $('song-btn').setAttribute('aria-expanded', 'false');
  if (byKeyboard) $('song-btn').focus();
  else document.activeElement.blur();
}
$('song-btn').addEventListener('click', openSongs);
$('songs-scrim').addEventListener('click', () => closeSongs(false));
$('song-search').addEventListener('input', renderSongList);
$('cheat').addEventListener('click', () => {
  song.cheat = !song.cheat;
  $('cheat').setAttribute('aria-checked', String(song.cheat));
});
$('mode-play').addEventListener('click', () => setMode('play'));
$('mode-practice').addEventListener('click', () => setMode('practice'));
$('chart-btn').addEventListener('click', () => toggleChart());
$('chart-close').addEventListener('click', () => toggleChart(false));
$('play-btn').addEventListener('click', playPause);
$('restart-btn').addEventListener('click', () => { resetSong('running'); renderSong(); });
$('speed-btn').addEventListener('click', () => toggleSpeedMenu());
$('speed-menu').addEventListener('click', (e) => { const b = e.target.closest('[data-speed]'); if (b) setSpeed(Number(b.dataset.speed)); });

// ---------- Lyrics dialog ----------
// Paste words with chords; Lustre checks the chords against the song as you type.
function checkLyrics() {
  const text = $('lyrics-text').value;
  const out = $('lyrics-check');
  out.className = 'lyrics-check';
  $('lyrics-sync').hidden = true;
  if (!text.trim()) { out.textContent = ''; return; }
  if (!hasChords(text)) {
    const a = alignPlain(text, song.current);
    if (!a.lineCount) { out.textContent = ''; return; }
    const synced = savedSync(song.current.id, text);
    let msg = a.lineCount + (a.lineCount === 1 ? ' line' : ' lines');
    if (a.map === 'lines' || a.map === 'sections') msg += ', matched to the song’s verses and choruses.';
    else if (a.map === 'headers') msg += ', placed by their [Verse] and [Chorus] headers.';
    else if (a.map === 'block') msg += ', spread over the whole song. Headers like [Verse] and [Chorus] place them more exactly.';
    else msg += ', ' + a.sections + (a.sections === 1 ? ' section.' : ' sections.');
    if (synced) msg += ' Synced to your timing.';
    else if (!a.map && a.sections === 1 && a.lineCount > 8) msg += ' Leave a blank line between verses and choruses so Lustre can tell them apart.';
    out.textContent = msg;
    out.classList.add(a.map === 'block' || (!a.map && a.sections === 1 && a.lineCount > 8) ? 'warn' : 'ok');
    $('lyrics-sync').hidden = false;
    return;
  }
  const a = alignLyrics(parseLyrics(text), song.current, song.current.key);
  const n = a.markers + (a.markers === 1 ? ' chord change' : ' chord changes');
  if (a.mismatch) {
    out.textContent = 'Chord sheet: ' + n + '. On line ' + a.mismatch.line + ', the song has ' + chordName(song.current.key, a.mismatch.expected) + ' where you wrote ' + a.mismatch.found + ', so the words may drift from there.';
    out.classList.add('warn');
  } else {
    out.textContent = 'Chord sheet: ' + n + ', all matching the song.';
    out.classList.add('ok');
  }
}
function openLyrics() {
  if (!song.current) return;
  if (song.status === 'running') song.status = 'paused';
  $('lyrics').hidden = false;
  $('lyrics-song').textContent = song.current.title + ', ' + song.current.artist;
  $('lyrics-text').value = lyricsFor(song.current) || '';
  $('lyrics-remove').hidden = savedLyrics(song.current.id) === null;
  checkLyrics();
  $('lyrics-text').focus();
  renderSong();
}
function closeLyrics() {
  if ($('lyrics').hidden) return;
  $('lyrics').hidden = true;
  $('lyrics-btn').focus();
}
function saveLyrics(text) {
  try {
    if (text === null) { localStorage.removeItem(LYRICS_KEY(song.current.id)); storeSync(song.current.id, '', null); }
    else localStorage.setItem(LYRICS_KEY(song.current.id), text);
  } catch (e) { /* private browsing: keep them for this visit only */ song.current.lyrics = text || song.current.lyrics; }
  buildPlay();
  resetSong();
  closeLyrics();
  renderSong();
}
$('lyrics-btn').addEventListener('click', openLyrics);
$('lyrics-close').addEventListener('click', closeLyrics);
$('lyrics-scrim').addEventListener('click', closeLyrics);
$('lyrics-text').addEventListener('input', checkLyrics);
$('lyrics-save').addEventListener('click', () => saveLyrics($('lyrics-text').value.trim() ? $('lyrics-text').value : null));
$('lyrics-remove').addEventListener('click', () => saveLyrics(null));
$('lyrics-sync').addEventListener('click', () => { const text = $('lyrics-text').value; if (text.trim()) { saveLyrics(text); startSync(); } });

// ---------- Sync words ----------
// Play the song once and tap Space as you start singing each line; Lustre
// keeps those times for these words.
function startSync() {
  song.syncDraft = true;
  buildPlay(); // automatic times, so the chords still guide you
  song.syncDraft = false;
  song.sync = { starts: [], n: song.play.lines.length };
  resetSong('running');
  renderSong();
}
function tapLine() {
  const sy = song.sync;
  if (song.t < -1) return; // too early: still counting in
  sy.starts.push(Math.max(0, song.t));
  song.built = { now: -1, next: -1 };
  if (sy.starts.length >= sy.n) {
    storeSync(song.current.id, lyricsFor(song.current), sy.starts);
    stopSync('Words synced to your timing. Play ' + chordName(state.keyIdx, song.play.segs[0].deg) + ' to start.');
  }
}
function stopSync(message) {
  song.sync = null;
  buildPlay();
  resetSong('ready');
  song.note = message;
  renderSong();
}
function renderSyncPrompt() {
  const sy = song.sync, lines = song.play.lines, k = sy.starts.length;
  if (song.built.now !== 'sync' + k) {
    buildLine($('pl-now'), lines[k]);
    buildLine($('pl-next'), lines[k + 1] || null);
    [...$('pl-now').children].forEach((el) => { el.dataset.st = 'now'; });
    song.built = { now: 'sync' + k, next: -1 };
  }
  $('prompt').classList.add('syncing');
  $('prompt-hint').textContent = song.t < 0 ? 'Get ready: tap Space as you start singing each line' : 'Tap Space as you start singing each line, ' + (k + 1) + ' of ' + sy.n + '. Esc stops.';
  $('cue').classList.remove('show');
}

// The top bar steps back while a song plays and comes back when you move the mouse.
let awakeTimer = 0;
window.addEventListener('pointermove', () => {
  document.body.classList.add('pointer-awake');
  clearTimeout(awakeTimer);
  awakeTimer = setTimeout(() => document.body.classList.remove('pointer-awake'), 2500);
});

// The cue sits just right of the chord hand and follows it.
const cuePos = { x: null, y: null };
function placeCue(dt) {
  const cue = $('cue');
  if (cue.hidden) return;
  const W = window.innerWidth, H = window.innerHeight;
  let px = 0.3 * W, py = 0.5 * H;
  if (hands.left) {
    const ids = [0, 5, 9, 13, 17];
    px = ids.reduce((a, i) => a + hands.left[i].x, 0) / 5 * W;
    py = ids.reduce((a, i) => a + hands.left[i].y, 0) / 5 * H;
  }
  const maxX = W - (song.chart ? 440 : 0) - 240;
  let top = 150, bottom = H - 340;
  if (song.current) {
    top = $('prompt').getBoundingClientRect().bottom + 16;
    bottom = Math.min(bottom, $('chord-name').getBoundingClientRect().top - cue.offsetHeight - 16);
  }
  const tx = Math.max(24, Math.min(maxX, px + 190)), ty = Math.max(top, Math.min(bottom, py - 120));
  const k = cuePos.x === null ? 1 : 1 - Math.exp(-dt / 120);
  cuePos.x = (cuePos.x ?? tx) + (tx - (cuePos.x ?? tx)) * k;
  cuePos.y = (cuePos.y ?? ty) + (ty - (cuePos.y ?? ty)) * k;
  cue.style.transform = `translate(${cuePos.x.toFixed(1)}px, ${cuePos.y.toFixed(1)}px)`;
}

// ---------- Start ----------
let tracker = null;
let lastVideoTime = -1;
let lastFrame = performance.now();
let hands = { left: null, right: null, leftUp: null, rightUp: null, palm: null };

$('go').addEventListener('click', async () => {
  const btn = $('go');
  btn.disabled = true;
  $('err').textContent = '';
  try {
    btn.textContent = 'Starting sound…';
    await engine.start();
    engine.setVolume(state.volume);
    engine.setBrightness(state.brightness);
    btn.textContent = 'Asking for the camera…';
    const stream = await navigator.mediaDevices.getUserMedia({ video: { width: 1280, height: 720, facingMode: 'user' }, audio: false });
    video.srcObject = stream;
    await video.play();
    btn.textContent = 'Loading hand tracking…';
    const { createTracker } = await import('./hands.js');
    tracker = await createTracker();
    $('start').hidden = true;
    document.body.classList.remove('starting');
    showMacTip();
    demo.on = false;
    state.voicing = null;
    renderer.setNotes([]);
  } catch (err) {
    console.error(err);
    btn.disabled = false;
    btn.textContent = 'Try again';
    const name = err && err.name;
    $('err').textContent = name === 'NotAllowedError'
      ? 'Camera access was blocked. Allow it in the browser’s address bar, then try again.'
      : 'Lustre couldn’t load everything it needs. Check your connection and try again.';
  }
});

// ---------- Start screen demo ----------
// Before the camera is on, the dust plays I–V–vi–IV silently inside the
// left-hand circle, so the start screen shows the instrument working.
const demo = { on: true, step: -1, t0: performance.now(), voicing: null, seq: [0, 4, 5, 3], hold: 3000 };
const DEMO_REST = { x: 0.27, y: 0.52 };
// The demo dust is sized to fit the left-hand circle, whatever the window size.
let restScale = 1;
function measureZone() {
  const z = document.querySelector('.zone-left');
  restScale = z ? Math.max(0.45, z.getBoundingClientRect().width / 330) : 1;
}
window.addEventListener('resize', measureZone);
measureZone();
function runDemo(now) {
  const step = Math.floor((now - demo.t0) / demo.hold);
  if (step !== demo.step) {
    demo.step = step;
    const deg = demo.seq[step % demo.seq.length];
    const pcs = chordPcs(state.keyIdx, deg);
    demo.voicing = voiceLead(pcs, demo.voicing);
    renderer.setNotes([bassNote(pcs), ...demo.voicing]);
    state.colFrom = currentRgb(now);
    state.colTo = hexToRgb(CHORD_LIGHTS[deg]);
    state.colStart = now;
  }
  const t = (now - demo.t0) / 1000;
  return { volume: 0.55 + 0.25 * Math.sin(t * 0.55), brightness: 0.5 + 0.4 * Math.sin(t * 0.31 + 1) };
}

// ---------- Loop ----------
function loop(now) {
  const dt = Math.min(100, now - lastFrame);
  lastFrame = now;

  if (tracker && video.readyState >= 2 && video.currentTime !== lastVideoTime) {
    lastVideoTime = video.currentTime;
    const res = tracker.detectForVideo(video, now);
    const raw = assignHands(res.landmarks);
    const t = now / 1000;
    const left = smoothL.smooth(raw.left, t);
    const right = smoothR.smooth(raw.right, t);
    hands.left = left;
    hands.right = right;

    if (!!raw.left !== !!state.leftInView) {
      state.leftInView = !!raw.left;
      if (state.degree === null) renderChord();
    }
    if (raw.left) {
      state.keyboardChord = null;
      state.lastLeftSeen = now;
      hands.leftUp = fingersUp(raw.left);
      const shape = classifyChord(hands.leftUp);
      renderLive(hands.leftUp, shape);
      const chosen = stab.update(shape, now, stabOptions());
      if (chosen === 'mute') setChord(null);
      else if (chosen !== null) setChord(chosen);
    } else {
      hands.leftUp = null;
      renderLive(null, null);
      if (state.keyboardChord === null && state.degree !== null && now - state.lastLeftSeen > 700) {
        stab.reset();
        setChord(null);
      }
    }

    if (right) {
      hands.rightUp = fingersUp(right);
      const c = rightControls(right);
      hands.palm = { x: c.cx, y: c.cy };
      state.volume = c.volume;
      state.brightness = c.brightness;
      engine.setVolume(c.volume);
      engine.setBrightness(c.brightness);
      engine.setArp(c.pinched);
    } else {
      hands.rightUp = null;
      engine.setArp(false);
    }

    // Only speak up when a hand is missing.
    // The chord line covers a missing left hand; this only flags the right one.
    $('status').textContent = raw.left && !raw.right ? 'Right hand not in view' : '';
    renderMeters();
  }

  const demoShape = demo.on ? runDemo(now) : null;
  songTick(dt);
  renderPrompt();
  placeCue(dt);
  renderer.draw({
    now, dt,
    rgb: currentRgb(now),
    brightness: demoShape ? demoShape.brightness : state.brightness,
    audio: demoShape ? null : engine.measure(),
    restAt: demo.on ? DEMO_REST : { x: 0.3, y: 0.5 },
    restScale: demo.on ? restScale : 1,
    demo: demo.on,
    left: hands.left, leftUp: hands.leftUp,
    right: hands.right, rightUp: hands.rightUp,
    rightPalm: hands.palm,
    volume: demoShape ? demoShape.volume : state.volume,
    video, camAlpha: CAM_MODES[state.camMode], visMode: state.visMode
  });
  requestAnimationFrame(loop);
}

renderRail();
renderChord();
setMode('practice');
renderSong();
// On Macs, camera Reactions can turn chord shapes into balloons. The tip
// shows for a few seconds once the camera is on, when it matters.
$('mac-tip-close').addEventListener('click', () => { $('mac-tip').hidden = true; });
function showMacTip() {
  if (!/Mac/.test(navigator.userAgent)) return;
  $('mac-tip').hidden = false;
  setTimeout(() => { $('mac-tip').hidden = true; }, 9000);
}
renderMeters();
requestAnimationFrame(loop);
