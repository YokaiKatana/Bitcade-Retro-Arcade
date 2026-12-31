"use strict";
// The course being built: what is on it, how the road is shaped, and painting it one screen at a time.
let S, world = null, screens = [], held = null;
const gw = () => S.cols * TX, gh = () => S.rows * TY, MW = () => S.cols * SW, MH = () => S.rows * SH;
const THEMES = [["HILLS", 0], ["BEACH", 1], ["CITY", 4], ["SNOW", 3]];
function blank(size = "normal", name = "MY COURSE") { const cols = { normal: 1, big: 2, long: 3 }[size], rows = size === "big" ? 2 : 1; return { v: 2, mode: size === "long" ? "race" : "loop", uid: Date.now() + Math.random(), name, size, cols, rows, id: 1, pieces: [], joins: [], fix: [], stuff: [], stamps: [], mods: [], tiles: new Array(cols * rows * TX * TY).fill(0), themes: new Array(cols * rows).fill(0), sky: 0, time: 0, wild: 1 }; }
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), same = (a, b) => a[0] === b[0] && a[1] === b[1];
const find = (s, id) => s.pieces.find(p => p.id === id), portAt = (s, [id, i]) => portsOf(find(s, id))[i];
function newJoin(s, a, b, via) { const A = portAt(s, a), B = portAt(s, b); return { a, b, via, A: [A.x, A.y], B: [B.x, B.y] }; }
function joinSteps(j) { const A = portAt(S, j.a), B = portAt(S, j.b), n = j.via.length + 1, id = [A.x, A.y, A.a, B.x, B.y, B.a, ...j.A, ...j.B, n, j.via.flat().reduce((h, v) => (h * 31 + v * 8) % 1e12, 7)].join(); return cached(id, () => steps({ p: joinPath(A, B, j.via.map((q, i) => { const t = (i + 1) / n; return [0, 1].map(k => q[k] + ((k ? A.y : A.x) - j.A[k]) * (1 - t) + ((k ? B.y : B.x) - j.B[k]) * t); })) })); }
const used = (p, i) => S.joins.some(j => (j.a[0] === p && j.a[1] === i) || (j.b[0] === p && j.b[1] === i));
const loose = () => { const fin = S.mode === "race"; return S.pieces.flatMap(p => portsOf(p).map((q, i) => ({ ...q, p: p.id, i }))).filter(q => !used(q.p, q.i) && !(fin && q.i === 0 && find(S, q.p).t === "start")); };

// Follow the road from the start line, either right round to the start again or on to a finish line.
function checkLap() {
  const st = S.pieces.find(p => p.t === "start"), race = S.mode === "race", fin = race && S.pieces.find(p => p.t === "finish"); if (!st) return { ok: 0, why: race ? "ADD A START LINE" : "ADD A START/FINISH LINE", dirs: {} };
  const link = (p, i) => { const j = S.joins.find(j => same(j.a, [p, i]) || same(j.b, [p, i])); return j && (same(j.a, [p, i]) ? [j.b, j, 0] : [j.a, j, 1]); };
  const nexts = ([p, i]) => PIECES[find(S, p).t].lanes.flatMap((l, n) => { const e = l.ends[0] === i ? 1 : l.ends[1] === i ? 0 : -1; if (e < 0 || l.finish) return []; const k = link(p, l.ends[e]); return k ? [{ to: k[0], lane: n, back: !e, join: k[1], jb: k[2] }] : []; });
  const key = q => q.join(), seen = new Map(), todo = [[st.id, 0]]; while (todo.length) { const q = todo.pop(); if (seen.has(key(q))) continue; const n = nexts(q); seen.set(key(q), n); n.forEach(k => todo.push(k.to)); }
  const goal = key([fin ? fin.id : st.id, 0]), good = new Set([goal]); for (let go = 1; go;) { go = 0; for (const [k, n] of seen) if (!good.has(k) && n.some(q => good.has(key(q.to)))) { good.add(k); go = 1; } }
  const dirs = {}; for (const [k, n] of seen) for (const q of n) if (good.has(key(q.to))) { dirs[`p${k.split(",")[0]}:${q.lane}`] = q.back ? -1 : 1; dirs["j" + q.join.a.join(":")] = q.jb ? -1 : 1; }
  const first = seen.get(key([st.id, 0])).some(q => good.has(key(q.to))); return { ok: first && (fin || !race) ? 1 : 0, why: race && !fin ? "ADD A FINISH LINE" : fin ? "START AND FINISH AREN'T JOINED YET" : "NOT A FULL LAP YET", st, fin, seen, good, key, dirs };
}
// Walk along the road from one spot, carrying on through whatever is joined to the end.
function walk(lanes, lane, i, way, far, visit, gone = 0) { for (; i >= 0 && i < lane.steps.length; i += way) { if (gone > far) return; visit(lane, i, gone); gone += 0.5; } const port = lane.ports[way > 0 ? 1 : 0]; for (const n of lanes) { if (n === lane || n.ghost || !!n.join === !!lane.join) continue; const e = n.ports.indexOf(port); if (e >= 0) walk(lanes, n, e ? n.steps.length - 1 : 0, e ? -1 : 1, far, visit, gone); } }
// Width and height marks blend into each other along the road.
function bendRoad(lanes) {
  const sum = new Map(), lean = new Map(); for (const m of S.mods) { const l = lanes.find(l => l.key === m.key && !l.ghost); if (!l) continue; const i = Math.round(m.u * (l.steps.length - 1)); for (const way of [1, -1]) walk(lanes, l, i, way, 44, (n, j, d) => { if (way < 0 && !d) return; const q = n.steps[j], t = clamp((44 - d) / 34, 0, 1), f = t * t * (3 - 2 * t); let o = sum.get(q); if (!o) sum.set(q, o = [0, 0, 0]); o[0] += f; o[1] += f * m.w; o[2] += f * m.h; if (m.b) (lean.get(n) || lean.set(n, new Map()).get(n)).set(j, (lean.get(n).get(j) || 0) + f * m.b); }); }
  for (const [q, [f, w, h]] of sum) { const d = Math.max(1, f); q.w = 1 + w / d; q.hill = h / d; q.z += q.hill; }
  for (const [l, at] of lean) for (const [j, b] of at) { const q = l.steps[j], v = b / Math.max(1, sum.get(q)[0]) * leaning(l.steps, j); if (Math.abs(v) > Math.abs(q.b || 0)) q.b = v; }
}
// Where do two roads meet at the same height?
function crossings(lanes) {
  const cells = new Map(), out = [], reach = (lane, i) => i < 12 || i > lane.steps.length - 16; let id = 0;
  lanes.forEach((L, n) => { if (L.ghost) return; for (let i = 0; i + 4 < L.steps.length; i += 4) { const a = L.steps[i], b = L.steps[i + 4], cx = a.x >> 3, cy = a.y >> 3;
    for (let y = cy - 1; y <= cy + 1; y++) for (let x = cx - 1; x <= cx + 1; x++) for (const [m, j, c, d] of cells.get(x + y * 9973) || []) { const M = lanes[m]; if (Math.abs(a.x - c.x) > 5 || Math.abs(a.y - c.y) > 5 || (n === m ? i - j < 50 : L.piece && L.piece === M.piece)) continue;
      const D = (b.x - a.x) * (d.y - c.y) - (b.y - a.y) * (d.x - c.x); if (Math.abs(D) < 0.6) continue; const t = ((c.x - a.x) * (d.y - c.y) - (c.y - a.y) * (d.x - c.x)) / D, w = ((c.x - a.x) * (b.y - a.y) - (c.y - a.y) * (b.x - a.x)) / D; if (t < 0 || t > 1 || w < 0 || w > 1 || Math.abs(a.z - c.z) > 0.7 || a.z < -0.3 || c.z < -0.3 || a.k === "gap" || c.k === "gap") continue;
      if (n !== m && reach(L, i) && reach(M, j) && L.ports.some(p => M.ports.includes(p))) continue; const X = a.x + (b.x - a.x) * t, Y = a.y + (b.y - a.y) * t; if (out.some(o => Math.hypot(o.x - X, o.y - Y) < 5)) continue;
      const r = [{ lane: M, i: j }, { lane: L, i }]; if (M.key > L.key) r.reverse(); out.push({ x: X, y: Y, roads: r, sin: Math.max(0.35, Math.abs(Math.sin(a.a - c.a))) }); }
    const k = cx + cy * 9973; if (!cells.has(k)) cells.set(k, []); cells.get(k).push([n, i, a, b]); } });
  const spare = [...S.fix]; for (const c of out) { let best = null, d = 45; for (const f of spare) if (f.a === c.roads[0].lane.key && f.b === c.roads[1].lane.key) { const e = Math.hypot(f.x - c.x, f.y - c.y); if (e < d) { d = e; best = f; } } if (best) { spare.splice(spare.indexOf(best), 1); best.x = c.x; best.y = c.y; c.fix = best; } }
  return out;
}
function shape(lanes, cross) {
  for (const c of cross) { const f = c.fix; if (!f) continue; const reach = 9 / c.sin;
    if (f.kind === "cross") { for (const r of c.roads) for (const way of [-1, 1]) walk(lanes, r.lane, r.i, way, reach + 3, (l, i, d) => { const q = l.steps[i]; if (!q.k || q.k === "stop") q.k = d < reach ? "box" : "stop"; }); continue; }
    const r = c.roads[f.top], o0 = c.roads[1 - f.top], other = o0.lane.steps[o0.i], flat = Math.min(26, 5 + reach * Math.max(1, other.w)), over = f.kind === "over", goal = over ? other.z + 1 : other.z - 1;
    for (const way of [-1, 1]) { let edge = flat + 24; walk(lanes, r.lane, r.i, way, edge + 9, (l, i, d) => { for (const o of cross) if (o !== c) o.roads.forEach((q, n) => { if (q.lane === l && Math.abs(q.i - i) < 2 && !(o.fix && o.fix.kind === f.kind && o.fix.top === n)) edge = Math.min(edge, Math.max(flat + 5, d - 9)); }); });
      walk(lanes, r.lane, r.i, way, edge, (l, i, d) => { const q = l.steps[i], t = Math.min(1, (edge - d) / (edge - flat)), z = q.z + (goal - q.z) * t; q.z = over ? Math.max(q.z, z) : Math.min(q.z, z); }); }
  }
}
// Banking flows along the road. Banks that lean the same way join up, and every bank eases in and out over the road around it.
const NOBANK = new Set(["jump", "fork", "split", "danger", "cross", "cork"]), BADBANK = new Set(["gap", "lip", "pad", "box", "stop"]), ease = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
function bankFlow(lanes, cross) {
  if (!lanes.some(l => l.steps.some(q => q.b))) return; const GAP = 8, all = [], ends = new Map();
  for (const l of lanes) { if (l.ghost) continue; const n = Math.max(2, Math.ceil((l.steps.length - 1) / GAP) + 1); l.knots = Array.from({ length: n }, (_, i) => { const at = Math.round(i / (n - 1) * (l.steps.length - 1)), q = l.steps[at]; let v = 0; for (let j = Math.max(0, at - 4); j <= Math.min(l.steps.length - 1, at + 4); j++) if (Math.abs(l.steps[j].b || 0) > Math.abs(v)) v = l.steps[j].b; return { v, q, turn: leaning(l.steps, at), off: NOBANK.has(l.piece?.t) || BADBANK.has(q.k) || q.z < -0.05, near: [], gap: Math.max(0.5, (l.steps.length - 1) / 2 / (n - 1)) }; }); all.push(...l.knots); l.knots.forEach((k, i) => { if (i) { k.near.push([l.knots[i - 1], 1, 0]); l.knots[i - 1].near.push([k, 1, 1]); } });
    l.ports.forEach((p, e) => { if (!ends.has(p)) ends.set(p, []); ends.get(p).push([l, e]); }); }
  for (const list of ends.values()) for (const [a, e] of list) for (const [b, f] of list) if (a !== b && !!a.join !== !!b.join) a.knots[e ? a.knots.length - 1 : 0].near.push([b.knots[f ? b.knots.length - 1 : 0], e === f ? -1 : 1, e]);
  for (const c of cross) for (const r of c.roads) { const l = r.lane; l.knots.forEach((k, i) => { if (Math.abs(i / (l.knots.length - 1) * (l.steps.length - 1) - r.i) < 44) k.off = true; }); }
  for (const k of all) if (k.off) k.v = 0;
  // look along the road one way for the next bank, remembering which way round we are facing
  const seek = (k, way, far) => { let sign = 1, d = 0, now = k, dir = way; for (let i = 0; i < 60 && d < far; i++) { const n = now.near.find(([, , w]) => w === dir); if (!n) return null; if (n[1] < 0) { sign = -sign; dir = 1 - dir; } now = n[0]; d += now.gap; if (now.off || now === k) return null; if (Math.abs(now.v) > 0.3) return { v: now.v * sign, d }; if (now.turn * sign * k.want < -0.45) return null; } return null; };
  const fill = []; for (const k of all) { if (k.off || Math.abs(k.v) > 0.3) continue; k.want = 0; const a = seek(k, 0, 90), b = seek(k, 1, 90); if (!a || !b || a.v * b.v < 0 || a.d + b.d > 130 || k.turn * a.v < -0.3) continue; fill.push([k, (a.v * b.d + b.v * a.d) / (a.d + b.d)]); } for (const [k, v] of fill) k.v = v;
  // spread each bank outwards, then soften
  const REACH = 46, spread = all.map(k => { let P = Math.max(0, k.v), N = Math.max(0, -k.v); const seen = new Map([[k, 1]]); let edge = [[k, 1, 0]]; while (edge.length) { const next = []; for (const [n, s, d] of edge) for (const [m, t] of n.near) { const D = d + (m.gap + n.gap) / 2; if (seen.has(m) || D > REACH) continue; seen.set(m, 1); const v = m.v * s * t, w = ease(1 - D / REACH); if (v > 0) P = Math.max(P, v * w); else N = Math.max(N, -v * w); next.push([m, s * t, D]); } edge = next; } return P - N; }); all.forEach((k, i) => { k.v = spread[i]; });
  for (let p = 0; p < 6; p++) { const soft = all.map(k => { let sum = k.v * 2, w = 2; for (const [m, t] of k.near) { sum += m.v * t; w++; } return sum / w; }); all.forEach((k, i) => { k.v = soft[i]; }); }
  // and settle flat before jumps, junctions and tunnels
  const flat = new Map(), todo = all.filter(k => k.off); for (const k of todo) flat.set(k, 0); for (let i = 0; i < todo.length; i++) { const k = todo[i], d = flat.get(k); if (d > 40) continue; for (const [m] of k.near) { const D = d + (m.gap + k.gap) / 2; if (D < (flat.get(m) ?? 99)) { flat.set(m, D); todo.push(m); } } } for (const [k, d] of flat) k.v *= ease((d - 3) / 32);
  for (const l of lanes) if (l.knots) { const K = l.knots, m = (K.length - 1) / (l.steps.length - 1); l.steps.forEach((q, i) => { const u = i * m, a = Math.min(K.length - 2, Math.floor(u)), f = u - a; q.b = K[a].v * (1 - f) + K[a + 1].v * f; }); l.knots = null; }
}
const spotOn = q => ({ x: q.x, y: q.y - Math.max(0, q.z) * 5 });
function roadAt(x, y, spare = 2) { let best = null, d = 99; for (const l of world.lanes) { if (l.ghost) continue; for (let i = 0; i < l.steps.length; i += 2) { const q = l.steps[i]; if (q.z < -0.4 || Math.abs(q.x - x) > 30) continue; const e = Math.hypot(q.x - x, q.y - Math.max(0, q.z) * 5 - y) - q.w * HALF - 2 - q.z * 0.5; if (e < d) { d = e; best = { lane: l, i, q }; } } } return d < spare ? best : null; }
function anchor(o) { // stick a thing to the road under it, so it moves when the road does
  const r = roadAt(o.x, o.y); delete o.key; if (!r) return o; const { q } = r, dx = o.x - q.x, dy = o.y - (q.y - Math.max(0, q.z) * 5), lim = HALF * q.w - (o.t === "boost" ? 3 : 2); o.key = r.lane.key; o.u = r.i / (r.lane.steps.length - 1); o.side = clamp(dy * Math.cos(q.a) - dx * Math.sin(q.a), -lim, lim); return o;
}
let dirty = 0;
function rebuild() {
  const lap = checkLap(), lanes = []; S.mods = S.mods.filter(m => Math.abs(m.w) > 0.01 || m.h > 0.01 || m.b > 0.01);
  for (const p of S.pieces) lanesOf(p).forEach((l, n) => { const key = `p${p.id}:${n}`, rev = l.jump && lap.dirs[key] < 0; lanes.push({ steps: cached([p.t, n, p.x, p.y, p.r, p.f, p.n || 0, rev].join(), () => steps({ ...l, rev })), piece: p, n, key, ports: l.ends.map(e => p.id + ":" + e) }); });
  for (const j of S.joins) lanes.push({ steps: joinSteps(j), join: j, key: "j" + j.a.join(":"), ports: [j.a.join(":"), j.b.join(":")] });
  bendRoad(lanes); const cross = crossings(lanes); shape(lanes, cross); bankFlow(lanes, cross);
  if (held?.on && held.t) lanesOf(held).forEach((l, n) => lanes.push({ steps: steps(l), ghost: 1, key: "ghost" + n, ports: [] }));
  const gates = [], tight = []; for (const l of lanes) { if (l.ghost) continue; l.steps.forEach((q, i) => { const o = l.steps[i - 1]; if (S.size === "long" && o && Math.floor(o.x / SW) !== Math.floor(q.x / SW) && q.z > -0.4) { gates.push(q); for (let k = -3; k <= 3; k++) if (l.steps[i + k]) l.steps[i + k].k = "gate"; } }); if (l.piece?.t === "gate") gates.push(l.steps[l.steps.length >> 1]);
    if (l.join) { let worst = 11, w = null; for (let i = 16; i < l.steps.length - 16; i += 8) { const a = l.steps[i - 8].a, b = l.steps[i + 8].a; let d = Math.abs(a - b) % TAU; if (d > Math.PI) d = TAU - d; const r = d < 0.02 ? 99 : 8 / d; if (r < worst) { worst = r; w = l.steps[i]; } } if (w) tight.push(w); } }
  const by = new Map(lanes.map(l => [l.key, l])); for (const o of S.stuff) { const l = o.key && by.get(o.key); if (!l) { delete o.key; o.q = null; continue; } const q = l.steps[Math.round(o.u * (l.steps.length - 1))]; o.q = { a: q.a + ((lap.dirs[o.key] || 1) < 0 ? Math.PI : 0), z: q.z, under: 0 }; o.x = q.x - Math.sin(q.a) * o.side; o.y = q.y + Math.cos(q.a) * o.side - Math.max(0, q.z) * 5; }
  // Note which screens actually changed, so only those get repainted.
  const n = S.cols * S.rows, sig = new Int32Array(n).fill(S.wild ? 7 : 8), add = (x, y, v) => { for (const Y of new Set([Math.floor((y - 45) / SH), Math.floor((y + 26) / SH)])) for (const X of new Set([Math.floor((x - 26) / SW), Math.floor((x + 26) / SW)])) if (X >= 0 && Y >= 0 && X < S.cols && Y < S.rows) { const k = Y * S.cols + X; sig[k] = Math.imul(sig[k], 33) ^ v; } };
  for (const l of lanes) for (let i = 0; i < l.steps.length; i += 3) { const q = l.steps[i]; add(q.x, q.y, Math.imul(q.x * 8 | 0, 73856093) ^ Math.imul(q.y * 8 | 0, 19349663) ^ Math.imul(q.z * 40 | 0, 83492791) ^ Math.imul(q.w * 40 | 0, 2654435) ^ Math.imul((q.b || 0) * 20 | 0, 40503) ^ (q.k ? q.k.charCodeAt(0) * 977 + q.k.length : 0)); }
  for (const o of S.stamps) add(o.x, o.y, Math.imul(o.x | 0, 7919) ^ Math.imul(o.y | 0, 104729)); const W8 = gw(); S.tiles.forEach((t, i) => { if (t) add((i % W8) * 8 + 4, Math.floor(i / W8) * 8 + 4, i * 5 + t); else { const k = Math.floor(i / W8 / TY) * S.cols + Math.floor(i % W8 / TX); sig[k] = Math.imul(sig[k], 33) ^ i * 5; } });
  const folds = []; for (const j of S.joins) { const A = portAt(S, j.a), B = portAt(S, j.b), dx = B.x - A.x, dy = B.y - A.y, d = Math.hypot(dx, dy); if (d > 2 && d < 60 && dx * Math.cos(A.a) + dy * Math.sin(A.a) < -d * 0.5 && dx * Math.cos(B.a) + dy * Math.sin(B.a) > d * 0.5) folds.push({ x: (A.x + B.x) / 2, y: (A.y + B.y) / 2 }); }
  world = { lanes, lap, cross, gates, tight, folds, loose: loose(), sig, len: Math.round(lanes.reduce((a, l) => a + l.steps.length / 2, 0)) }; if (screens.length !== n) screens = Array.from({ length: n }, () => ({})); dirty = 1; Shelf.later();
}
const WILD = [art.tree, art.palm, null, art.pine, art.tower];
function paintScreen(n) {
  const s = screens[n]; if (s.sig === world.sig[n] && s.cv) return s; s.sig = world.sig[n]; s.cv ??= canvas(SW, SH); const g = s.cv.getContext("2d"), w = SW + PAD * 2, h = SH + PAD * 2, ox = (n % S.cols) * SW - PAD, oy = Math.floor(n / S.cols) * SH - PAD, img = new ImageData(w, h), px = new Uint32Array(img.data.buffer), kind = new Uint8Array(w * h);
  layGround(px, w, h, ox, oy, S.tiles, gw(), gh(), kind); const { low, high } = layRoad(px, w, h, world.lanes, kind, { ox, oy }); g.putImageData(img, -PAD, -PAD); s.high = high; s.low = low;
  if (S.wild) { const buried = world.lanes.flatMap(l => l.steps.filter((q, i) => i % 12 === 0 && q.z < -0.4)); for (let i = 0; i < 260; i++) { const e = i + n * 700, x = Math.floor(roll(e) * (SW - 14)), y = Math.floor((i + roll(e + 500)) / 260 * (SH - 24)), at = (u, v) => (y + v + PAD) * w + x + u + PAD, k = kind[at(5, 10)], im = WILD[k]; if (!im || (k === 1 && i % 3) || (k === 4 && i % 4) || (k === 3 && i % 2)) continue; let ok = 1;
    for (let v = -3; v < im.height + 4 && ok; v += 2) for (let u = -3; u < im.width + 4; u += 2) { const q = at(u, v); if (low[q] || high[q] || kind[q] === 2) { ok = 0; break; } } const X = x + ox + PAD + 5, Y = y + oy + PAD + im.height; if (ok && buried.some(q => Math.hypot(q.x - X, q.y - Y + 6) < 12)) ok = 0; if (ok && S.stamps.some(o => Math.abs(o.x - X) < 16 && Math.abs(o.y - Y) < 16)) ok = 0; if (ok) g.drawImage(im, x, y); } }
  return s;
}
const hidden = (x, y) => { const X = Math.floor(x / SW), Y = Math.floor(y / SH), s = X >= 0 && Y >= 0 && X < S.cols && Y < S.rows && screens[Y * S.cols + X]; return s && s.high ? s.high[(Math.floor(y) - Y * SH + PAD) * (SW + PAD * 2) + Math.floor(x) - X * SW + PAD] : 0; };

// Courses saved before there were two modes: work out which one each was meant to be.
const modeOf = s => { if (s.pieces.some(p => p.t === "finish")) return "race"; const st = s.pieces.find(p => p.t === "start"), shut = st && s.joins.some(j => same(j.a, [st.id, 0]) || same(j.b, [st.id, 0])); return s.size === "long" && !shut ? "race" : "loop"; };
// Courses are kept on a shelf in this browser. Whatever is open is saved as you go.
const Shelf = {
  key: "pixel-kart-run-courses", list: [], timer: 0,
  pack: s => ({ ...s, tiles: s.tiles.join(""), stuff: s.stuff.map(({ q, ...o }) => o) }), open: s => ({ ...s, mode: s.mode || modeOf(s), tiles: [...s.tiles].map(Number) }),
  load() { let d = null; try { d = JSON.parse(localStorage.getItem(this.key)); } catch { } this.list = (d?.list || []).filter(s => s && s.v === 2 && s.pieces?.every(p => PIECES[p.t]));
    try { const o = JSON.parse(localStorage.getItem("pixel-kart-run-builder")); if (!d && o?.pieces?.length) { const s = blank("normal", "MY FIRST TRACK"); Object.assign(s, { id: o.id, pieces: o.pieces, joins: o.joins, fix: o.fix || [] }); for (let y = 0; y < TY; y++) for (let x = 0; x < TX; x++) s.tiles[y * TX + x] = o.tiles[y * 51 + x] || 0; this.list.push(this.pack(s)); } } catch { }
    const s = this.list.find(s => s.uid === d?.cur) || this.list[0]; return s ? this.open(s) : null; },
  later() { clearTimeout(this.timer); this.timer = setTimeout(() => this.now(), 400); },
  now() { clearTimeout(this.timer); if (!S) return; const p = this.pack(S), i = this.list.findIndex(s => s.uid === S.uid); if (i >= 0) this.list[i] = p; else if (S.pieces.length || S.keep) this.list.push(p); this.write(); },
  write() { try { localStorage.setItem(this.key, JSON.stringify({ cur: S.uid, list: this.list })); this.bad = 0; } catch { this.bad = 1; } },
};
addEventListener("pagehide", () => Shelf.now());
