/* ═══════════════════════════════════════════════════════════════════════════
   The Curiosity Observatory — Three.js scene
   A brass orrery around a clay globe, a luminous star-chart planisphere, a
   floor compass dial and six project “specimens” in orbit.
   Everything is procedural: no external models, images or scripts.
   ═══════════════════════════════════════════════════════════════════════════ */

import * as THREE from './vendor/three.min.js';

const TAU = Math.PI * 2;
const INK = 0x070c0f;
const C = {
  paper: '#F2EBDD',
  clay: '#CFC4B2',
  brass: '#C6A15B',
  brassDeep: '#8a6a2c',
  lime: '#D9FF57',
  pale: '#BFE3EA',
};

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;
const damp = (cur, target, lambda, dt) => cur + (target - cur) * (1 - Math.exp(-lambda * dt));
const easeOutCubic = (t) => 1 - Math.pow(1 - t, 3);

function mulberry32(seed) {
  let a = seed | 0;
  return function () {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/* ───────────────────────────── Orbits & specimens ───────────────────────── */

const ORDER = ['voxforge', 'rill', 'dynamite', 'beurre', 'modelbench', 'facts'];

/* Three nested, tilted orbits. `offs` spreads each pair round its ellipse so the
   six specimens read as a constellation around the globe rather than two clumps. */
const ORBITS = [
  { a: 1.56, b: 0.82, rot: -0.36, z: 0.16, amp: 0.50, zp: 0.4, speed: 0.058, a0: 0.72, ids: ['voxforge', 'beurre'], offs: [0.34, 1.75] },
  { a: 1.94, b: 0.92, rot: 0.10, z: 0.02, amp: 0.60, zp: 1.9, speed: -0.047, a0: 2.45, ids: ['rill', 'modelbench'], offs: [0.14, 5.20] },
  { a: 2.22, b: 0.98, rot: 0.34, z: -0.08, amp: 0.64, zp: 3.1, speed: 0.037, a0: 5.25, ids: ['dynamite', 'facts'], offs: [6.21, 5.47] },
];

const LABEL_Y = { voxforge: 0.42, rill: 0.45, dynamite: 0.42, beurre: 0.5, modelbench: 0.6, facts: 0.58 };
const HIT_R = { voxforge: 0.52, rill: 0.54, dynamite: 0.58, beurre: 0.52, modelbench: 0.54, facts: 0.58 };

/* ───────────────────────────── 2D helpers ───────────────────────── */

function arcText(ctx, text, cx, cy, radius, centerAngle, opts = {}) {
  const size = opts.size || 18;
  const weight = opts.weight || 600;
  const family = opts.family || '"Instrument Sans", "Instrument Sans Fallback", system-ui, sans-serif';
  const spacing = opts.spacing ?? 3.4;
  ctx.save();
  ctx.font = `${weight} ${size}px ${family}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = opts.color || C.brass;
  const chars = Array.from(text);
  const widths = chars.map((ch) => ctx.measureText(ch).width + spacing);
  const total = widths.reduce((a, b) => a + b, 0) - spacing;
  const dir = opts.bottom ? -1 : 1;
  let acc = 0;
  for (let i = 0; i < chars.length; i++) {
    const w = widths[i];
    const off = acc + (w - spacing) / 2 - total / 2;
    acc += w;
    if (chars[i] === ' ') continue;
    const ang = centerAngle + (dir * off) / radius;
    ctx.save();
    ctx.translate(cx + Math.cos(ang) * radius, cy + Math.sin(ang) * radius);
    ctx.rotate(ang + (opts.bottom ? -Math.PI / 2 : Math.PI / 2));
    ctx.fillText(chars[i], 0, 0);
    ctx.restore();
  }
  ctx.restore();
}

function sparkle(ctx, x, y, r, color, alpha) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(x - r * 3, y); ctx.lineTo(x + r * 3, y);
  ctx.moveTo(x, y - r * 3); ctx.lineTo(x, y + r * 3);
  ctx.stroke();
  ctx.restore();
}

/* ───────────────────────────── Planisphere star chart ───────────────────────── */

function drawChart(ctx, W, R, c, rnd) {
  // base
  const g = ctx.createRadialGradient(c * 0.9, c * 0.86, R * 0.04, c, c, R);
  g.addColorStop(0, 'rgba(24,52,60,0.97)');
  g.addColorStop(0.42, 'rgba(14,34,41,0.96)');
  g.addColorStop(1, 'rgba(7,15,19,0.98)');
  ctx.fillStyle = g;
  ctx.fillRect(c - R, c - R, R * 2, R * 2);

  // faint warm / cool washes
  const blobs = [
    [0.62, 0.28, 0.55, 'rgba(198,161,91,0.07)'],
    [0.3, 0.66, 0.5, 'rgba(70,140,160,0.09)'],
    [0.72, 0.78, 0.4, 'rgba(198,161,91,0.05)'],
    [0.2, 0.22, 0.4, 'rgba(70,140,160,0.07)'],
  ];
  for (const [bx, by, br, col] of blobs) {
    const bg = ctx.createRadialGradient(c + bx * R * 0.5, c + by * R * 0.5, 0, c + bx * R * 0.5, c + by * R * 0.5, br * R);
    bg.addColorStop(0, col);
    bg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = bg;
    ctx.beginPath();
    ctx.arc(c + bx * R * 0.5, c + by * R * 0.5, br * R, 0, TAU);
    ctx.fill();
  }

  // milky band
  const ax = c - R * 0.78, ay = c + R * 0.62, bx = c + R * 0.82, by = c - R * 0.7;
  for (let i = 0; i < 560; i++) {
    const t = rnd();
    const px = lerp(ax, bx, t), py = lerp(ay, by, t);
    const spread = R * 0.13 * (0.35 + Math.sin(t * Math.PI));
    const ox = (rnd() + rnd() + rnd() - 1.5) * spread * 1.3;
    const oy = (rnd() + rnd() + rnd() - 1.5) * spread * 1.3;
    const x = px + ox, y = py + oy;
    if (Math.hypot(x - c, y - c) > R * 0.875) continue;
    const rad = 0.5 + rnd() * 1.3;
    ctx.fillStyle = rnd() > 0.28 ? C.pale : C.paper;
    ctx.globalAlpha = 0.1 + rnd() * 0.38;
    ctx.beginPath();
    ctx.arc(x, y, rad, 0, TAU);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // scattered stars
  const tints = [C.paper, C.paper, C.paper, C.pale, C.pale, '#E9C983'];
  for (let i = 0; i < 320; i++) {
    const a = rnd() * TAU;
    const rr = Math.sqrt(rnd()) * R * 0.86;
    if (rr < R * 0.16) continue;
    const x = c + Math.cos(a) * rr, y = c + Math.sin(a) * rr;
    const rad = 0.55 + Math.pow(rnd(), 2.4) * 2.1;
    ctx.globalAlpha = 0.32 + rnd() * 0.6;
    ctx.fillStyle = tints[(rnd() * tints.length) | 0];
    ctx.beginPath();
    ctx.arc(x, y, rad, 0, TAU);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // rings
  const ring = (fr, lw, alpha, dash) => {
    ctx.save();
    ctx.strokeStyle = C.brass;
    ctx.globalAlpha = alpha;
    ctx.lineWidth = lw;
    if (dash) ctx.setLineDash(dash);
    ctx.beginPath();
    ctx.arc(c, c, R * fr, 0, TAU);
    ctx.stroke();
    ctx.restore();
  };
  ring(0.996, 3, 0.8);
  ring(0.884, 1.6, 0.5);
  ring(0.762, 1.2, 0.22);
  ring(0.58, 1.2, 0.14, [3, 9]);
  ring(0.4, 1.2, 0.13, [2, 8]);
  ring(0.22, 1.4, 0.2);

  // rim ticks + numerals
  ctx.save();
  for (let deg = 0; deg < 360; deg += 3) {
    const a = (deg - 90) * Math.PI / 180;
    const major = deg % 15 === 0;
    const mid = deg % 5 === 0;
    const r0 = R * (major ? 0.838 : mid ? 0.852 : 0.864);
    const r1 = R * 0.882;
    ctx.strokeStyle = C.brass;
    ctx.globalAlpha = major ? 0.9 : mid ? 0.62 : 0.42;
    ctx.lineWidth = major ? 2.6 : mid ? 1.6 : 1.1;
    ctx.beginPath();
    ctx.moveTo(c + Math.cos(a) * r0, c + Math.sin(a) * r0);
    ctx.lineTo(c + Math.cos(a) * r1, c + Math.sin(a) * r1);
    ctx.stroke();
  }
  ctx.font = '600 17px "Instrument Sans", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (let deg = 0; deg < 360; deg += 30) {
    const a = (deg - 90) * Math.PI / 180;
    const r = R * 0.804;
    ctx.save();
    ctx.translate(c + Math.cos(a) * r, c + Math.sin(a) * r);
    ctx.rotate(a + Math.PI / 2);
    ctx.fillStyle = C.brass;
    ctx.globalAlpha = 0.82;
    ctx.fillText(String(deg).padStart(3, '0') + '°', 0, 0);
    ctx.restore();
  }
  ctx.restore();

  // curved captions
  arcText(ctx, 'THE CURIOSITY OBSERVATORY  ·  MAINTAL  ·  50°07′N 8°50′E', c, c, R * 0.925, -Math.PI / 2, { size: 18, spacing: 3.2, color: '#D8B674', weight: 600 });
  arcText(ctx, 'SIX SPECIMENS IN ORBIT  ·  MMXXVI', c, c, R * 0.925, Math.PI / 2, { size: 17, spacing: 3.6, color: C.brass, weight: 600, bottom: true });

  // constellations (disc-normalised coordinates, y down)
  const P = (x, y) => [c + x * R, c + y * R];
  const lines = (pts, close, color, alpha, lw) => {
    ctx.save();
    ctx.strokeStyle = color;
    ctx.globalAlpha = alpha;
    ctx.lineWidth = lw;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.beginPath();
    pts.forEach(([x, y], i) => {
      const [px, py] = P(x, y);
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    });
    if (close) ctx.closePath();
    ctx.stroke();
    ctx.restore();
  };
  const star = (x, y, r, color, alpha, halo) => {
    const [px, py] = P(x, y);
    if (halo) {
      const hg = ctx.createRadialGradient(px, py, 0, px, py, r * 6);
      hg.addColorStop(0, 'rgba(217,255,87,0.5)');
      hg.addColorStop(1, 'rgba(217,255,87,0)');
      ctx.fillStyle = hg;
      ctx.beginPath();
      ctx.arc(px, py, r * 6, 0, TAU);
      ctx.fill();
    }
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(px, py, r, 0, TAU);
    ctx.fill();
    ctx.restore();
  };

  // Big Dipper (upper left)
  const dipperBowl = [[-0.48, -0.38], [-0.4, -0.47], [-0.295, -0.385], [-0.375, -0.285]];
  const dipperHandle = [[-0.48, -0.38], [-0.575, -0.32], [-0.655, -0.245], [-0.7, -0.135]];
  lines(dipperBowl, true, C.brass, 0.62, 1.7);
  lines(dipperHandle, false, C.brass, 0.62, 1.7);
  [...dipperBowl, ...dipperHandle.slice(1)].forEach(([x, y], i) => star(x, y, i === 1 ? 4 : 3, C.paper, 0.95));

  // Cassiopeia (upper right)
  const cass = [[0.055, -0.52], [0.135, -0.395], [0.225, -0.48], [0.3, -0.365], [0.385, -0.455]];
  lines(cass, false, C.brass, 0.62, 1.7);
  cass.forEach(([x, y]) => star(x, y, 3.4, C.paper, 0.95));

  // The Question (lower right, lime)
  const q = [[0.34, 0.33], [0.325, 0.235], [0.365, 0.16], [0.44, 0.135], [0.505, 0.185], [0.51, 0.27], [0.46, 0.335], [0.405, 0.39], [0.4, 0.46]];
  lines(q, false, C.lime, 0.72, 2.2);
  q.forEach(([x, y]) => star(x, y, 3.2, C.lime, 0.95));
  star(0.4, 0.548, 5.2, C.lime, 1, true);
  const [capX, capY] = P(0.4, 0.672);
  ctx.save();
  ctx.fillStyle = 'rgba(217,255,87,0.78)';
  ctx.font = '600 14px "Instrument Sans", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  try { ctx.letterSpacing = '3px'; } catch (_) { /* older canvas */ }
  ctx.fillText('FIG. 2 — THE QUESTION', capX, capY);
  ctx.restore();

  // Triangulum (lower left)
  const tri = [[-0.56, 0.27], [-0.44, 0.36], [-0.6, 0.42]];
  lines(tri, true, C.brass, 0.6, 1.7);
  tri.forEach(([x, y]) => star(x, y, 3.2, C.paper, 0.92));

  // small crown (top)
  const crown = [[-0.19, -0.6], [-0.1, -0.655], [-0.015, -0.585]];
  lines(crown, false, C.brass, 0.55, 1.6);
  crown.forEach(([x, y]) => star(x, y, 3, C.paper, 0.9));

  // sparkles
  const sparks = [[-0.24, -0.22, 3], [0.62, 0.06, 3.4], [-0.72, 0.08, 2.6], [0.18, 0.62, 3], [0.26, -0.64, 2.6], [-0.1, 0.3, 2.6], [0.66, -0.3, 2.4]];
  for (const [x, y, r] of sparks) {
    const [px, py] = P(x, y);
    sparkle(ctx, px, py, r, C.paper, 0.75);
    ctx.fillStyle = C.paper;
    ctx.beginPath(); ctx.arc(px, py, 1.6, 0, TAU); ctx.fill();
  }

  // center medallion
  ctx.save();
  ctx.strokeStyle = C.brass;
  ctx.globalAlpha = 0.28;
  ctx.lineWidth = 1.4;
  ctx.setLineDash([2, 8]);
  ctx.beginPath(); ctx.arc(c, c, R * 0.135, 0, TAU); ctx.stroke();
  ctx.restore();
}

/* ───────────────────────────── Floor compass dial ───────────────────────── */

function drawFloor(ctx, W, R, c, rnd) {
  const g = ctx.createRadialGradient(c, c, 0, c, c, R);
  g.addColorStop(0, 'rgba(19,36,42,0.94)');
  g.addColorStop(0.5, 'rgba(12,25,30,0.86)');
  g.addColorStop(0.82, 'rgba(8,16,20,0.5)');
  g.addColorStop(1, 'rgba(7,12,15,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, W);

  const ring = (fr, lw, alpha, dash) => {
    ctx.save();
    ctx.strokeStyle = C.brass;
    ctx.globalAlpha = alpha;
    ctx.lineWidth = lw;
    if (dash) ctx.setLineDash(dash);
    ctx.beginPath();
    ctx.arc(c, c, R * fr, 0, TAU);
    ctx.stroke();
    ctx.restore();
  };
  ring(0.95, 3, 0.5);
  ring(0.905, 1.5, 0.3);
  ring(0.775, 1.4, 0.24);
  ring(0.57, 1.2, 0.16, [3, 9]);
  ring(0.3, 1.6, 0.32);

  // ticks
  ctx.save();
  for (let deg = 0; deg < 360; deg += 5) {
    const a = (deg - 90) * Math.PI / 180;
    const major = deg % 15 === 0;
    const r0 = R * (major ? 0.862 : 0.888);
    const r1 = R * (major ? 0.95 : 0.912);
    ctx.strokeStyle = C.brass;
    ctx.globalAlpha = major ? 0.8 : 0.45;
    ctx.lineWidth = major ? 2.6 : 1.3;
    ctx.beginPath();
    ctx.moveTo(c + Math.cos(a) * r0, c + Math.sin(a) * r0);
    ctx.lineTo(c + Math.cos(a) * r1, c + Math.sin(a) * r1);
    ctx.stroke();
  }
  ctx.font = '600 19px "Instrument Sans", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (let deg = 0; deg < 360; deg += 30) {
    const a = (deg - 90) * Math.PI / 180;
    const r = R * 0.836;
    ctx.save();
    ctx.translate(c + Math.cos(a) * r, c + Math.sin(a) * r);
    ctx.rotate(a + Math.PI / 2);
    ctx.fillStyle = C.brass;
    ctx.globalAlpha = 0.66;
    ctx.fillText(String(deg) + '°', 0, 0);
    ctx.restore();
  }
  ctx.restore();

  // compass rose
  const L = R * 0.53;
  const kite = (angle, len, halfW, fill, alpha, lw) => {
    ctx.save();
    ctx.translate(c, c);
    ctx.rotate(angle);
    ctx.beginPath();
    ctx.moveTo(0, -len);
    ctx.lineTo(halfW, 0);
    ctx.lineTo(0, len * 0.16);
    ctx.lineTo(-halfW, 0);
    ctx.closePath();
    if (fill) { ctx.fillStyle = fill; ctx.globalAlpha = alpha; ctx.fill(); }
    ctx.globalAlpha = Math.min(1, alpha + 0.25);
    ctx.strokeStyle = C.brass;
    ctx.lineWidth = lw || 1.6;
    ctx.stroke();
    ctx.restore();
  };
  // diagonals first
  for (let i = 0; i < 4; i++) kite(Math.PI / 4 + i * Math.PI / 2, L * 0.62, L * 0.085, 'rgba(198,161,91,0.35)', 0.3);
  // cardinals: two-tone kites
  for (let i = 0; i < 4; i++) {
    const a = i * Math.PI / 2;
    kite(a, L, L * 0.105, 'rgba(198,161,91,0.55)', 0.85);
    ctx.save();
    ctx.translate(c, c);
    ctx.rotate(a);
    ctx.beginPath();
    ctx.moveTo(0, -L);
    ctx.lineTo(0, L * 0.16);
    ctx.lineTo(L * 0.105, 0);
    ctx.closePath();
    ctx.fillStyle = 'rgba(6,12,15,0.85)';
    ctx.fill();
    ctx.restore();
  }

  // cardinal + ordinal letters
  const label = (text, angle, fr, size, weight, alpha, family) => {
    const a = angle - Math.PI / 2;
    ctx.save();
    ctx.translate(c + Math.cos(a) * R * fr, c + Math.sin(a) * R * fr);
    ctx.fillStyle = C.brass;
    ctx.globalAlpha = alpha;
    ctx.font = `${weight} ${size}px ${family || '"Instrument Sans", system-ui, sans-serif'}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, 0, 0);
    ctx.restore();
  };
  const disp = '"Bricolage Grotesque", "Instrument Sans", system-ui, sans-serif';
  label('N', 0, 0.675, 62, 700, 0.95, disp);
  label('E', Math.PI / 2, 0.675, 62, 700, 0.8, disp);
  label('S', Math.PI, 0.675, 62, 700, 0.8, disp);
  label('W', Math.PI * 1.5, 0.675, 62, 700, 0.8, disp);
  label('NE', Math.PI / 4, 0.678, 22, 600, 0.55);
  label('SE', Math.PI * 3 / 4, 0.678, 22, 600, 0.55);
  label('SW', Math.PI * 5 / 4, 0.678, 22, 600, 0.55);
  label('NW', Math.PI * 7 / 4, 0.678, 22, 600, 0.55);

  // little lime north pip
  ctx.save();
  ctx.fillStyle = C.lime;
  ctx.globalAlpha = 0.95;
  ctx.beginPath();
  ctx.arc(c, c - R * 0.555, 9, 0, TAU);
  ctx.fill();
  ctx.restore();

  // faint speckle for texture
  for (let i = 0; i < 260; i++) {
    const a = rnd() * TAU, rr = Math.sqrt(rnd()) * R * 0.9;
    ctx.fillStyle = C.paper;
    ctx.globalAlpha = 0.03 + rnd() * 0.07;
    ctx.beginPath();
    ctx.arc(c + Math.cos(a) * rr, c + Math.sin(a) * rr, 0.7 + rnd() * 1.4, 0, TAU);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

/* ───────────────────────────── Globe (clay + graticule) ───────────────────────── */

function drawGlobe(ctx, W, H, rnd) {
  ctx.fillStyle = '#bfb199';
  ctx.fillRect(0, 0, W, H);
  // clay mottling
  for (let i = 0; i < 240; i++) {
    const x = rnd() * W, y = rnd() * H;
    const r = 18 + rnd() * 90;
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    const dark = rnd() > 0.5;
    g.addColorStop(0, dark ? 'rgba(88,72,52,0.11)' : 'rgba(255,248,232,0.1)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(x, y, r, r * (0.5 + rnd() * 0.5), rnd() * Math.PI, 0, TAU);
    ctx.fill();
  }
  // graticule
  ctx.strokeStyle = 'rgba(10,16,20,0.68)';
  ctx.lineWidth = 2.6;
  for (let i = 0; i < 24; i++) {
    const x = (i / 24) * W;
    ctx.globalAlpha = i % 6 === 0 ? 0.92 : 0.6;
    ctx.lineWidth = i % 6 === 0 ? 6 : 3.2;
    ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke();
  }
  for (let j = 0; j <= 12; j++) {
    const y = (j / 12) * H;
    ctx.globalAlpha = j === 6 ? 0.95 : j % 3 === 0 ? 0.82 : 0.56;
    ctx.lineWidth = j === 6 ? 8 : j % 3 === 0 ? 5.2 : 3;
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
  }
  // tropics (dashed)
  ctx.save();
  ctx.setLineDash([14, 10]);
  ctx.lineWidth = 5.5;
  ctx.strokeStyle = 'rgba(10,16,20,0.78)';
  for (const yy of [H * (0.5 - 23.4 / 180), H * (0.5 + 23.4 / 180)]) {
    ctx.beginPath(); ctx.moveTo(0, yy); ctx.lineTo(W, yy); ctx.stroke();
  }
  ctx.restore();
  // intersection studs
  ctx.fillStyle = 'rgba(10,16,20,0.82)';
  for (let i = 0; i < 24; i++) {
    for (let j = 0; j <= 12; j++) {
      if (j % 2 === 1) continue;
      ctx.beginPath();
      ctx.arc((i / 24) * W, (j / 12) * H, 4, 0, TAU);
      ctx.fill();
    }
  }
  // a warm meridian in brass so the “home” meridian reads
  ctx.save();
  ctx.strokeStyle = 'rgba(198,161,91,0.85)';
  ctx.lineWidth = 8;
  ctx.beginPath(); ctx.moveTo(W * (8.8 / 24), 0); ctx.lineTo(W * (8.8 / 24), H); ctx.stroke();
  ctx.restore();
  void rnd;
}

/* ───────────────────────────── Armillary hour dial ───────────────────────── */

function drawDial(ctx, W, R, c) {
  const ring = (fr, lw, alpha) => {
    ctx.save();
    ctx.strokeStyle = C.brass;
    ctx.globalAlpha = alpha;
    ctx.lineWidth = lw;
    ctx.beginPath();
    ctx.arc(c, c, R * fr, 0, TAU);
    ctx.stroke();
    ctx.restore();
  };
  ring(0.985, 7, 0.95);
  ring(0.795, 4, 0.85);
  ctx.save();
  for (let deg = 0; deg < 360; deg += 2.5) {
    const a = (deg - 90) * Math.PI / 180;
    const hour = deg % 15 === 0;
    const mid = deg % 5 === 0;
    const r0 = R * (hour ? 0.86 : mid ? 0.895 : 0.915);
    const r1 = R * 0.972;
    ctx.strokeStyle = C.brass;
    ctx.globalAlpha = hour ? 1 : mid ? 0.82 : 0.6;
    ctx.lineWidth = hour ? 7 : mid ? 4.5 : 2.6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(c + Math.cos(a) * r0, c + Math.sin(a) * r0);
    ctx.lineTo(c + Math.cos(a) * r1, c + Math.sin(a) * r1);
    ctx.stroke();
  }
  ctx.restore();
  ctx.save();
  ctx.font = '700 38px "Bricolage Grotesque", "Instrument Sans", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = C.brass;
  for (let h = 0; h < 24; h++) {
    const a = (h * 15 - 90) * Math.PI / 180;
    const r = R * 0.836;
    ctx.save();
    ctx.translate(c + Math.cos(a) * r, c + Math.sin(a) * r);
    ctx.rotate(a + Math.PI / 2);
    ctx.fillText(String(h).padStart(2, '0'), 0, 0);
    ctx.restore();
  }
  ctx.restore();
}

/* ───────────────────────────── Geometry helpers ───────────────────────── */

function roundedRectShape(w, h, r) {
  const s = new THREE.Shape();
  const x = -w / 2, y = -h / 2;
  s.moveTo(x + r, y);
  s.lineTo(x + w - r, y);
  s.absarc(x + w - r, y + r, r, -Math.PI / 2, 0, false);
  s.lineTo(x + w, y + h - r);
  s.absarc(x + w - r, y + h - r, r, 0, Math.PI / 2, false);
  s.lineTo(x + r, y + h);
  s.absarc(x + r, y + h - r, r, Math.PI / 2, Math.PI, false);
  s.lineTo(x, y + r);
  s.absarc(x + r, y + r, r, Math.PI, Math.PI * 1.5, false);
  return s;
}

/* ───────────────────────────── Specimen builders ───────────────────────── */

function buildVoxForge(M) {
  const g = new THREE.Group();
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.44, 0.5, 0.07, 44), M.ink);
  base.position.y = -0.385;
  g.add(base);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.455, 0.014, 10, 56), M.brass);
  rim.rotation.x = Math.PI / 2;
  rim.position.y = -0.35;
  g.add(rim);

  const y0 = -0.35;
  const heights = [0.15, 0.34, 0.22, 0.52, 0.32, 0.24, 0.12];
  const bars = [];
  heights.forEach((h, i) => {
    const bar = new THREE.Mesh(new THREE.CapsuleGeometry(0.044, h, 6, 16), M.brass);
    const baseY = y0 + h / 2 + 0.044;
    bar.position.set((i - 3) * 0.108, baseY, 0.02);
    g.add(bar);
    bars.push({ bar, h, baseY, i });
  });

  const dot = new THREE.Mesh(new THREE.SphereGeometry(0.052, 24, 16), M.lime);
  dot.position.set(0.37, 0.16, 0.09);
  g.add(dot);
  const dotRing = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.009, 8, 36), M.brass);
  dotRing.position.copy(dot.position);
  g.add(dotRing);

  g.rotation.set(0.05, -0.2, 0);
  return {
    group: g,
    update(t, hot) {
      for (const b of bars) {
        const amp = hot ? 0.36 : 0.09;
        const sp = hot ? 6.5 : 2.0;
        const s = 1 + Math.sin(t * sp + b.i * 1.25) * amp;
        b.bar.scale.y = s;
        b.bar.position.y = b.baseY + (b.h / 2) * (s - 1);
      }
      dot.scale.setScalar(1 + Math.sin(t * (hot ? 7 : 2.4)) * 0.13);
    },
  };
}

function buildRill(M) {
  const g = new THREE.Group();
  const frame = roundedRectShape(0.98, 0.66, 0.09);
  const hole = new THREE.Path(roundedRectShape(0.885, 0.565, 0.055).getPoints(10));
  frame.holes.push(hole);
  const fg = new THREE.ExtrudeGeometry(frame, {
    depth: 0.04, bevelEnabled: true, bevelThickness: 0.012, bevelSize: 0.012, bevelSegments: 3, curveSegments: 16,
  });
  fg.translate(0, 0, -0.02);
  const fmesh = new THREE.Mesh(fg, M.brass);
  g.add(fmesh);

  const backing = new THREE.Mesh(new THREE.PlaneGeometry(0.93, 0.61), M.ink);
  backing.position.z = 0.004;
  g.add(backing);

  // page
  const page = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 0.44), M.page);
  page.position.set(0.135, -0.032, 0.03);
  g.add(page);
  // text-like bars on the page: a heading, paragraph lines and a tinted callout
  const inkLine = new THREE.MeshBasicMaterial({ color: 0x182127, transparent: true, opacity: 0.72 });
  const inkSoft = new THREE.MeshBasicMaterial({ color: 0x182127, transparent: true, opacity: 0.3 });
  const textLeft = 0.135 - 0.3 + 0.045;
  const rows = [
    [0.17, 0.145, 0.034, inkLine], [0.3, 0.085, 0.018, inkSoft], [0.4, 0.045, 0.018, inkSoft],
    [0.36, 0.005, 0.018, inkSoft], [0.41, -0.035, 0.018, inkSoft], [0.24, -0.075, 0.018, inkSoft],
  ];
  rows.forEach(([w, y, h, m]) => {
    const ln = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m);
    ln.position.set(textLeft + w / 2, y, 0.034);
    g.add(ln);
  });
  const tile = new THREE.Mesh(new THREE.PlaneGeometry(0.19, 0.11), M.brass);
  tile.position.set(textLeft + 0.405 - 0.095, -0.13, 0.033);
  g.add(tile);
  const tile2 = new THREE.Mesh(new THREE.PlaneGeometry(0.1, 0.018), inkSoft);
  tile2.position.set(textLeft + 0.05, -0.13, 0.034);
  g.add(tile2);
  const tile3 = new THREE.Mesh(new THREE.PlaneGeometry(0.14, 0.018), inkSoft);
  tile3.position.set(textLeft + 0.07, -0.165, 0.034);
  g.add(tile3);
  const addr = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 0.06), M.glass);
  addr.position.set(0.135, 0.222, 0.03);
  g.add(addr);
  const addrDot = new THREE.Mesh(new THREE.SphereGeometry(0.02, 14, 10), M.lime);
  addrDot.position.set(-0.115, 0.222, 0.045);
  g.add(addrDot);

  // sidebar + tabs
  const side = new THREE.Mesh(new THREE.PlaneGeometry(0.215, 0.5), M.glass);
  side.position.set(-0.3, -0.005, 0.03);
  g.add(side);
  const tabs = [];
  for (let i = 0; i < 4; i++) {
    const tab = new THREE.Mesh(new THREE.CapsuleGeometry(0.017, 0.105, 4, 12), i === 0 ? M.lime : M.brass);
    tab.rotation.z = Math.PI / 2;
    tab.position.set(-0.315 + (i === 0 ? 0.012 : 0), 0.175 - i * 0.085, 0.045);
    g.add(tab);
    tabs.push(tab);
  }
  // pinned favicon dot
  const pin = new THREE.Mesh(new THREE.SphereGeometry(0.022, 14, 10), M.brass);
  pin.position.set(-0.3, -0.2, 0.046);
  g.add(pin);

  g.rotation.set(0.04, 0.18, 0);
  return {
    group: g,
    update(t, hot) {
      page.material.emissiveIntensity = (hot ? 0.3 : 0.12) + Math.sin(t * 1.6) * 0.025;
      tabs[0].scale.y = 1 + (hot ? 0.2 : 0.06) * Math.sin(t * 3.2);
    },
  };
}

function buildDynamite(M) {
  const g = new THREE.Group();
  const geo = new THREE.ExtrudeGeometry(roundedRectShape(0.98, 0.36, 0.18), {
    depth: 0.07, bevelEnabled: true, bevelThickness: 0.035, bevelSize: 0.03, bevelSegments: 6, curveSegments: 28,
  });
  geo.translate(0, 0, -0.035);
  const pill = new THREE.Mesh(geo, M.black);
  g.add(pill);

  const dot = new THREE.Mesh(new THREE.SphereGeometry(0.055, 24, 16), M.lime);
  dot.position.set(-0.33, 0, 0.108);
  g.add(dot);
  const dotRing = new THREE.Mesh(new THREE.TorusGeometry(0.088, 0.008, 8, 36), M.brassDark);
  dotRing.position.set(-0.33, 0, 0.104);
  g.add(dotRing);

  const hs = [0.04, 0.09, 0.06, 0.12, 0.05];
  const bars = [];
  hs.forEach((h, i) => {
    const bar = new THREE.Mesh(new THREE.CapsuleGeometry(0.015, h, 4, 10), i === 3 ? M.lime : M.brass);
    bar.position.set(-0.1 + i * 0.058, 0, 0.112);
    g.add(bar);
    bars.push({ bar, h, x: -0.1 + i * 0.058 });
  });
  const lens = new THREE.Mesh(new THREE.SphereGeometry(0.024, 16, 12), M.brass);
  lens.position.set(0.35, 0.03, 0.108);
  g.add(lens);
  const led = new THREE.Mesh(new THREE.SphereGeometry(0.011, 12, 8), M.lime);
  led.position.set(0.35, -0.035, 0.108);
  g.add(led);

  g.rotation.set(-0.08, 0.12, -0.05);
  return {
    group: g,
    update(t, hot) {
      for (const b of bars) {
        const s = 1 + Math.sin(t * (hot ? 8 : 2.6) + b.x * 22) * (hot ? 0.5 : 0.22);
        b.bar.scale.y = s;
        b.bar.position.x = b.x;
      }
      dot.scale.setScalar(1 + Math.sin(t * (hot ? 6 : 2)) * 0.1);
    },
  };
}

function buildBeurre(M) {
  const g = new THREE.Group();
  const tray = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.54, 0.055, 56), M.brassDark);
  tray.position.y = -0.35;
  g.add(tray);
  const trayRim = new THREE.Mesh(new THREE.TorusGeometry(0.505, 0.014, 10, 64), M.brass);
  trayRim.rotation.x = Math.PI / 2;
  trayRim.position.y = -0.322;
  g.add(trayRim);

  const block = new THREE.Group();
  const geo = new THREE.ExtrudeGeometry(roundedRectShape(0.68, 0.38, 0.07), {
    depth: 0.32, bevelEnabled: true, bevelThickness: 0.045, bevelSize: 0.045, bevelSegments: 5, curveSegments: 14,
  });
  geo.translate(0, 0, -0.16);
  const butter = new THREE.Mesh(geo, M.butter);
  block.add(butter);

  // paper sleeve that wraps the middle
  const sleeveGeo = new THREE.ExtrudeGeometry(roundedRectShape(0.71, 0.41, 0.08), {
    depth: 0.12, bevelEnabled: true, bevelThickness: 0.012, bevelSize: 0.012, bevelSegments: 2, curveSegments: 14,
  });
  sleeveGeo.translate(0, 0, -0.06);
  const sleeve = new THREE.Mesh(sleeveGeo, M.paper);
  block.add(sleeve);

  // label card on the front face
  const card = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.26), M.paper);
  card.position.set(0, 0.0, 0.248);
  block.add(card);
  const lab1 = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.036, 0.012), M.ink);
  lab1.position.set(-0.02, 0.05, 0.256);
  block.add(lab1);
  const lab2 = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.024, 0.012), M.ink);
  lab2.position.set(-0.05, 0.0, 0.256);
  block.add(lab2);
  const lab3 = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.024, 0.012), M.brassDark);
  lab3.position.set(-0.075, -0.05, 0.256);
  block.add(lab3);
  const limeTag = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 0.012), M.lime);
  limeTag.position.set(0.09, -0.055, 0.256);
  block.add(limeTag);

  block.position.y = -0.095;
  block.rotation.set(0.1, -0.46, 0);
  g.add(block);

  return {
    group: g,
    update(t, hot) {
      block.position.y = -0.095 + Math.sin(t * 1.1) * 0.012 + (hot ? 0.03 * Math.sin(t * 5) : 0);
      block.rotation.y = -0.46 + Math.sin(t * 0.5) * 0.1;
    },
  };
}

function buildModelBench(M) {
  const g = new THREE.Group();
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.5, 0.07, 48), M.ink);
  base.position.y = -0.37;
  g.add(base);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.475, 0.014, 10, 56), M.brass);
  rim.rotation.x = Math.PI / 2;
  rim.position.y = -0.335;
  g.add(rim);

  const y0 = -0.335;
  const R = 0.074;
  const bars = [
    { x: -0.225, h: 0.2, m: M.clay },
    { x: 0, h: 0.4, m: M.brassDark },
    { x: 0.225, h: 0.58, m: M.brass },
  ].map((b, i) => {
    const mesh = new THREE.Mesh(new THREE.CapsuleGeometry(R, b.h, 6, 20), b.m);
    const baseY = y0 + R + b.h / 2;
    mesh.position.set(b.x, baseY, 0);
    g.add(mesh);
    return { mesh, baseY, x: b.x, h: b.h, i };
  });

  const crown = new THREE.Mesh(new THREE.SphereGeometry(0.074, 24, 16), M.lime);
  const crownBaseY = y0 + R * 2 + 0.58 + 0.1;
  crown.position.set(0.225, crownBaseY, 0);
  g.add(crown);

  // ranking tick marks on the base
  for (let i = 0; i < 3; i++) {
    const tick = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.012, 0.03), M.brass);
    tick.position.set((i - 1) * 0.225, -0.325, 0.38);
    g.add(tick);
  }

  g.rotation.set(0.05, -0.26, 0);
  return {
    group: g,
    update(t, hot) {
      crown.position.y = crownBaseY + Math.sin(t * (hot ? 4 : 1.7)) * 0.03;
      crown.scale.setScalar(1 + Math.sin(t * (hot ? 5 : 2.1)) * 0.07);
      bars.forEach((b, i) => {
        const s = 1 + Math.sin(t * (hot ? 4.2 : 1.4) + i * 1.6) * (hot ? 0.07 : 0.022);
        b.mesh.scale.y = s;
        b.mesh.position.y = b.baseY + (b.h / 2 + R) * (s - 1);
      });
    },
  };
}

function buildFacts(M, glowTex) {
  const g = new THREE.Group();
  const core = new THREE.Mesh(new THREE.IcosahedronGeometry(0.32, 0), M.lime);
  g.add(core);

  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.013, 10, 72), M.brass);
  ring.rotation.set(1.12, 0, 0.42);
  g.add(ring);

  const moon = new THREE.Mesh(new THREE.SphereGeometry(0.062, 20, 14), M.clay);
  moon.position.set(0.42, 0.2, 0.14);
  g.add(moon);

  const glow = new THREE.Sprite(new THREE.SpriteMaterial({
    map: glowTex, color: 0xd9ff57, transparent: true, opacity: 0.24, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false,
  }));
  glow.scale.setScalar(1.3);
  glow.position.z = -0.2;
  g.add(glow);

  return {
    group: g,
    update(t, hot) {
      core.rotation.y = t * (hot ? 1.3 : 0.36);
      core.rotation.x = Math.sin(t * 0.4) * 0.28;
      core.scale.setScalar(1 + Math.sin(t * (hot ? 5 : 1.8)) * 0.055);
      ring.rotation.y = t * 0.3;
      glow.material.opacity = 0.2 + Math.sin(t * 2.2) * 0.06 + (hot ? 0.2 : 0);
    },
  };
}

/* ───────────────────────────── Scene factory ───────────────────────── */

export function createObservatory(canvas, opts = {}) {
  const reduceMotion = !!opts.reducedMotion;
  const cb = { hover: opts.onHover, select: opts.onSelect, projection: opts.onProjection, fail: opts.onFail };
  const compactQuery = window.matchMedia('(max-width: 860px)');

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({
      canvas, antialias: true, alpha: false, powerPreference: 'high-performance', stencil: false,
    });
  } catch (err) {
    if (cb.fail) cb.fail(err);
    return null;
  }

  renderer.setClearColor(INK, 1);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.06;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(INK);
  scene.fog = new THREE.Fog(INK, 15, 34);

  const camera = new THREE.PerspectiveCamera(30, 1.6, 0.1, 80);
  const maxAniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  const textures = [];

  const tex = (cv, o = {}) => {
    const t = new THREE.CanvasTexture(cv);
    t.colorSpace = o.linear ? THREE.NoColorSpace : THREE.SRGBColorSpace;
    t.anisotropy = o.aniso ? maxAniso : 4;
    if (o.wrap) t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.needsUpdate = true;
    textures.push(t);
    return t;
  };
  const makeCanvas = (w, h) => {
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    return c;
  };

  /* ── procedural textures ── */
  const chartCanvas = makeCanvas(1024, 1024);
  {
    const ctx = chartCanvas.getContext('2d');
    ctx.save();
    ctx.beginPath(); ctx.arc(512, 512, 505, 0, TAU); ctx.clip();
    drawChart(ctx, 1024, 505, 512, mulberry32(0x5eed17));
    ctx.restore();
  }
  const chartTex = tex(chartCanvas, { aniso: true });

  const floorCanvas = makeCanvas(1024, 1024);
  {
    const ctx = floorCanvas.getContext('2d');
    ctx.save();
    ctx.beginPath(); ctx.arc(512, 512, 500, 0, TAU); ctx.clip();
    drawFloor(ctx, 1024, 500, 512, mulberry32(0xf100a1));
    ctx.restore();
  }
  const floorTex = tex(floorCanvas, { aniso: true });

  const globeCanvas = makeCanvas(1024, 512);
  drawGlobe(globeCanvas.getContext('2d'), 1024, 512, mulberry32(0x610be));
  const globeTex = tex(globeCanvas, { aniso: true });

  const dialCanvas = makeCanvas(1024, 1024);
  drawDial(dialCanvas.getContext('2d'), 1024, 512, 512);
  const dialTex = tex(dialCanvas, { aniso: true });

  const glowCanvas = makeCanvas(256, 256);
  {
    const ctx = glowCanvas.getContext('2d');
    const g = ctx.createRadialGradient(128, 128, 0, 128, 128, 128);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(0.2, 'rgba(255,255,255,0.58)');
    g.addColorStop(0.5, 'rgba(255,255,255,0.16)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 256, 256);
  }
  const glowTex = tex(glowCanvas);
  glowTex.colorSpace = THREE.NoColorSpace;

  const dotCanvas = makeCanvas(64, 64);
  {
    const ctx = dotCanvas.getContext('2d');
    const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(0.35, 'rgba(255,255,255,0.8)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 64, 64);
  }
  const dotTex = tex(dotCanvas);
  dotTex.colorSpace = THREE.NoColorSpace;

  /* ── materials ── */
  const M = {
    brass: new THREE.MeshStandardMaterial({ color: 0xc6a15b, metalness: 0.95, roughness: 0.27, envMapIntensity: 1.35 }),
    brassDark: new THREE.MeshStandardMaterial({ color: 0x8a6a32, metalness: 0.9, roughness: 0.4, envMapIntensity: 1.1 }),
    clay: new THREE.MeshStandardMaterial({ color: 0xcfc4b2, metalness: 0.0, roughness: 0.82, envMapIntensity: 0.7 }),
    paper: new THREE.MeshStandardMaterial({ color: 0xf2ebdd, metalness: 0.0, roughness: 0.78, envMapIntensity: 0.6 }),
    butter: new THREE.MeshStandardMaterial({ color: 0xf2d062, metalness: 0.0, roughness: 0.48, envMapIntensity: 0.8 }),
    ink: new THREE.MeshStandardMaterial({ color: 0x0f171c, metalness: 0.55, roughness: 0.32, envMapIntensity: 1.0 }),
    glass: new THREE.MeshStandardMaterial({ color: 0x1a2a31, metalness: 0.4, roughness: 0.3, envMapIntensity: 1.0 }),
    black: new THREE.MeshPhysicalMaterial({ color: 0x04070a, metalness: 0.4, roughness: 0.16, clearcoat: 1.0, clearcoatRoughness: 0.07, envMapIntensity: 1.5 }),
    lime: new THREE.MeshStandardMaterial({ color: 0xc9ef3a, emissive: 0x9bd11e, emissiveIntensity: 0.42, metalness: 0.05, roughness: 0.4, envMapIntensity: 0.8 }),
    page: new THREE.MeshStandardMaterial({ color: 0xe2dac9, emissive: 0xe2dac9, emissiveIntensity: 0.1, roughness: 0.82, envMapIntensity: 0.45 }),
  };

  /* ── image-based lighting from a tiny procedural light box ── */
  let envRT = null;
  {
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envScene = new THREE.Scene();
    envScene.background = new THREE.Color(0x05090b);
    const panel = (w, h, r, g, b, pos) => {
      const m = new THREE.Mesh(
        new THREE.PlaneGeometry(w, h),
        new THREE.MeshBasicMaterial({ color: new THREE.Color(r, g, b), side: THREE.DoubleSide, toneMapped: false }),
      );
      m.position.set(pos[0], pos[1], pos[2]);
      m.lookAt(0, 0, 0);
      envScene.add(m);
    };
    panel(12, 7, 5.2, 4.1, 2.7, [-7, 5, 7]);      // warm key, upper left
    panel(14, 2.4, 2.4, 2.3, 2.1, [0, 9, 2]);     // soft paper strip overhead
    panel(2.2, 2.2, 1.0, 1.9, 0.35, [8, 1.5, 4]); // lime accent, right
    panel(16, 9, 0.1, 0.32, 0.4, [2, -7, -2]);    // cool teal bounce below
    panel(10, 6, 0.3, 0.5, 0.44, [-8, -1, -4]);   // teal rim, left-back
    envRT = pmrem.fromScene(envScene, 0.045);
    scene.environment = envRT.texture;
    scene.environmentIntensity = 0.9;
    envScene.traverse((o) => {
      if (o.isMesh) { o.geometry.dispose(); o.material.dispose(); }
    });
    pmrem.dispose();
  }

  /* ── lights ── */
  scene.add(new THREE.HemisphereLight(0xa9cbd6, 0x0a1317, 0.6));
  const keyLight = new THREE.DirectionalLight(0xffe3ba, 2.3);
  keyLight.position.set(-4.5, 6, 7.5);
  scene.add(keyLight);
  const rimLight = new THREE.DirectionalLight(0x7fc3d8, 1.2);
  rimLight.position.set(6.5, 2.5, -4);
  scene.add(rimLight);
  const limeFill = new THREE.PointLight(0xd9ff57, 5, 9, 2);
  limeFill.position.set(2.8, 0.2, 2.8);
  scene.add(limeFill);
  const warmFill = new THREE.PointLight(0xffd9a0, 6, 8, 2);
  warmFill.position.set(-1.5, 1.2, 3.2);
  scene.add(warmFill);
  // a headlight for the focused case-file view; off in the hero
  const focusFill = new THREE.PointLight(0xfff0d8, 0, 16, 1.7);
  focusFill.position.set(0.8, 1.2, -1.6);
  camera.add(focusFill);
  scene.add(camera);

  const world = new THREE.Group();
  scene.add(world);
  const orrery = new THREE.Group();
  world.add(orrery);

  /* ── backdrop glows ── */
  const spriteMat = (color, opacity, depthTest) => new THREE.SpriteMaterial({
    map: glowTex, color, transparent: true, opacity, depthWrite: false, depthTest: !!depthTest, blending: THREE.AdditiveBlending, toneMapped: false,
  });
  const glowCool = new THREE.Sprite(spriteMat(0x2d5d69, 0.5, false));
  glowCool.position.set(0, 0.1, -3.6);
  glowCool.scale.set(11, 11, 1);
  glowCool.renderOrder = -20;
  orrery.add(glowCool);
  const glowWarm = new THREE.Sprite(spriteMat(0x9c7534, 0.34, false));
  glowWarm.position.set(0, 0.05, -2.6);
  glowWarm.scale.set(5.6, 5.6, 1);
  glowWarm.renderOrder = -19;
  orrery.add(glowWarm);

  /* ── planisphere chart + brass bezel ── */
  const chartGroup = new THREE.Group();
  chartGroup.position.set(0, 0, -1.95);
  chartGroup.rotation.x = 0.05;
  orrery.add(chartGroup);

  const chartMat = new THREE.MeshBasicMaterial({ map: chartTex, transparent: true, depthWrite: false, toneMapped: false, opacity: 1 });
  const chartMesh = new THREE.Mesh(new THREE.CircleGeometry(2.58, 96), chartMat);
  chartMesh.renderOrder = -5;
  chartGroup.add(chartMesh);

  const bezel = new THREE.Mesh(new THREE.TorusGeometry(2.6, 0.032, 14, 220), M.brass);
  bezel.position.z = 0.02;
  chartGroup.add(bezel);
  const bezelOuter = new THREE.Mesh(new THREE.TorusGeometry(2.75, 0.008, 8, 220), M.brass);
  bezelOuter.position.z = 0.02;
  chartGroup.add(bezelOuter);
  for (let i = 0; i < 8; i++) {
    const a = i * Math.PI / 4;
    const strut = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.016, 0.016), M.brass);
    strut.position.set(Math.cos(a) * 2.675, Math.sin(a) * 2.675, 0.02);
    strut.rotation.z = a;
    chartGroup.add(strut);
  }
  for (let i = 0; i < 4; i++) {
    const a = Math.PI / 4 + i * Math.PI / 2;
    const bolt = new THREE.Mesh(new THREE.SphereGeometry(0.046, 18, 12), M.brassDark);
    bolt.position.set(Math.cos(a) * 2.6, Math.sin(a) * 2.6, 0.055);
    chartGroup.add(bolt);
  }
  const topStud = new THREE.Mesh(new THREE.SphereGeometry(0.036, 16, 12), M.lime);
  topStud.position.set(0, 2.75, 0.04);
  chartGroup.add(topStud);

  /* ── armillary rings + hour dial ── */
  const arm = new THREE.Group();
  arm.position.set(0, 0.02, 0.05);
  orrery.add(arm);

  const ringPivotA = new THREE.Group();
  arm.add(ringPivotA);
  const ringA = new THREE.Mesh(new THREE.TorusGeometry(1.4, 0.02, 12, 160), M.brass);
  ringA.rotation.set(1.14, 0, 0.26);
  ringPivotA.add(ringA);

  const ringPivotB = new THREE.Group();
  ringPivotB.rotation.y = 1.1;
  arm.add(ringPivotB);
  const ringB = new THREE.Mesh(new THREE.TorusGeometry(1.53, 0.011, 10, 180), M.brass);
  ringB.rotation.set(-1.02, 0, -0.42);
  ringPivotB.add(ringB);

  const dialPivot = new THREE.Group();
  dialPivot.rotation.set(1.02, 0.15, -0.34);
  arm.add(dialPivot);
  const dialMat = new THREE.MeshBasicMaterial({ map: dialTex, transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false, opacity: 0.95 });
  const dial = new THREE.Mesh(new THREE.RingGeometry(1.2, 1.52, 180, 1), dialMat);
  dialPivot.add(dial);
  const dialRim = new THREE.Mesh(new THREE.TorusGeometry(1.205, 0.009, 8, 180), M.brassDark);
  dialPivot.add(dialRim);

  /* ── clay globe core ── */
  const globeGroup = new THREE.Group();
  globeGroup.position.set(0, 0.02, 0.05);
  orrery.add(globeGroup);
  const tilt = new THREE.Group();
  tilt.rotation.z = 0.41;
  globeGroup.add(tilt);

  const globeMat = new THREE.MeshStandardMaterial({ map: globeTex, color: 0xd4c8b3, roughness: 0.84, metalness: 0.05, envMapIntensity: 0.6 });
  const globe = new THREE.Mesh(new THREE.SphereGeometry(0.62, 64, 48), globeMat);
  tilt.add(globe);
  const equator = new THREE.Mesh(new THREE.TorusGeometry(0.632, 0.013, 10, 128), M.lime);
  equator.rotation.x = Math.PI / 2;
  tilt.add(equator);
  const capN = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.065, 0.05, 24), M.brass);
  capN.position.y = 0.634;
  tilt.add(capN);
  const capS = capN.clone();
  capS.position.y = -0.634;
  capS.rotation.x = Math.PI;
  tilt.add(capS);

  // orbiting moon
  const moonPivot = new THREE.Group();
  moonPivot.rotation.set(0.56, 0, 0.32);
  globeGroup.add(moonPivot);
  const moonRing = new THREE.Mesh(new THREE.TorusGeometry(1.02, 0.007, 6, 130), M.brassDark);
  moonRing.rotation.x = Math.PI / 2;
  moonPivot.add(moonRing);
  const moonHolder = new THREE.Group();
  moonPivot.add(moonHolder);
  const moon = new THREE.Mesh(new THREE.SphereGeometry(0.068, 24, 16), M.clay);
  moon.position.set(1.02, 0, 0);
  moonHolder.add(moon);

  // lime signal bead on its own inclined orbit
  const beadPivot = new THREE.Group();
  beadPivot.rotation.set(-0.92, 0, -0.28);
  globeGroup.add(beadPivot);
  const beadRing = new THREE.Mesh(new THREE.TorusGeometry(1.25, 0.006, 6, 150), M.brassDark);
  beadRing.rotation.x = Math.PI / 2;
  beadPivot.add(beadRing);
  const beadHolder = new THREE.Group();
  beadPivot.add(beadHolder);
  const bead = new THREE.Mesh(new THREE.SphereGeometry(0.046, 20, 14), M.lime);
  bead.position.set(1.25, 0, 0);
  beadHolder.add(bead);
  const beadGlow = new THREE.Sprite(new THREE.SpriteMaterial({
    map: glowTex, color: 0xd9ff57, transparent: true, opacity: 0.6, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false,
  }));
  beadGlow.scale.setScalar(0.6);
  beadGlow.position.set(1.25, 0, 0);
  beadHolder.add(beadGlow);

  /* ── dust ── */
  const dustGeo = new THREE.BufferGeometry();
  {
    const N = 460;
    const rnd = mulberry32(0xd057);
    const pos = new Float32Array(N * 3), col = new Float32Array(N * 3);
    const cA = new THREE.Color(0xf2ebdd), cB = new THREE.Color(0xc6a15b), cC = new THREE.Color(0x9fd6e2);
    for (let i = 0; i < N; i++) {
      const a = rnd() * TAU, rr = 3.3 + Math.pow(rnd(), 0.8) * 8.5, yy = (rnd() - 0.5) * 9.5;
      pos[i * 3] = Math.cos(a) * rr;
      pos[i * 3 + 1] = yy;
      pos[i * 3 + 2] = Math.sin(a) * rr * 0.75 - 1.5;
      const pick = rnd();
      const c = pick < 0.55 ? cA : pick < 0.85 ? cB : cC;
      const b = 0.45 + rnd() * 0.6;
      col[i * 3] = c.r * b; col[i * 3 + 1] = c.g * b; col[i * 3 + 2] = c.b * b;
    }
    dustGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    dustGeo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  }
  const dustMat = new THREE.PointsMaterial({
    size: 0.115, map: dotTex, vertexColors: true, transparent: true, opacity: 0.7, depthWrite: false,
    blending: THREE.AdditiveBlending, sizeAttenuation: true, toneMapped: false,
  });
  const dust = new THREE.Points(dustGeo, dustMat);
  orrery.add(dust);

  /* ── floor compass dial ── */
  const floorBaseMat = new THREE.MeshStandardMaterial({ color: 0x0a1317, roughness: 0.42, metalness: 0.55, envMapIntensity: 0.8 });
  const floorBase = new THREE.Mesh(new THREE.CircleGeometry(5.6, 96), floorBaseMat);
  floorBase.rotation.x = -Math.PI / 2;
  floorBase.position.set(0, -2.03, -0.6);
  orrery.add(floorBase);

  const floorMat = new THREE.MeshBasicMaterial({ map: floorTex, transparent: true, depthWrite: false, toneMapped: false, opacity: 0.92 });
  const floorDial = new THREE.Mesh(new THREE.CircleGeometry(5.5, 96), floorMat);
  floorDial.rotation.x = -Math.PI / 2;
  floorDial.position.set(0, -2.0, -0.6);
  floorDial.renderOrder = 1;
  orrery.add(floorDial);

  /* ── orbits ── */
  const orbitDefs = ORBITS.map((o) => ({ ...o, t: o.a0, curSpeed: 1 }));
  const orbitMat = new THREE.LineBasicMaterial({ color: 0xc6a15b, transparent: true, opacity: 0.36, depthWrite: false, toneMapped: false });
  const orbitLines = [];
  orbitDefs.forEach((o) => {
    const DASHES = 88, cr = Math.cos(o.rot), sr = Math.sin(o.rot), STEP = TAU / DASHES;
    const pts = new Float32Array(DASHES * 2 * 3);
    let k = 0;
    for (let i = 0; i < DASHES; i++) {
      const t0 = i * STEP, t1 = t0 + STEP * 0.52;
      for (const t of [t0, t1]) {
        const ox = o.a * Math.cos(t), oy = o.b * Math.sin(t);
        pts[k++] = ox * cr - oy * sr;
        pts[k++] = ox * sr + oy * cr;
        pts[k++] = o.z + o.amp * Math.sin(t + o.zp);
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pts, 3));
    const line = new THREE.LineSegments(geo, orbitMat);
    line.renderOrder = 2;
    orrery.add(line);
    orbitLines.push(line);
  });

  /* ── specimens ── */
  const builders = {
    voxforge: buildVoxForge, rill: buildRill, dynamite: buildDynamite, beurre: buildBeurre, modelbench: buildModelBench,
    facts: (m) => buildFacts(m, glowTex),
  };
  const hitMat = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false, depthTest: false });
  const hitMeshes = [];
  const specimens = [];
  const orbitOf = {};
  orbitDefs.forEach((o, oi) => o.ids.forEach((id, j) => { orbitOf[id] = { o: oi, off: o.offs ? o.offs[j] : j * Math.PI }; }));

  ORDER.forEach((id, idx) => {
    const built = builders[id](M);
    const carrier = new THREE.Group();
    orrery.add(carrier);
    const bob = new THREE.Group();
    carrier.add(bob);
    bob.add(built.group);

    const haloMat = new THREE.MeshBasicMaterial({
      color: 0xd9ff57, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, toneMapped: false,
    });
    const halo = new THREE.Mesh(new THREE.RingGeometry(0.6, 0.616, 96), haloMat);
    halo.position.z = -0.52;
    carrier.add(halo);
    const ticks = new THREE.Mesh(new THREE.RingGeometry(0.64, 0.65, 4, 1, Math.PI / 4, TAU), haloMat);
    ticks.position.z = -0.52;
    carrier.add(ticks);
    halo.visible = false;
    ticks.visible = false;

    const hit = new THREE.Mesh(new THREE.SphereGeometry(HIT_R[id], 12, 8), hitMat);
    hit.userData.id = id;
    carrier.add(hit);
    hitMeshes.push(hit);

    specimens.push({
      id, idx, carrier, bob, built, halo, ticks, haloMat, hit,
      orbit: orbitOf[id].o, off: orbitOf[id].off, scale: 1,
    });
  });

  /* ───────────────────────────── Layout & state ───────────────────────── */

  const HALF_FOV = Math.tan((30 * Math.PI) / 360);
  const L = {
    W: 1, H: 1, aspect: 1, fov: 30, camZ: 10.4, s: 1, worldX: 0, worldY: 0.2,
    camX: 0, camY: 0.55, lookX: 0, lookY: 0.06, compact: false, halfH: 2.78, halfW: 4.45,
  };

  function computeLayout() {
    const W = Math.max(1, canvas.clientWidth || window.innerWidth);
    const H = Math.max(1, canvas.clientHeight || window.innerHeight);
    const aspect = W / H;
    const compact = W <= 860;
    const camZ = compact ? 12.4 : 10.4;
    const halfH = camZ * HALF_FOV;
    const halfW = halfH * aspect;
    let s, worldX, worldY, camX, camY, lookX, lookY;
    if (compact) {
      s = clamp((0.82 * halfW) / 2.28, 0.3, 0.72);
      worldX = 0;
      worldY = 0.15;
      camX = 0;
      camY = 0.28;
      lookX = 0;
      lookY = worldY - 0.36 * halfH;
    } else {
      const ndcX = 0.335;
      s = Math.min(1.0, Math.max(0.56, ((1 - ndcX) * halfW) / 2.66));
      worldX = (ndcX * halfW) / 0.76;
      worldY = 0.2;
      camX = worldX * 0.26;
      camY = 0.55;
      lookX = worldX * 0.24;
      lookY = 0.06;
    }
    Object.assign(L, { W, H, aspect, fov: 30, camZ, s, worldX, worldY, camX, camY, lookX, lookY, compact, halfH, halfW });
  }

  const reduced2 = reduceMotion;
  const INTRO_DUR = 1.5;
  let intro = reduced2 ? 1 : 0;
  let time = 0;
  let running = false;
  let destroyed = false;
  let raf = 0;
  let lastNow = 0;
  let hoverId = null;
  let focusId = null;
  let pointerX = 0, pointerY = 0, targetPx = 0, targetPy = 0;
  let pointerActive = false, lastMoveX = 0, lastMoveY = 0, hoverTimer = 0;
  let downInfo = null;
  let offX = 0, offY = 0, viewActive = false, snapNext = true;
  let dprCap = 2, slowTime = 0, lowered = false;

  const curPos = new THREE.Vector3();
  const curLook = new THREE.Vector3();
  const heroPos = new THREE.Vector3();
  const heroLook = new THREE.Vector3();
  const wantPos = new THREE.Vector3();
  const wantLook = new THREE.Vector3();
  const tmpA = new THREE.Vector3();
  const tmpB = new THREE.Vector3();
  const raycaster = new THREE.Raycaster();
  const ndc = new THREE.Vector2();

  function applySize() {
    computeLayout();
    const dpr = Math.min(window.devicePixelRatio || 1, L.compact ? 1.75 : 2, dprCap);
    renderer.setPixelRatio(dpr);
    renderer.setSize(L.W, L.H, false);
    camera.fov = L.fov;
    camera.aspect = L.aspect;
    if (viewActive) { camera.clearViewOffset(); viewActive = false; }
    camera.updateProjectionMatrix();
    world.position.set(L.worldX, L.worldY, 0);
    snapNext = true;
  }

  function heroStation(outPos, outLook, ie) {
    const par = focusId ? 0 : 1;
    const px = pointerX * par * (L.compact ? 0.18 : 0.55) * L.s;
    const py = pointerY * par * (L.compact ? 0.1 : 0.26) * L.s;
    outPos.set(L.camX + px, L.camY + py, L.camZ + (1 - ie) * 1.4);
    outLook.set(L.lookX + px * 0.3, L.lookY + py * 0.35, 0);
  }

  function focusStation(outPos, outLook) {
    const s = specimens.find((x) => x.id === focusId);
    if (!s) return false;
    s.carrier.getWorldPosition(tmpA);
    const wx = world.position.x, wy = world.position.y;
    let ox = tmpA.x - wx, oz = tmpA.z;
    const ol = Math.hypot(ox, oz) || 1;
    ox /= ol; oz /= ol;
    const d = 4.15 * L.s;
    outPos.set(tmpA.x + ox * d * 0.5, tmpA.y + d * 0.1, tmpA.z + d * 0.95);
    outLook.set(tmpA.x * 0.9 + wx * 0.1, tmpA.y * 0.93 + wy * 0.07, tmpA.z);
    return true;
  }

  function sampleOrbit(o, t, out) {
    const ox = o.a * Math.cos(t), oy = o.b * Math.sin(t);
    const cr = Math.cos(o.rot), sr = Math.sin(o.rot);
    return out.set(ox * cr - oy * sr, ox * sr + oy * cr, o.z + o.amp * Math.sin(t + o.zp));
  }

  /* ───────────────────────────── Frame step ───────────────────────────── */

  function step(dt) {
    time += dt;
    if (intro < 1) intro = Math.min(1, intro + dt / INTRO_DUR);
    const ie = easeOutCubic(intro);
    const animT = reduced2 ? 0 : time;

    const pk = snapNext ? 1 : 1 - Math.exp(-dt * 3.2);
    pointerX += (targetPx - pointerX) * pk;
    pointerY += (targetPy - pointerY) * pk;

    // orbits (slow down under the pointer; freeze while a case file is open)
    const hoverSpec = hoverId ? specimens.find((s) => s.id === hoverId) : null;
    orbitDefs.forEach((o, oi) => {
      const hotOrbit = hoverSpec && hoverSpec.orbit === oi;
      const wantSpeed = focusId || reduced2 ? 0 : hotOrbit ? 0.2 : 1;
      o.curSpeed = snapNext ? wantSpeed : damp(o.curSpeed, wantSpeed, 5, dt);
      o.t += o.speed * o.curSpeed * dt;
    });

    // specimens
    for (const s of specimens) {
      const o = orbitDefs[s.orbit];
      sampleOrbit(o, o.t + s.off, s.carrier.position);
      const isHot = hoverId === s.id, isFocus = focusId === s.id;
      s.bob.position.y = Math.sin(animT * 1.15 + s.idx * 1.7) * 0.035;
      s.bob.rotation.y = Math.sin(animT * 0.42 + s.idx * 1.3) * 0.24;
      s.bob.rotation.x = Math.sin(animT * 0.31 + s.idx * 0.9) * 0.06;
      const wantScale = isFocus ? 1.2 : isHot ? 1.12 : 1;
      s.scale = snapNext ? wantScale : damp(s.scale, wantScale, 7, dt);
      s.bob.scale.setScalar(s.scale);
      const haloWant = isFocus ? 0.95 : isHot ? 0.8 : 0;
      s.haloMat.opacity = snapNext ? haloWant : damp(s.haloMat.opacity, haloWant, 8, dt);
      const showHalo = s.haloMat.opacity > 0.012;
      s.halo.visible = showHalo;
      s.ticks.visible = showHalo;
      if (showHalo) s.halo.rotation.z += dt * 0.45;
      s.built.update(animT + s.idx * 3.1, isHot || isFocus);
    }

    // world intro transform
    world.scale.setScalar(L.s * (0.86 + 0.14 * ie));
    world.rotation.y = (1 - ie) * -0.55;
    world.updateMatrixWorld(true);
    chartMat.opacity = 0.1 + 0.9 * Math.pow(ie, 1.4);
    dialMat.opacity = 0.2 + 0.72 * ie;

    // armillary + globe motion
    ringPivotA.rotation.y = animT * 0.16;
    ringPivotB.rotation.y = 1.1 - animT * 0.11;
    dialPivot.rotation.y = 0.15 + animT * 0.05;
    dial.rotation.z = -animT * 0.11;
    globe.rotation.y = animT * 0.14;
    moonHolder.rotation.y = animT * 0.5;
    beadHolder.rotation.y = -animT * 0.75;
    dust.rotation.y = animT * 0.014;
    glowCool.material.opacity = 0.42 + Math.sin(animT * 0.6) * 0.06;
    glowWarm.material.opacity = 0.3 + Math.sin(animT * 0.5 + 1.2) * 0.05;

    // camera
    heroStation(heroPos, heroLook, ie);
    let offXT = 0, offYT = 0, lambda = 3.0;
    if (focusId && focusStation(wantPos, wantLook)) {
      offXT = L.compact ? 0 : 0.238 * L.W;
      offYT = L.compact ? 0 : 0.035 * L.H;
      lambda = 3.6;
    } else {
      wantPos.copy(heroPos);
      wantLook.copy(heroLook);
    }
    const ck = snapNext ? 1 : 1 - Math.exp(-dt * lambda);
    curPos.lerp(wantPos, ck);
    curLook.lerp(wantLook, ck);
    camera.position.copy(curPos);
    camera.lookAt(curLook);

    // the focused specimen gets a soft headlight and a touch more exposure
    focusFill.intensity = damp(focusFill.intensity, focusId ? 5.5 : 0, 4.5, dt);
    focusFill.position.set(0.8 * L.s, 1.2 * L.s, -1.6 * L.s);
    renderer.toneMappingExposure = damp(renderer.toneMappingExposure, focusId ? 1.16 : 1.06, 4.5, dt);

    const vk = snapNext ? 1 : 1 - Math.exp(-dt * 4.2);
    offX += (offXT - offX) * vk;
    offY += (offYT - offY) * vk;
    if (Math.abs(offXT - offX) < 0.05) offX = offXT;
    if (Math.abs(offYT - offY) < 0.05) offY = offYT;
    if (offX === 0 && offY === 0) {
      if (viewActive) { camera.clearViewOffset(); viewActive = false; }
    } else {
      camera.setViewOffset(L.W, L.H, offX, offY, L.W, L.H);
      viewActive = true;
    }
    snapNext = false;
  }

  const projOut = [];
  function emitProjection() {
    if (!cb.projection) return;
    projOut.length = 0;
    for (const s of specimens) {
      s.carrier.getWorldPosition(tmpA);
      tmpA.y += (LABEL_Y[s.id] + 0.04) * world.scale.y * s.scale;
      tmpA.project(camera);
      const x = (tmpA.x * 0.5 + 0.5) * L.W;
      const y = (-tmpA.y * 0.5 + 0.5) * L.H;
      projOut.push({ id: s.id, x, y, on: !focusId && tmpA.z < 1 && x > -30 && x < L.W + 30 && y > 30 && y < L.H - 30 });
    }
    cb.projection(projOut);
  }

  function frame(now) {
    raf = 0;
    if (!running || destroyed) return;
    const dt = clamp((now - lastNow) / 1000, 0.0005, 0.05);
    lastNow = now;

    // adaptive resolution: if frames are consistently heavy, drop the pixel ratio once
    if (!lowered && !snapNext && time > 3) {
      if (dt > 0.034) {
        slowTime += dt;
        if (slowTime > 2.4) { lowered = true; dprCap = Math.min(dprCap, 1.2); applySize(); }
      } else {
        slowTime = Math.max(0, slowTime - dt * 0.4);
      }
    }

    // hover re-pick while the orbits drift under a resting cursor
    hoverTimer += dt;
    if (pointerActive && !focusId && hoverTimer > 0.12) {
      hoverTimer = 0;
      setHover(pick(lastMoveX, lastMoveY));
    }

    step(dt);
    renderer.render(scene, camera);
    emitProjection();
    raf = requestAnimationFrame(frame);
  }

  /* ───────────────────────────── Pointer & input ───────────────────────── */

  function setHover(id) {
    if (id === hoverId) return;
    hoverId = id;
    canvas.style.cursor = id ? 'pointer' : '';
    if (cb.hover) cb.hover(id);
  }

  function pick(clientX, clientY) {
    const r = canvas.getBoundingClientRect();
    if (!r.width || !r.height) return null;
    ndc.x = ((clientX - r.left) / r.width) * 2 - 1;
    ndc.y = -((clientY - r.top) / r.height) * 2 + 1;
    raycaster.setFromCamera(ndc, camera);
    const hits = raycaster.intersectObjects(hitMeshes, false);
    return hits.length ? hits[0].object.userData.id : null;
  }

  function skipIntro() {
    if (intro < 1) intro = 1;
  }

  function onPointerMove(e) {
    if (e.pointerType === 'touch') return;
    lastMoveX = e.clientX;
    lastMoveY = e.clientY;
    pointerActive = true;
    targetPx = (e.clientX / window.innerWidth) * 2 - 1;
    targetPy = (e.clientY / window.innerHeight) * 2 - 1;
    if (focusId) { setHover(null); return; }
    setHover(pick(e.clientX, e.clientY));
  }
  function onPointerLeave() {
    pointerActive = false;
    targetPx = 0;
    targetPy = 0;
    setHover(null);
  }
  function onPointerDown(e) {
    skipIntro();
    downInfo = { x: e.clientX, y: e.clientY, t: performance.now(), id: e.pointerId };
  }
  function onPointerUp(e) {
    const d = downInfo;
    downInfo = null;
    if (!d || d.id !== e.pointerId) return;
    const dist = Math.hypot(e.clientX - d.x, e.clientY - d.y);
    if (dist > 14 || performance.now() - d.t > 900) return;
    if (focusId) { if (cb.select) cb.select(null); return; }
    const id = pick(e.clientX, e.clientY);
    if (id && cb.select) cb.select(id);
  }
  function onPointerCancel() {
    downInfo = null;
  }
  function onKeyDown() { skipIntro(); }
  function onWheel() { skipIntro(); }
  function onResize() { applySize(); }
  function onContextLost(e) {
    e.preventDefault();
    pause();
    if (cb.fail) cb.fail(new Error('WebGL context lost'));
  }

  canvas.addEventListener('pointermove', onPointerMove, { passive: true });
  canvas.addEventListener('pointerleave', onPointerLeave, { passive: true });
  canvas.addEventListener('pointerdown', onPointerDown, { passive: true });
  canvas.addEventListener('pointerup', onPointerUp, { passive: true });
  canvas.addEventListener('pointercancel', onPointerCancel, { passive: true });
  canvas.addEventListener('webglcontextlost', onContextLost, false);
  window.addEventListener('keydown', onKeyDown, { passive: true });
  window.addEventListener('wheel', onWheel, { passive: true });
  window.addEventListener('resize', onResize, { passive: true });
  window.addEventListener('orientationchange', onResize, { passive: true });
  let ro = null;
  if (typeof ResizeObserver !== 'undefined') {
    ro = new ResizeObserver(() => { if (!destroyed) applySize(); });
    ro.observe(canvas);
  }

  /* ───────────────────────────── Public control ───────────────────────── */

  function pause() {
    running = false;
    if (raf) { cancelAnimationFrame(raf); raf = 0; }
  }
  function resume() {
    if (running || destroyed) return;
    running = true;
    lastNow = performance.now();
    if (!raf) raf = requestAnimationFrame(frame);
  }
  function focus(id) {
    if (!id || !specimens.some((s) => s.id === id)) return;
    if (focusId === id) return;
    focusId = id;
    setHover(null);
    pointerActive = false;
    targetPx = 0;
    targetPy = 0;
    skipIntro();
  }
  function unfocus() {
    focusId = null;
  }
  function dispose() {
    if (destroyed) return;
    destroyed = true;
    pause();
    canvas.removeEventListener('pointermove', onPointerMove);
    canvas.removeEventListener('pointerleave', onPointerLeave);
    canvas.removeEventListener('pointerdown', onPointerDown);
    canvas.removeEventListener('pointerup', onPointerUp);
    canvas.removeEventListener('pointercancel', onPointerCancel);
    canvas.removeEventListener('webglcontextlost', onContextLost);
    window.removeEventListener('keydown', onKeyDown);
    window.removeEventListener('wheel', onWheel);
    window.removeEventListener('resize', onResize);
    window.removeEventListener('orientationchange', onResize);
    if (ro) ro.disconnect();
    scene.traverse((o) => {
      if (o.isMesh || o.isPoints || o.isLine || o.isSprite) {
        if (o.geometry) o.geometry.dispose();
        const mats = Array.isArray(o.material) ? o.material : o.material ? [o.material] : [];
        for (const m of mats) m.dispose();
      }
    });
    for (const t of textures) t.dispose();
    if (envRT) envRT.dispose();
    renderer.dispose();
  }

  computeLayout();
  applySize();
  heroStation(heroPos, heroLook, 1);
  curPos.copy(heroPos);
  curLook.copy(heroLook);
  camera.position.copy(curPos);
  camera.lookAt(curLook);
  resume();

  return {
    focus, unfocus, pause, resume, skipIntro, dispose,
    resize: applySize,
    get focused() { return focusId; },
    get reduced() { return reduced2; },
    _debug: { THREE, scene, camera, world, orrery, specimens, orbitDefs, L, renderer, M },
  };
}
