"use strict";
// Looks after the arcade's pieces: the engine room, and one piece for each game. Pieces are kept by fingerprint, so an update
// only fetches what changed, two versions can sit side by side, and going back to the last good one is always possible.
const fs = require("fs"), path = require("path"), zlib = require("zlib"), crypto = require("crypto");
const newer = (a, b) => { const x = String(a).split(".").map(Number), y = String(b).split(".").map(Number); for (let i = 0; i < 3; i++) if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) > (y[i] || 0); return false; };
const VERSION = /^\d{1,4}\.\d{1,4}\.\d{1,4}$/, NAME = /^(?!.*\.\.)[A-Za-z0-9_-][A-Za-z0-9_./-]*$/, FILE = /^parts\/[A-Za-z0-9_-]+\.pack$/, SHA = /^[a-f0-9]{64}$/, ID = /^[a-z0-9_]{1,24}$/, BIGGEST = 64 * 1024 * 1024;
const goodSet = s => !!s && VERSION.test(s.version) && SHA.test(s.core) && !!s.games && typeof s.games === "object" && Object.entries(s.games).every(([id, h]) => ID.test(id) && SHA.test(h));
class Library {
  constructor({ builtIn, home, runtime, base, get }) {
    Object.assign(this, { builtIn, home, runtime, base, get, line: Promise.resolve() }); this.dir = path.join(home, "pieces"); this.file = path.join(home, "library.json"); let first = false;
    this.own = JSON.parse(fs.readFileSync(path.join(builtIn, "set.json"), "utf8")); this.state = { set: null, last: null, next: null, trying: false, bad: [], want: [], gone: [] };
    try { const s = JSON.parse(fs.readFileSync(this.file, "utf8")); for (const k of ["set", "last", "next"]) if (goodSet(s[k])) this.state[k] = s[k]; this.state.trying = !!s.trying; if (Array.isArray(s.bad)) this.state.bad = s.bad.filter(v => VERSION.test(v)); if (s.want === "all" || Array.isArray(s.want)) this.state.want = s.want; if (Array.isArray(s.gone)) this.state.gone = s.gone; } catch { first = true; }
    if (first && (fs.existsSync(path.join(home, "packs.json")) || fs.existsSync(path.join(home, "Local Storage")))) this.state.want = "all"; // came from the old app, which had every game
  }
  save() { fs.mkdirSync(this.home, { recursive: true }); const t = this.file + ".new"; fs.writeFileSync(t, JSON.stringify(this.state)); fs.renameSync(t, this.file); }
  piece(sha) { for (const d of [path.join(this.dir, sha), path.join(this.builtIn, "pieces", sha)]) if (fs.existsSync(d)) return d; return null; }
  whole(s) { return !!s && [s.core, ...Object.values(s.games)].every(h => this.piece(h)); }
  // Pick the set to run. One that never got as far as saying hello is not tried twice.
  choose() {
    const s = this.state; if (s.trying) { if (s.set) s.bad.push(s.set.version); s.trying = false; s.set = s.last; s.last = null; s.next = null; } if (s.next) { if (this.whole(s.next)) { s.last = s.set; s.set = s.next; s.trying = true; } s.next = null; }
    if (s.set && !this.whole(s.set)) { const lost = Object.keys(s.set.games).filter(id => !this.piece(s.set.games[id])); if (this.piece(s.set.core)) for (const id of lost) delete s.set.games[id]; else { this.wish(Object.keys(s.set.games)); s.set = null; s.trying = false; } if (s.set) this.wish(lost); }
    if (s.set && newer(this.own.version, s.set.version)) { this.wish(Object.keys(s.set.games)); s.set = null; s.trying = false; } // a newer installer was put in: start from that, and fetch the rest again
    if (!s.set) { s.set = JSON.parse(JSON.stringify(this.own)); for (const id of s.gone || []) delete s.set.games[id]; } this.save(); this.index(); return { version: s.set.version, trying: s.trying };
  }
  wish(ids) { const s = this.state; if (s.want === "all") return; s.want = [...new Set([...s.want, ...ids])]; }
  index() { this.map = new Map(); const walk = (root, d) => { for (const e of fs.readdirSync(path.join(root, d), { withFileTypes: true })) { const f = d ? d + "/" + e.name : e.name; if (e.isDirectory()) walk(root, f); else if (e.isFile() && !this.map.has(f)) this.map.set(f, path.join(root, f)); } }; for (const h of [this.state.set.core, ...Object.values(this.state.set.games)]) walk(this.piece(h), ""); }
  find(name) { return this.map.get(name) || null; }
  about() { const s = this.state, have = Object.keys(s.set.games); return { have, want: s.want === "all" ? "all" : s.want.filter(id => !have.includes(id)) }; }
  hello() { if (this.state.trying) { this.state.trying = false; this.save(); } this.tidy(); }
  failed() { return this.state.trying; }
  tidy() { const s = this.state, keep = new Set(); for (const q of [s.set, s.last, s.next]) if (q) for (const h of [q.core, ...Object.values(q.games)]) keep.add(h); let list = []; try { list = fs.readdirSync(this.dir); } catch { } for (const h of list) if (!keep.has(h)) fs.rmSync(path.join(this.dir, h), { recursive: true, force: true }); if (s.want !== "all") for (const f of ["packs", "packs.json"]) fs.rmSync(path.join(this.home, f), { recursive: true, force: true }); }
  async catalog() { const t = JSON.parse((await this.get(this.base + "catalog.json", 262144)).toString("utf8")); const ok = p => p && FILE.test(p.file) && SHA.test(p.sha256); if (!VERSION.test(t.version) || !ok(t.core) || !t.games || !Object.entries(t.games).every(([id, p]) => ID.test(id) && ok(p))) throw new Error("odd list"); return t; }
  async bring(p, on) {
    if (this.piece(p.sha256)) return; const raw = await this.get(this.base + p.file, BIGGEST, on); if (crypto.createHash("sha256").update(raw).digest("hex") !== p.sha256) throw Object.assign(new Error("hash"), { say: "THE DOWNLOAD WAS DAMAGED. TRY AGAIN" });
    const files = JSON.parse(zlib.gunzipSync(raw, { maxOutputLength: BIGGEST * 2 }).toString("utf8")).files; fs.mkdirSync(this.dir, { recursive: true }); const tmp = path.join(this.dir, "new-" + process.pid), end = path.join(this.dir, p.sha256); fs.rmSync(tmp, { recursive: true, force: true }); fs.mkdirSync(tmp);
    try { for (const [name, data] of Object.entries(files)) { if (!NAME.test(name)) throw new Error("bad name"); const f = path.join(tmp, name); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, Buffer.from(data, "base64")); } fs.renameSync(tmp, end); } catch (e) { fs.rmSync(tmp, { recursive: true, force: true }); throw Object.assign(e, { say: e.code === "ENOSPC" ? "THE DISK IS FULL" : "COULDN'T SAVE IT" }); }
  }
  // One job at a time, and trouble always comes back as words
  queue(job) { const r = this.line.then(job).catch(e => ({ ok: false, why: e.say || "COULDN'T REACH GITHUB. TRY LATER" })); this.line = r; return r; }
  async upgrade(t, extra = []) { const s = this.state, from = s.next || s.set, ids = new Set([...Object.keys(from.games), ...extra]); await this.bring(t.core); const games = {}; for (const id of ids) if (t.games[id]) { await this.bring(t.games[id]); games[id] = t.games[id].sha256; } s.next = { version: t.version, core: t.core.sha256, games }; s.bad = s.bad.filter(v => v !== t.version); this.save(); }
  check() { return this.line.then(async () => { const t = await this.catalog(), now = this.state.next || this.state.set; if (!newer(t.version, now.version)) return { found: false }; return { found: true, version: t.version, notes: String(t.notes || "").slice(0, 40), reinstall: newer(t.minRuntime || "0.0.0", this.runtime) }; }); }
  fetch() { return this.queue(async () => { const t = await this.catalog(); if (newer(t.minRuntime || "0.0.0", this.runtime)) return { ok: false, why: "THIS ONE NEEDS THE NEW INSTALLER" }; if (!newer(t.version, (this.state.next || this.state.set).version)) return this.state.next ? { ok: true, version: this.state.next.version } : { ok: false, why: "YOU HAVE THE NEWEST VERSION" }; await this.upgrade(t); return { ok: true, version: t.version }; }); }
  getGame(id, on) {
    return this.queue(async () => {
      const s = this.state; if (!ID.test(id)) return { ok: false, why: "NEVER HEARD OF IT" }; const kept = sha => { s.gone = (s.gone || []).filter(x => x !== id); if (s.want !== "all") s.want = s.want.filter(x => x !== id); return sha; }; const now = s.next || s.set; if (now.games[id]) { kept(); this.save(); return { ok: true, restart: !!s.next }; }
      if (!s.next && now.version === this.own.version && now.core === this.own.core && this.own.games[id] && this.piece(this.own.games[id])) { now.games[id] = kept(this.own.games[id]); this.save(); this.index(); return { ok: true }; } // it came with the app
      const t = await this.catalog(); if (!t.games[id]) return { ok: false, why: "THAT GAME ISN'T IN THE SHOP" }; if (newer(now.version, t.version)) return { ok: false, why: "THE SHOP IS RESTOCKING. TRY IN 5 MINUTES" };
      if (newer(t.version, now.version)) { if (newer(t.minRuntime || "0.0.0", this.runtime)) return { ok: false, why: "THE SHOP NEEDS THE NEW INSTALLER" }; await this.upgrade(t, [id]); kept(); this.save(); return { ok: true, restart: true }; }
      await this.bring(t.games[id], on); now.games[id] = kept(t.games[id].sha256); this.save(); if (!s.next) this.index(); return { ok: true, restart: !!s.next };
    });
  }
  removeGame(id) { return this.queue(async () => { const s = this.state; for (const q of [s.set, s.next]) if (q) delete q.games[id]; if (this.own.games[id]) s.gone = [...new Set([...(s.gone || []), id])]; if (s.want !== "all") s.want = s.want.filter(x => x !== id); this.save(); this.index(); return { ok: true }; }); }
  gotAll() { if (this.state.want === "all") { this.state.want = []; this.save(); } }
}
module.exports = { Library, newer };
