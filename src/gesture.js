// Turns hand landmarks into chords and sound controls. No browser APIs here.
// Landmarks are MediaPipe's 21 points per hand, already mirrored so that
// x grows to the player's right, like looking in a mirror.

const TIP = [4, 8, 12, 16, 20];
const PIP = [3, 6, 10, 14, 18];

export function dist(a, b) {
  const dx = a.x - b.x, dy = a.y - b.y, dz = (a.z || 0) - (b.z || 0);
  return Math.sqrt(dx * dx + dy * dy + dz * dz);
}

const clamp01 = (v) => Math.max(0, Math.min(1, v));

// Which fingers are up: [thumb, index, middle, ring, little].
export function fingersUp(lm) {
  const up = [false, false, false, false, false];
  for (let i = 1; i < 5; i++) {
    up[i] = dist(lm[TIP[i]], lm[0]) > dist(lm[PIP[i]], lm[0]) * 1.12;
  }
  // Thumb counts as out when its tip is further from the little-finger
  // knuckle than its middle joint is. A tucked thumb crosses the palm.
  up[0] = dist(lm[4], lm[17]) > dist(lm[3], lm[17]) * 1.05;
  return up;
}

// Finger pattern to chord degree (0 to 5), 'mute' for a fist, or null when
// the shape is in between (the last chord then keeps playing).
export function classifyChord(up) {
  const [t, i, m, r, p] = up;
  if (i && !m && !r && !p) return 0;
  if (i && m && !r && !p) return 1;
  if (i && m && r && !p) return 2;
  if (i && m && r && p) return t ? 4 : 3;
  if (!i && !m && !r && p) return 5;
  if (!i && !m && !r && !p) return 'mute';
  return null;
}

// A new shape must be held for holdMs before it takes over, so the chord
// never flickers while fingers are moving between shapes.
export class Stabilizer {
  constructor(holdMs = 100) {
    this.holdMs = holdMs;
    this.current = null;
    this.pending = null;
    this.since = 0;
  }
  // opts.fast: shapes that take over at once (the chords a song wants now);
  // opts.slowMs: hold for any other shape (so shapes passed through on the way
  // are skipped); opts.muteMs: hold before a fist mutes.
  update(candidate, now, opts = {}) {
    if (candidate === null) { this.pending = null; return this.current; }
    if (candidate !== this.pending) { this.pending = candidate; this.since = now; }
    let hold = this.holdMs;
    if (opts.fast && opts.fast.includes(candidate)) hold = 0;
    else if (candidate === 'mute' && opts.muteMs != null) hold = opts.muteMs;
    else if (opts.slowMs != null) hold = opts.slowMs;
    if (this.pending !== this.current && now - this.since >= hold) this.current = this.pending;
    return this.current;
  }
  reset() { this.current = null; this.pending = null; }
}

// Splits detected hands into the player's left and right hand by where they
// are on screen (mirrored), and mirrors x for every point.
export function assignHands(landmarkSets) {
  const hands = (landmarkSets || []).map((lm) => {
    const pts = lm.map((p) => ({ x: 1 - p.x, y: p.y, z: p.z }));
    const cx = pts.reduce((s, p) => s + p.x, 0) / pts.length;
    return { pts, cx };
  });
  if (hands.length >= 2) {
    hands.sort((a, b) => a.cx - b.cx);
    return { left: hands[0].pts, right: hands[1].pts };
  }
  if (hands.length === 1) {
    return hands[0].cx < 0.5 ? { left: hands[0].pts, right: null } : { left: null, right: hands[0].pts };
  }
  return { left: null, right: null };
}

// Right hand: palm height is volume, side-to-side is brightness, pinch is
// strum (arpeggio).
export function rightControls(lm) {
  const ids = [0, 5, 9, 13, 17];
  const cx = ids.reduce((s, i) => s + lm[i].x, 0) / ids.length;
  const cy = ids.reduce((s, i) => s + lm[i].y, 0) / ids.length;
  const palm = dist(lm[0], lm[9]) || 1e-6;
  const pinch = dist(lm[4], lm[8]) / palm;
  return {
    cx, cy,
    volume: clamp01((0.85 - cy) / 0.65),
    brightness: clamp01((cx - 0.5) / 0.45),
    pinched: pinch < 0.33
  };
}

// One Euro filter: smooths jitter when still, stays quick when moving.
class LowPass {
  constructor() { this.y = null; }
  filter(x, a) { this.y = this.y === null ? x : a * x + (1 - a) * this.y; return this.y; }
}
export class OneEuro {
  constructor(minCutoff = 1.2, beta = 0.02, dCutoff = 1.0) {
    this.minCutoff = minCutoff; this.beta = beta; this.dCutoff = dCutoff;
    this.x = new LowPass(); this.dx = new LowPass(); this.last = null;
  }
  alpha(cutoff, dt) { const tau = 1 / (2 * Math.PI * cutoff); return 1 / (1 + tau / dt); }
  filter(value, t) {
    const dt = this.last === null ? 1 / 60 : Math.max(1e-3, t - this.last);
    const prev = this.x.y === null ? value : this.x.y;
    this.last = t;
    const dv = this.dx.filter((value - prev) / dt, this.alpha(this.dCutoff, dt));
    const cutoff = this.minCutoff + this.beta * Math.abs(dv);
    return this.x.filter(value, this.alpha(cutoff, dt));
  }
}

// Smooths all 21 points of one hand.
export class HandSmoother {
  constructor() { this.f = null; }
  smooth(pts, tSeconds) {
    if (!pts) { this.f = null; return null; }
    if (!this.f) this.f = pts.map(() => ({ x: new OneEuro(), y: new OneEuro() }));
    return pts.map((p, i) => ({ x: this.f[i].x.filter(p.x, tSeconds), y: this.f[i].y.filter(p.y, tSeconds), z: p.z }));
  }
}
