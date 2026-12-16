// Canvas drawing: the dark stage, the camera, and one of two visual modes.
// mercury (default): Mercury Choir dust around the chord hand.
// off: just the camera, the hands and the chord name.

// Mercury Choir: each held note is an orbit of mercury dust around the left
// palm. Low notes sit close, high notes further out. When the chord changes,
// dust from notes that stop flows to the nearest new note, so shared notes
// stay put (voice leading you can see). Loudness swells the rings, brightness
// makes them sparkle, arpeggio notes send a pulse round their ring.
const CHOIR = {
  count: 1800,
  release: 0.6,      // s, how long a note's light lingers
  levelRelease: 0.55,
  tint: 0.74,        // chord light on the dust
  trail: 0.28        // per frame fade of the dust layer
};

class Choir {
  constructor() {
    this.layer = document.createElement('canvas');
    this.lctx = this.layer.getContext('2d');
    this.vox = new Map();
    this.pulses = [];
    this.level = 0;
    this.bright = 0.5;
    this.A = null;
    this.scale = 1;
    this.ps = [];
    for (let i = 0; i < CHOIR.count; i++) {
      const g = Math.random() + Math.random() + Math.random() - 1.5;
      this.ps.push({ x: 0, y: 0, vx: 0, vy: 0, a: Math.random() * Math.PI * 2, off: g * 1.4, sp: 0.7 + Math.random() * 0.6, v: null, sz: 0.8 + Math.random() * 0.9, placed: false });
    }
  }

  resize(W, H, dpr) {
    this.layer.width = Math.round(W * dpr);
    this.layer.height = Math.round(H * dpr);
    this.lctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  setNotes(list) {
    for (const [m, v] of this.vox) if (!list.includes(m)) v.target = 0;
    for (const m of list) {
      if (this.vox.has(m)) this.vox.get(m).target = 1;
      else this.vox.set(m, { env: 0, target: 1 });
    }
    if (!list.length) { for (const p of this.ps) p.v = null; return; }
    const sorted = [...list].sort((a, b) => a - b), quota = this.ps.length / sorted.length;
    const count = new Map(sorted.map((m) => [m, 0])), orphans = [];
    for (const p of this.ps) {
      if (p.v !== null && count.has(p.v) && count.get(p.v) < quota * 1.15) count.set(p.v, count.get(p.v) + 1);
      else orphans.push(p);
    }
    orphans.sort((a, b) => (a.v ?? 60) - (b.v ?? 60));
    for (const p of orphans) {
      const from = p.v ?? 60;
      let best = sorted[0], bd = Infinity;
      for (const m of sorted) {
        const d = Math.abs(m - from) + (count.get(m) >= quota ? 40 : 0);
        if (d < bd) { bd = d; best = m; }
      }
      count.set(best, count.get(best) + 1);
      p.v = best;
    }
  }

  pluck(m, now) {
    this.pulses.push({ m, t0: now, a: Math.random() * Math.PI * 2 });
    if (this.pulses.length > 12) this.pulses.shift();
  }

  radius(m) { return (14 + (m - 30) * 2.4) * this.scale; }

  draw(s, W, H) {
    const now = s.now, dt = Math.min(0.05, s.dt / 1000), t = now / 1000;
    // Where the dust lives: the real left palm, else a resting spot.
    let target, scale = 1;
    if (s.left) {
      const ids = [0, 5, 9, 13, 17];
      target = { x: ids.reduce((a, i) => a + s.left[i].x, 0) / 5 * W, y: ids.reduce((a, i) => a + s.left[i].y, 0) / 5 * H };
      const hand = Math.hypot((s.left[0].x - s.left[9].x) * W, (s.left[0].y - s.left[9].y) * H);
      scale = Math.max(0.5, Math.min(1.3, hand / 150));
    } else {
      const r = s.restAt || { x: 0.3, y: 0.5 };
      target = { x: r.x * W, y: r.y * H };
      scale = s.restScale || 1;
    }
    const kA = this.A ? 1 - Math.exp(-dt * 14) : 1;
    if (!this.A) this.A = { x: target.x, y: target.y };
    this.A.x += (target.x - this.A.x) * kA;
    this.A.y += (target.y - this.A.y) * kA;
    this.scale += (scale - this.scale) * (1 - Math.exp(-dt * 4));

    // Envelopes and the measured sound.
    let sum = 0;
    for (const [m, v] of this.vox) {
      const tau = v.target > v.env ? 0.14 : CHOIR.release;
      v.env += (v.target - v.env) * (1 - Math.exp(-dt / tau));
      if (v.target === 0 && v.env < 0.003) this.vox.delete(m);
      else sum += v.env * (m < 48 ? 0.5 : 1);
    }
    this.pulses = this.pulses.filter((p) => now - p.t0 < 1500);
    for (const p of this.pulses) sum += 0.9 * Math.exp(-(now - p.t0) / 250);
    let level = Math.min(1.3, sum / 3) * (0.12 + 0.88 * s.volume);
    let bright = s.brightness;
    if (s.audio && s.audio.on) {
      level *= 0.55 + 0.45 * Math.min(1.3, s.audio.level * 1.3);
      bright = 0.45 * s.brightness + 0.55 * s.audio.bright;
    }
    const kL = level > this.level ? 1 - Math.exp(-dt / 0.06) : 1 - Math.exp(-dt / CHOIR.levelRelease);
    this.level += (level - this.level) * kL;
    this.bright += (bright - this.bright) * (1 - Math.exp(-dt / 0.12));
    const lvl = Math.min(1.4, this.level);

    const ctx = this.lctx;
    ctx.save();
    ctx.globalCompositeOperation = 'destination-out';
    ctx.fillStyle = `rgba(0,0,0,${CHOIR.trail})`;
    ctx.fillRect(0, 0, W, H);
    ctx.restore();
    const [cr, cg, cb] = s.rgb;
    const A = this.A, sc = this.scale;
    const kS = 1 - Math.exp(-dt * 7), damp = Math.exp(-dt * 5);
    const sparkle = Math.pow(this.bright, 2.2) * 0.35;
    const still = s.reducedMotion ? 0.15 : 1;
    // Raised fingers of the chord hand: the dust parts around them so you can
    // always count them.
    const segs = [];
    if (s.left && s.leftUp) {
      const BASE = [2, 5, 9, 13, 17], TIP = [4, 8, 12, 16, 20];
      for (let f = 0; f < 5; f++) if (s.leftUp[f]) {
        const a = s.left[BASE[f]], b = s.left[TIP[f]];
        const ax = a.x * W, ay = a.y * H, bx = b.x * W, by = b.y * H, dx = bx - ax, dy = by - ay;
        segs.push({ ax, ay, dx, dy, len2: dx * dx + dy * dy || 1 });
      }
    }
    const clear = 22 * sc;
    // Without a hand (or a chord played from the keyboard) the dust fades away.
    const present = s.left || s.demo || [...this.vox.values()].some((v) => v.target > 0) ? 1 : 0;
    this.presence = (this.presence ?? 1) + (present - (this.presence ?? 1)) * (1 - Math.exp(-dt * 3));
    if (this.presence < 0.01) return;
    for (const p of this.ps) {
      if (!p.placed) { p.x = A.x + Math.cos(p.a) * 40; p.y = A.y + Math.sin(p.a) * 40; p.placed = true; }
      let tx, ty, lit;
      if (p.v !== null) {
        const m = p.v, v = this.vox.get(m), env = v ? v.env : 0;
        p.a += (0.12 + 0.42 * lvl) * Math.pow(2, (m - 48) / 36) * p.sp * dt * (m % 2 ? 1 : -1) * still;
        const lobes = 3 + (m % 12) % 5;
        const rip = (0.025 + 0.11 * lvl * env) * Math.sin(lobes * p.a - t * (0.8 + 1.6 * lvl) * still);
        let push = 0;
        for (const q of this.pulses) {
          if (q.m % 12 !== m % 12) continue;
          const age = (now - q.t0) / 1000, ang = q.a + age * 4.2;
          const d = Math.atan2(Math.sin(p.a - ang), Math.cos(p.a - ang));
          push += Math.exp(-d * d * 6) * Math.exp(-age * 2.5);
        }
        const rr = this.radius(m) * (1 + 0.03 * p.off) * (1 + rip) + (push * 18 + p.off * (2 + 5 * lvl)) * sc;
        tx = A.x + Math.cos(p.a) * rr; ty = A.y + Math.sin(p.a) * rr;
        lit = 0.15 + 0.85 * env * (0.25 + 0.75 * Math.min(1, lvl)) + push * 0.8;
      } else {
        p.a += dt * 0.08 * still;
        const rr = (18 + 10 * Math.abs(p.off) + 6 * Math.sin(t * 0.4 + p.off * 3)) * sc;
        tx = A.x + Math.cos(p.a) * rr; ty = A.y + Math.sin(p.a) * rr;
        lit = 0.14;
      }
      for (const g of segs) {
        const u = Math.max(0, Math.min(1, ((tx - g.ax) * g.dx + (ty - g.ay) * g.dy) / g.len2));
        const cx = g.ax + g.dx * u, cy = g.ay + g.dy * u, ex = tx - cx, ey = ty - cy;
        const d = Math.hypot(ex, ey);
        if (d < clear) {
          const k = (clear - d) / (d || 1);
          tx += ex * k; ty += ey * k;
        }
      }
      p.vx = (p.vx + (tx - p.x) * kS * 0.9) * damp;
      p.vy = (p.vy + (ty - p.y) * kS * 0.9) * damp;
      p.x += p.vx; p.y += p.vy;
      const speed = Math.min(1, Math.hypot(p.vx, p.vy) / 6);
      lit = Math.min(1, lit) * this.presence;
      const hl = Math.random() < sparkle * lit;
      const mix = CHOIR.tint * (0.25 + 0.6 * speed), base = 120 + 120 * lit;
      const r = hl ? 255 : base + (cr - base) * mix, g = hl ? 255 : base + (cg - base) * mix, b = hl ? 255 : base + 6 + (cb - base) * mix;
      ctx.fillStyle = `rgba(${r | 0},${g | 0},${b | 0},${lit})`;
      const z = p.sz * (1 + (hl ? 0.8 : 0) + 0.5 * lit);
      ctx.fillRect(p.x - z / 2, p.y - z / 2, z, z);
    }
  }
}


export function hexToRgb(hex) {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}


export class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.choir = new Choir();
    this.reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.resize();
    window.addEventListener('resize', () => this.resize());
  }

  resize() {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    this.W = window.innerWidth;
    this.H = window.innerHeight;
    this.canvas.width = Math.round(this.W * dpr);
    this.canvas.height = Math.round(this.H * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.choir.resize(this.W, this.H, dpr);
  }

  // Notes the dust should orbit (MIDI numbers, bass included); [] for silence.
  setNotes(list) { this.choir.setNotes(list); }
  // An arpeggio note: a pulse runs round that note's ring.
  pluck(midi) { this.choir.pluck(midi, performance.now()); }

  draw(s) {
    const { ctx, W, H } = this;
    ctx.fillStyle = '#060608';
    ctx.fillRect(0, 0, W, H);
    if (s.camAlpha > 0 && s.video && s.video.readyState >= 2) {
      ctx.save();
      ctx.globalAlpha = s.camAlpha;
      ctx.filter = 'grayscale(0.7) contrast(1.05)';
      ctx.translate(W, 0);
      ctx.scale(-1, 1);
      ctx.drawImage(s.video, 0, 0, W, H);
      ctx.restore();
    }
    if (s.visMode !== 'off') {
      this.choir.draw({ ...s, reducedMotion: this.reducedMotion }, W, H);
      ctx.drawImage(this.choir.layer, 0, 0, W, H);
    }
    this.drawCountHand(s.left, s.leftUp, s.rgb);
    this.drawHand(s.right, s.rightUp);
  }

  // Chord hand in mercury mode: raised fingers are bright lines with lit
  // tips in the chord colour, so the finger count reads at a glance.
  drawCountHand(pts, up, rgb) {
    if (!pts) return;
    const { ctx, W, H } = this;
    const [cr, cg, cb] = rgb;
    const chains = [[1, 2, 3, 4], [5, 6, 7, 8], [9, 10, 11, 12], [13, 14, 15, 16], [17, 18, 19, 20]];
    const palm = [[0, 1], [0, 5], [5, 9], [9, 13], [13, 17], [0, 17]];
    const P = (i) => [pts[i].x * W, pts[i].y * H];
    ctx.save();
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.strokeStyle = 'rgba(255,255,255,0.18)'; ctx.lineWidth = 1.2;
    ctx.beginPath();
    for (const [a, b] of palm) { ctx.moveTo(...P(a)); ctx.lineTo(...P(b)); }
    chains.forEach((c, f) => { if (up && up[f]) return; ctx.moveTo(...P(c[0])); for (const i of c.slice(1)) ctx.lineTo(...P(i)); });
    ctx.stroke();
    chains.forEach((c, f) => {
      if (!up || !up[f]) return;
      ctx.strokeStyle = 'rgba(255,255,255,0.8)'; ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.moveTo(...P(c[0])); for (const i of c.slice(1)) ctx.lineTo(...P(i)); ctx.stroke();
      const [x, y] = P(c[3]);
      ctx.strokeStyle = `rgba(${cr},${cg},${cb},0.9)`; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(x, y, 11, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.arc(x, y, 5.5, 0, Math.PI * 2); ctx.fill();
    });
    ctx.restore();
  }

  // Sound hand: a light skeleton with raised fingertips lit.
  drawHand(pts, up) {
    if (!pts) return;
    const { ctx, W, H } = this;
    const tips = [4, 8, 12, 16, 20];
    const bones = [[0,1],[1,2],[2,3],[3,4],[0,5],[5,6],[6,7],[7,8],[5,9],[9,10],[10,11],[11,12],[9,13],[13,14],[14,15],[15,16],[13,17],[0,17],[17,18],[18,19],[19,20]];
    ctx.save();
    ctx.strokeStyle = 'rgba(255,255,255,0.22)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    for (const [a, b] of bones) {
      ctx.moveTo(pts[a].x * W, pts[a].y * H);
      ctx.lineTo(pts[b].x * W, pts[b].y * H);
    }
    ctx.stroke();
    for (let i = 0; i < pts.length; i++) {
      const lit = tips.indexOf(i) >= 0 && up && up[tips.indexOf(i)];
      ctx.fillStyle = lit ? '#ffffff' : 'rgba(255,255,255,0.45)';
      ctx.beginPath();
      ctx.arc(pts[i].x * W, pts[i].y * H, lit ? 5 : 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}
