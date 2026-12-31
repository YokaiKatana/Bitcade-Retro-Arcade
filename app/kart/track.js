"use strict";
// The track itself: snap-together pieces, pen-drawn joins, and the pixel painter. No smoothing anywhere: every pixel is picked by hand-made rules.
const SW = 400, SH = 248, TX = SW / 8, TY = SH / 8, PAD = 24, HALF = 5.5, EDGE = 8, TAU = Math.PI * 2; // one screen is 400 by 248
const line = (x0, x1, z = () => 0) => { const o = []; for (let x = x0; x <= x1; x += 1) o.push([x, 0, z(x)]); return o; };
const arc = (cx, cy, r, a, b) => { const n = Math.ceil(Math.abs(b - a) * r), o = []; for (let i = 0; i <= n; i++) { const t = a + (b - a) * i / n; o.push([cx + Math.cos(t) * r, cy + Math.sin(t) * r, 0]); } return o; };
const hump = (edge, top, h = 1) => x => h * Math.max(0, Math.min(1, (edge - Math.abs(x)) / (edge - top)));
// Each piece is a list of lanes. "ends" says which loose end each lane runs between.
// "make" takes a stretch amount, so parts can be pulled longer or squeezed shorter within "grow".
const along = (len, y, z = () => 0) => { const o = []; for (let i = 0; i <= len; i++) { const t = i / len; o.push([i - len / 2, y(t), z(t)]); } return o; }, sq = v => v * v;
function corkscrew(n) { const r = 24 + n, o = []; for (let x = -34; x < r; x++) o.push([x, 0, 0]); o.push(...arc(r, -r, r, Math.PI / 2, -Math.PI)); for (let y = -r + 1; y <= 36; y++) o.push([0, y, 0]); let d = 0; const far = o.map((q, i) => d += i ? Math.hypot(q[0] - o[i - 1][0], q[1] - o[i - 1][1]) : 0), low = 34 + 14, top = far[far.length - 1] - 36 - 13; return o.map((q, i) => [q[0] - r / 2, q[1] + r / 2, far[i] < low ? 0 : far[i] < top ? (far[i] - low) / (top - low) : q[1] < 13 ? 1 : (36 - q[1]) / 23]); }
const PIECES = {
  start: { set: 0, name: "START LINE", tip: "", make: () => [{ p: line(-20, 20), ends: [0, 1], start: 1 }] },
  finish: { set: 0, name: "FINISH LINE", tip: "", make: () => [{ p: line(-24, 30), ends: [0, 1], finish: 1 }] },
  straight: { set: 0, grow: [-24, 200], name: "STRAIGHT", tip: "FLAT OUT", make: n => [{ p: line(-20 - n / 2, 20 + n / 2), ends: [0, 1] }] },
  bend: { set: 0, grow: [-6, 70], one: 1, name: "BEND", tip: "A SMOOTH CORNER", make: n => { const r = 22 + n; return [{ p: arc(-r * 0.64, r * 0.64, r, -Math.PI / 2, 0), ends: [0, 1] }]; } },
  hairpin: { set: 0, grow: [-3, 40], one: 1, name: "HAIRPIN", tip: "DRIFT OR CRY", make: n => { const r = 15 + n; return [{ p: [...line(-14, 3).map(q => [q[0], -r, 0]), ...arc(4, 0, r, -Math.PI / 2, Math.PI / 2), ...line(-14, 3).reverse().map(q => [q[0], r, 0])], ends: [0, 1] }]; } },
  chicane: { set: 0, grow: [-14, 120], name: "CHICANE", tip: "LEFT! RIGHT! LEFT!", make: n => [{ p: along(88 + n, t => 17 * Math.sin(t * TAU) * Math.sin(t * Math.PI)), ends: [0, 1] }] },
  fork: { set: 0, name: "FORK", tip: "SPLIT OFF A SHORT CUT", make: () => [{ p: line(-24, 24), ends: [0, 1] }, { p: Array.from({ length: 53 }, (_, i) => { const t = i / 52; return [-24 + 48 * t, 26 * t * t * (3 - 2 * t) * 0.6 + 10 * t * t * t, 0]; }), ends: [0, 2] }] },
  split: { set: 0, grow: [-10, 160], name: "SPLIT ROAD", tip: "PICK A SIDE, THEN IT JOINS UP", make: n => [-1, 1].map(d => ({ p: along(96 + n, t => { const e = Math.min(1, Math.min(t, 1 - t) * (96 + n) / 44); return d * 15 * e * e * (3 - 2 * e); }), ends: [0, 1] })) },
  gate: { set: 0, name: "CHECKPOINT", tip: "ADDS TIME, SAVES YOUR PLACE", make: () => [{ p: line(-14, 14), ends: [0, 1], gate: 1 }] },
  bridge: { set: 1, grow: [-16, 200], name: "BRIDGE", tip: "DRAW A ROAD UNDERNEATH IT", make: n => [{ p: line(-46 - n / 2, 46 + n / 2, hump(44 + n / 2, 20 + n / 2)), ends: [0, 1] }] },
  cross: { set: 1, name: "OVER AND UNDER", tip: "ONE ROAD OVER, ONE UNDER", make: () => [{ p: line(-36, 36, hump(34, 13)), ends: [0, 1] }, { p: line(-22, 22).map(q => [0, q[0], 0]), ends: [2, 3] }] },
  danger: { set: 1, name: "CROSSROADS", tip: "DANGER! KARTS FROM THE SIDE", make: () => [{ p: line(-22, 22), ends: [0, 1], warn: 1 }, { p: line(-22, 22).map(q => [0, q[0], 0]), ends: [2, 3], warn: 1 }] },
  jump: { set: 1, grow: [-8, 80], name: "GAP JUMP", tip: "HIT THE PAD OR FALL IN", make: n => [{ p: line(-34 - n / 2, 34 + n / 2), ends: [0, 1], jump: 11 + n / 2 }] },
  tunnel: { set: 1, grow: [-10, 300], name: "UNDERPASS", tip: "DIVES UNDER THE GROUND", make: n => [{ p: line(-42 - n / 2, 42 + n / 2, hump(42 + n / 2, 18 + n / 2, -1)), ends: [0, 1] }] },
  banked: { set: 1, grow: [0, 90], one: 1, name: "BANKED BEND", tip: "TIPS UP SO YOU CAN TAKE IT FLAT OUT", make: n => { const r = 30 + n; return [{ p: arc(-r * 0.64, r * 0.64, r, -Math.PI / 2, 0), ends: [0, 1], bank: 1 }]; } },
  cork: { set: 1, grow: [-4, 50], one: 1, name: "CORKSCREW", tip: "CLIMBS ROUND AND OVER ITSELF", make: n => [{ p: corkscrew(n), ends: [0, 1] }] },
  bumps: { set: 1, grow: [-28, 168], name: "BUMPS", tip: "BOING! GOOD FOR TRICKS", make: n => { const L = 84 + n, c = Math.max(2, Math.round(L / 28)); return [{ p: along(L, () => 0, t => 0.9 * sq(Math.sin(t * Math.PI * c))), ends: [0, 1] }]; } },
};
for (const k in PIECES) PIECES[k].lanes = PIECES[k].make(0);
const place = (pc, [x, y, z]) => { if (pc.f) y = -y; const c = Math.cos(pc.r), s = Math.sin(pc.r); return [pc.x + x * c - y * s, pc.y + x * s + y * c, z]; };
function lanesOf(pc) { return (pc.n ? PIECES[pc.t].make(pc.n) : PIECES[pc.t].lanes).map(l => ({ ...l, p: l.p.map(q => place(pc, q)) })); }
function portsOf(pc) {
  const o = []; for (const l of lanesOf(pc)) { const n = l.p.length, out = (a, b) => Math.atan2(a[1] - b[1], a[0] - b[0]);
    o[l.ends[0]] ??= { x: l.p[0][0], y: l.p[0][1], a: out(l.p[0], l.p[1]) }; o[l.ends[1]] ??= { x: l.p[n - 1][0], y: l.p[n - 1][1], a: out(l.p[n - 1], l.p[n - 2]) }; }
  if (pc.t === "finish") o.length = 1; return o;
}
function resample(p, gap) { const o = [p[0]]; let left = gap; for (let i = 1; i < p.length; i++) { let a = p[i - 1]; const b = p[i]; let d = Math.hypot(b[0] - a[0], b[1] - a[1]); while (d >= left && d > 0) { const t = left / d; a = a.map((v, j) => v + (b[j] - v) * t); o.push(a); d -= left; left = gap; } left -= d; } const e = p[p.length - 1], q = o[o.length - 1]; if (Math.hypot(e[0] - q[0], e[1] - q[1]) > gap * 0.4) o.push(e); else if (o.length > 1) o[o.length - 1] = e; return o; }
// The "magic" bit: turn a wobbly pen line into a road that leaves and arrives dead straight.
function joinPath(A, B, via) {
  const far = Math.hypot(A.x - B.x, A.y - B.y); if (far < 1.5) return [[A.x, A.y, 0], [B.x, B.y, 0]];
  const k = Math.min(14, far * 0.3), step = (P, d) => [P.x + Math.cos(P.a) * d, P.y + Math.sin(P.a) * d];
  let mid = via.filter(q => Math.hypot(q[0] - A.x, q[1] - A.y) > k + 6 && Math.hypot(q[0] - B.x, q[1] - B.y) > k + 6);
  if (!mid.length) { const m = far * 0.45, a = step(A, m), b = step(B, m); mid = [a, b]; }
  let p = resample([[A.x, A.y], step(A, k), ...mid, step(B, k), [B.x, B.y]], 4); const lock = 1;
  for (let round = 0; round < 160; round++) { const sharp = p.map((_, i) => bendAt(p, i) < 20); p = p.map((q, i) => { if (i <= lock || i >= p.length - 1 - lock) return q; const a = p[i - 1], b = p[i + 1]; if (round > 10 && !sharp.slice(Math.max(0, i - 5), i + 6).some(Boolean)) return q; return [0, 1].map(j => q[j] * 0.5 + (a[j] + b[j]) * 0.25); }); }
  return p.map(q => [q[0], q[1], 0]);
}
function bendAt(p, i) { const a = p[Math.max(0, i - 2)], b = p[i], c = p[Math.min(p.length - 1, i + 2)], u = Math.atan2(b[1] - a[1], b[0] - a[0]), v = Math.atan2(c[1] - b[1], c[0] - b[0]); let d = Math.abs(u - v); if (d > Math.PI) d = TAU - d; return d < 0.01 ? 999 : Math.hypot(c[0] - a[0], c[1] - a[1]) / 2 / d; }

// Turn a lane into half-pixel steps, each knowing its height, heading and what is painted there.
// How hard the road is turning here, from -1 (hard left) to 1 (hard right). Banking leans to match.
function leaning(p, i) { const a = p[Math.max(0, i - 24)], b = p[Math.min(p.length - 1, i + 24)], len = Math.max(8, (Math.min(p.length - 1, i + 24) - Math.max(0, i - 24)) / 2); let d = b.a - a.a; while (d > Math.PI) d -= TAU; while (d < -Math.PI) d += TAU; return Math.max(-1, Math.min(1, d / len * 55)); }
const stepCache = new Map();
function steps(lane) {
  const p = resample(lane.p, 0.5), n = p.length, out = p.map((q, i) => { const a = p[Math.max(0, i - 4)], b = p[Math.min(n - 1, i + 4)], s = i / 2, m = (n - 1) / 4; let k = "";
    if (lane.start && Math.abs(s - m - 4) < 3) k = "line"; if (lane.finish) k = Math.abs(s - 24) < 4 ? "line" : s > 50 ? "stop" : ""; if (lane.gate && Math.abs(s - m) < 1.6) k = "gate"; if (lane.warn) k = Math.abs(s - m) < 9 ? "box" : Math.abs(s - m) < 12 ? "stop" : "";
    if (lane.jump) { const d = (s - m) * (lane.rev ? -1 : 1), g = lane.jump; k = Math.abs(d) < g ? "gap" : Math.abs(d) < g + 3 ? "lip" : d < 0 && d > -g - 15 ? "pad" : ""; }
    return { x: q[0], y: q[1], z: q[2] || 0, w: 1, a: Math.atan2(b[1] - a[1], b[0] - a[0]), s, k }; });
  if (lane.bank) out.forEach((q, i) => { q.b = leaning(out, i); }); return out;
}
// Road shapes are worked out once and remembered, so a ten screen marathon stays quick to edit.
function cached(id, make) { let v = stepCache.get(id); if (!v) { if (stepCache.size > 500) stepCache.clear(); stepCache.set(id, v = make()); } return v.map(q => ({ ...q })); }
const hex = s => (255 << 24 | parseInt(s.slice(4, 6), 16) << 16 | parseInt(s.slice(2, 4), 16) << 8 | parseInt(s.slice(0, 2), 16)) >>> 0;
const C = {}; for (const [k, v] of Object.entries({ ink: "181018", bankA: "c8ccdc", bankA2: "b4b8ca", bankC: "5c5c70", road: "787888", roadB: "8c8c9c", deck: "9898ac", deckB: "a8a8bc", red: "e03038", white: "f8f8f8", yellow: "f8d830", orange: "f87818", wall: "606878", wallB: "485060", wood: "b87840", woodB: "a06030", woodC: "784420", pit: "382018", pitB: "583420", dark: "282838",
  g1: "58b840", g2: "50a838", g3: "78d050", g4: "389028", s1: "f0d088", s2: "e8c478", s3: "fff0b8", s4: "d0a058", w1: "3078d0", w2: "2868c0", w3: "80c8f8", foam: "e8f8ff", gs: "387828", ss: "c09858", ws: "205098", n1: "e8f0f8", n2: "dce8f4", n3: "ffffff", n4: "b0c8e0", p1: "686880", p2: "606078", p3: "787890", p4: "505068", ns: "a8b8d0", ps: "404058" })) C[k] = hex(v);
const roll = n => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
// Ground kinds: 0 grass, 1 sand, 2 water, 3 snow, 4 paving. Paints one screen, plus a little margin.
function layGround(px, w, h, ox, oy, tiles, gw, gh, kind) {
  const T = (x, y) => tiles[Math.max(0, Math.min(gh - 1, y)) * gw + Math.max(0, Math.min(gw - 1, x))], f = [0, 0, 0, 0, 0];
  for (let j = 0; j < h; j++) { const y = j + oy, v = y / 8 - 0.5, Y = Math.floor(v), b = v - Y; for (let i = 0; i < w; i++) {
    const x = i + ox, u = x / 8 - 0.5, X = Math.floor(u), a = u - X; f[0] = f[1] = f[2] = f[3] = f[4] = 0; f[T(X, Y)] += (1 - a) * (1 - b); f[T(X + 1, Y)] += a * (1 - b); f[T(X, Y + 1)] += (1 - a) * b; f[T(X + 1, Y + 1)] += a * b;
    const sea = f[2], n = (((x * 7 + y * 13 + (x >> 3) * 5 + (y >> 3) * 11) % 61) + 61) % 61, G = (x >> 4) + (y >> 4) & 1; let c, k = 0;
    if (sea > 0.5) { k = 2; const r = (((x + (y >> 2) * 5) % 16) + 16) % 16; c = sea < 0.64 ? C.foam : (y & 7) === 3 && r < 4 ? C.w3 : (x + y >> 4) & 1 ? C.w1 : C.w2; }
    else { let best = f[0]; for (const t of [1, 3, 4]) if (f[t] > best) { best = f[t]; k = t; } if (k === 0 && f[1] + sea > 0.42) k = 1;
      if (k === 1) c = f[1] + sea < 0.52 && f[0] > 0.3 ? C.s4 : n === 0 ? C.s3 : n === 30 ? C.s4 : G ? C.s1 : C.s2;
      else if (k === 3) c = best < 0.56 && sea < 0.1 ? C.n4 : n === 0 ? C.n3 : n === 30 ? C.n4 : G ? C.n1 : C.n2;
      else if (k === 4) c = (x & 15) === 0 || (y & 15) === 0 ? C.p4 : (x & 15) === 1 || (y & 15) === 1 ? C.p3 : G ? C.p1 : C.p2;
      else c = n === 0 ? C.g3 : n === 9 ? C.g4 : G ? C.g1 : C.g2; }
    const q = j * w + i; px[q] = c; kind[q] = k; } }
}
// Paints lanes onto the picture. Low roads first, then shadows, then anything up in the air.
function layRoad(px, w, h, lanes, kind, o = {}) {
  const HF = o.half ?? HALF, ED = o.edge ?? EDGE, ox = o.ox ?? 0, oy = o.oy ?? 0, rim = ED - HF, N = w * h, low = new Float32Array(N).fill(99), high = new Float32Array(N).fill(99), lowS = new Array(N), highS = new Array(N);
  for (const l of lanes) for (const q of l.steps) { if (q.z < -0.4 || q.x < ox - 24 || q.x > ox + w + 24 || q.y < oy - 24 || q.y > oy + h + 45) continue; const R = HF * q.w + rim + 1; const up = q.z > 0.3, D = up ? high : low, S = up ? highS : lowS, c = Math.cos(q.a), s = Math.sin(q.a), Y = q.y - oy - Math.max(0, q.z) * 5, QX = q.x - ox;
    for (let y = Math.floor(Y - R); y <= Y + R + 1; y++) for (let x = Math.floor(QX - R); x <= QX + R + 1; x++) { if (x < 0 || y < 0 || x >= w || y >= h) continue; const u = x - QX, v = y - Y, al = u * c + v * s, sd = v * c - u * s; if (al > 0.8 || al < -0.8 || Math.abs(sd) > R) continue; const i = y * w + x; const was = S[i], far = Math.abs(sd) / q.w + (q.k === "gap" ? 20 : 0), above = was && up ? q.z - was[0].z : 0; if (above > 0.6 || (above > -0.6 && far < D[i])) { D[i] = far; S[i] = [q, sd]; } } }
  const ink = (i, [q, sd], up) => { const X = i % w + ox, Y = (i / w | 0) + oy, half = HF * q.w, edge = half + rim, d = Math.abs(sd), wet = !up && kind && kind[i] === 2;
    if (q.k === "gap") return wet ? 0 : d > edge ? C.ink : d > edge - 1.5 ? C.pitB : C.pit;
    if (d > edge) return C.ink; if (q.k === "lip") return Math.floor((q.s + sd + 40) / 2) & 1 ? C.yellow : C.ink;
    if (d > half) return (q.s >> 2) & 1 ? C.red : C.white;
    if (q.k === "line") return (Math.floor(q.s / 2) + Math.floor((sd + 20) / 2)) & 1 ? C.white : C.ink;
    if (q.k === "gate") return Math.floor((sd + 60) / 2) & 1 ? C.orange : C.white; if (q.k === "pad" && d < 4) return Math.floor((q.s + d) / 2) & 1 ? C.yellow : C.orange;
    if (q.k === "box" && d < half) { if ((X + Y) % 6 === 0 || (X - Y + 60000) % 6 === 0) return C.yellow; }
    if (q.k === "stop" && sd > -half) return q.s % 3 < 1.5 ? C.white : C.dark;
    if (q.z < -0.12) return q.z < -0.32 ? C.ink : C.dark;
    if (d < 0.6 && q.s % 10 < 5 && !q.k && !o.plain) return C.yellow;
    if (wet) return q.s % 5 < 1 ? C.woodC : (q.s / 5 | 0) & 1 ? C.wood : C.woodB; const t = (q.s >> 3) & 1; if (q.b && Math.abs(q.b) > 0.12) { const e = -sd * Math.sign(q.b) / half; if (e > 0.62) return C.bankA; if (e > 0.2) return t ? C.deckB : C.bankA2; if (e < -0.5) return C.bankC; } return up ? t ? C.deck : C.deckB : t ? C.road : C.roadB; };
  for (let i = 0; i < N; i++) if (lowS[i]) { const c = ink(i, lowS[i], 0); if (c) px[i] = c; }
  const deep = new Map([[C.g1, C.gs], [C.g2, C.gs], [C.g3, C.gs], [C.g4, C.gs], [C.s1, C.ss], [C.s2, C.ss], [C.s3, C.ss], [C.w1, C.ws], [C.w2, C.ws], [C.w3, C.ws], [C.road, C.dark], [C.roadB, C.dark], [C.yellow, C.woodC], [C.white, C.wall], [C.red, C.woodC], [C.wood, C.woodC], [C.woodB, C.woodC], [C.n1, C.ns], [C.n2, C.ns], [C.n3, C.ns], [C.n4, C.ns], [C.p1, C.ps], [C.p2, C.ps], [C.p3, C.ps], [C.p4, C.ink], [C.foam, C.w2]]);
  for (let i = 0; i < N; i++) if (highS[i]) { const hi = Math.max(1, highS[i][0].z), j = i + Math.round(2 + 5 * hi) * w + Math.round(3 * hi); if (j < N && !highS[j] && i % w < w - 12 && !(lowS[j] && lowS[j][0].z > 0.01)) px[j] = deep.get(px[j]) ?? px[j]; }
  for (let i = 0; i < N; i++) if (highS[i]) { px[i] = ink(i, highS[i], 1); const t = Math.round(highS[i][0].z * 5); for (let q = 1; q <= t; q++) { const j = i + q * w; if (j >= N || highS[j] || (lowS[j] && lowS[j][0].z > 0.01)) break; px[j] = q === t ? C.ink : (i % w) % 4 ? C.wall : C.wallB; } }
  for (const l of lanes) l.steps.forEach((q, i) => { if (q.z < -0.4 && i % 8 < 3) { const x = Math.round(q.x) - ox, y = Math.round(q.y) - oy; if (x >= 0 && y >= 0 && x < w && y < h && !lowS[y * w + x] && !highS[y * w + x]) px[y * w + x] = C.white; } });
  return { low: lowS, high: highS };
}
