import { KEYS, DEGREES, CHORD_LIGHTS, chordPcs, chordName, numeral, voiceLead, bassNote } from './music.js';
import { fingersUp, classifyChord, Stabilizer, assignHands, rightControls, HandSmoother } from './gesture.js';
import { Engine, SOUND_PRESETS } from './audio.js';
import { Renderer, hexToRgb } from './visuals.js';
import { SONGS, songSteps, advance } from './songs.js';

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
    $('chord-meta').textContent = state.leftInView ? 'Muted' : 'Show your left hand to play';
    $('chord-meta').hidden = false;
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
  if (changed) songPlayed(deg);
  renderChord();
}

window.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') { if (!$('songs').hidden) closeSongs(); else if (song.chart) toggleChart(false); return; }
  if (e.target.tagName === 'SELECT' || e.target.tagName === 'INPUT' || !$('songs').hidden) return;
  if (e.key >= '1' && e.key <= '6') { state.keyboardChord = Number(e.key) - 1; setChord(state.keyboardChord); }
  else if (e.key === '0') { state.keyboardChord = null; setChord(null); }
  else if (e.key === '[' && song.current) transpose(-1);
  else if (e.key === ']' && song.current) transpose(1);
  else if (e.key === 'c' || e.key === 'C') cycleCamera();
  else if (e.key === 'v' || e.key === 'V') cycleVisuals();
  else if (e.key === 'w' || e.key === 'W') cycleWordmark();
});

const CAM_MODES = { off: 0, dim: 0.12, full: 0.85 };
function cycleCamera() {
  const order = ['off', 'dim', 'full'];
  state.camMode = order[(order.indexOf(state.camMode) + 1) % order.length];
  $('cam-btn').textContent = 'Camera: ' + state.camMode;
}
$('cam-btn').addEventListener('click', cycleCamera);
// mercury: dust orbits your left hand, one ring per note, chrome chord name (default)
// off: just you, your hands and a plain chord name
function cycleVisuals() {
  const order = ['mercury', 'off'];
  state.visMode = order[(order.indexOf(state.visMode) + 1) % order.length];
  $('vis-btn').textContent = 'Visuals: ' + state.visMode;
  $('chord-name').classList.toggle('chrome', chromeName());
}
// The chord name is liquid chrome in mercury mode, plain with effects off.
function chromeName() { return state.visMode === 'mercury'; }
$('vis-btn').addEventListener('click', cycleVisuals);

// Wordmark options to compare in place: lit full stop, plain sans.
const WORDMARKS = ['wm-serif', 'wm-dot', 'wm-plain'];
function cycleWordmark() {
  const now = WORDMARKS.find((c) => $('wordmark').classList.contains(c));
  const next = WORDMARKS[(WORDMARKS.indexOf(now) + 1) % WORDMARKS.length];
  for (const el of [$('wordmark'), $('start-name')].filter(Boolean)) { el.classList.remove(now); el.classList.add(next); }
}

// Live finger readout under the chord name: shows what the camera sees.
function renderLive(up, chosen) {
  setGlyph($('live-glyph'), up);
  $('live').hidden = !up; // no hand: the line above already says so
  $('live-text').textContent = !up ? 'Left hand not in view' : chosen === null ? 'Shape not recognised' : chosen === 'mute' ? 'Fist: muted' : DEGREES[chosen].hint;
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
});

// ---------- Song mode ----------
// Pick a song and the key follows it. With "Show what's next" on, the next
// shape appears beside your left hand and waits until you play it.
const song = { current: null, steps: [], pos: 0, cheat: true, chart: false, played: -1 };

function songPlayed(deg) {
  if (!song.current) return;
  const next = advance(song.steps, song.pos, deg);
  if (next !== song.pos) { song.played = song.pos; song.pos = next; }
  renderSong();
}

function selectSong(id, byKeyboard = false) {
  song.current = SONGS.find((x) => x.id === id) || null;
  song.steps = song.current ? songSteps(song.current) : [];
  song.pos = 0;
  song.played = -1;
  if (song.current) {
    state.keyIdx = song.current.key;
    $('key').value = String(song.current.key);
    state.voicing = null;
    renderRail();
    if (state.degree !== null) setChord(state.degree, true);
  } else if (song.chart) toggleChart(false);
  $('song-name').textContent = song.current ? song.current.title : 'Free play';
  closeSongs(byKeyboard);
  renderSong();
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

function renderSong() {
  const on = !!song.current;
  $('song-status').hidden = !on;
  $('cue').hidden = !on || !song.cheat;
  $('chart-btn').hidden = !on;
  $('key-down').hidden = $('key-up').hidden = !on;
  if (!on) return;
  const step = song.steps[song.pos];
  $('song-section').textContent = song.current.sections[step.section].name;
  $('key-reset').hidden = keyShift() === 0;
  $('key-reset').textContent = 'Back to ' + KEYS[song.current.key].name;
  $('song-bar').style.width = Math.round((song.pos / song.steps.length) * 100) + '%';
  const cue = $('cue');
  cue.style.setProperty('--next', CHORD_LIGHTS[step.deg]);
  setGlyph($('cue-glyph'), DEGREES[step.deg].fingers);
  setChordText($('cue-name'), chordName(state.keyIdx, step.deg));
  $('cue-hint').textContent = DEGREES[step.deg].hint;
  if (song.chart) renderChart();
}

function renderChart() {
  $('chart-title').textContent = song.current.title;
  $('chart-meta').textContent = song.current.artist + ', ' + KEYS[state.keyIdx].name;
  const body = $('chart-body');
  body.innerHTML = '';
  song.current.sections.forEach((sec, si) => {
    const wrap = document.createElement('div');
    wrap.className = 'chart-sec';
    const label = document.createElement('span');
    label.textContent = sec.name;
    const ol = document.createElement('ol');
    song.steps.forEach((st, i) => {
      if (st.section !== si) return;
      const li = document.createElement('li');
      setChordText(li, chordName(state.keyIdx, st.deg));
      li.style.setProperty('--c', CHORD_LIGHTS[st.deg]);
      if (i === song.pos) { li.className = 'next'; li.setAttribute('aria-current', 'step'); }
      else if (i === song.played) li.className = 'now';
      else if (i < song.pos) li.className = 'past';
      ol.appendChild(li);
    });
    wrap.append(label, ol);
    body.appendChild(wrap);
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
    tag.textContent = playing ? 'Playing' : '';
    b.append(name, key, shapes, tag);
    b.addEventListener('click', (e) => selectSong(x.id, e.detail === 0));
    list.appendChild(b);
  });
  if (rows.length === 1 && q) {
    const empty = document.createElement('p');
    empty.className = 'songs-empty';
    empty.textContent = 'No songs match “' + $('song-search').value.trim() + '”. More songs are coming.';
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
  renderSong();
});
$('chart-btn').addEventListener('click', () => toggleChart());
$('chart-close').addEventListener('click', () => toggleChart(false));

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
  const tx = Math.max(24, Math.min(maxX, px + 190)), ty = Math.max(150, Math.min(H - 340, py - 120));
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
      : 'Something didn’t load (' + (err && err.message ? err.message : 'unknown error') + '). Check your internet connection and that the page is opened through localhost.';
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
      const chosen = stab.update(shape, now);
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
