"use strict";
// Looks after the game packs. The arcade comes with one built in, and newer ones land in the user's own folder,
// so an update never needs the installer or a password.
const fs = require("fs"), path = require("path"), zlib = require("zlib"), crypto = require("crypto");
const newer = (a, b) => { const x = String(a).split(".").map(Number), y = String(b).split(".").map(Number); for (let i = 0; i < 3; i++) if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) > (y[i] || 0); return false; };
const VERSION = /^\d{1,4}\.\d{1,4}\.\d{1,4}$/, NAME = /^(?!.*\.\.)[A-Za-z0-9_-][A-Za-z0-9_./-]*$/, BIGGEST = 64 * 1024 * 1024;
class Packs {
  constructor({ builtIn, home, runtime, base, get }) { Object.assign(this, { builtIn, runtime, base, get }); this.dir = path.join(home, "packs"); this.file = path.join(home, "packs.json"); this.state = { bad: [], trying: null }; try { const s = JSON.parse(fs.readFileSync(this.file, "utf8")); this.state = { bad: Array.isArray(s.bad) ? s.bad : [], trying: s.trying || null }; } catch { } }
  save() { fs.mkdirSync(path.dirname(this.file), { recursive: true }); const t = this.file + ".new"; fs.writeFileSync(t, JSON.stringify(this.state)); fs.renameSync(t, this.file); }
  static read(dir) { try { return /BITCADE_VERSION\s*=\s*"([\d.]+)"/.exec(fs.readFileSync(path.join(dir, "version.js"), "utf8"))[1]; } catch { return "0.0.0"; } }
  // The newest pack that has not let us down. A pack that never got as far as saying hello is skipped next time.
  choose() { const s = this.state; if (s.trying) { s.bad.push(s.trying); s.trying = null; this.save(); } let best = { dir: this.builtIn, version: Packs.read(this.builtIn), own: true }; let list = []; try { list = fs.readdirSync(this.dir); } catch { } for (const v of list) if (VERSION.test(v) && !s.bad.includes(v) && newer(v, best.version) && fs.existsSync(path.join(this.dir, v, "index.html"))) best = { dir: path.join(this.dir, v), version: v, own: false }; if (!best.own) { s.trying = best.version; this.save(); } this.now = best; return best; }
  hello() { if (this.state.trying) { this.state.trying = null; this.save(); this.tidy(); } }
  failed() { return !!this.state.trying; }
  tidy() { let list = []; try { list = fs.readdirSync(this.dir); } catch { return; } const keep = list.filter(v => VERSION.test(v) && !this.state.bad.includes(v)).sort((a, b) => newer(a, b) ? -1 : 1).slice(0, 2); for (const v of list) if (!keep.includes(v)) fs.rmSync(path.join(this.dir, v), { recursive: true, force: true }); }
  async check() { const t = JSON.parse((await this.get(this.base + "latest.json", 65536)).toString("utf8")); if (!VERSION.test(t.version) || !/^[A-Za-z0-9_-][A-Za-z0-9._-]*$/.test(t.file) || !/^[a-f0-9]{64}$/.test(t.sha256)) throw new Error("odd list"); this.latest = t; const got = fs.existsSync(path.join(this.dir, t.version, "index.html")) && !this.state.bad.includes(t.version); if (!newer(t.version, this.now.version)) return { found: false }; return { found: true, version: t.version, notes: String(t.notes || "").slice(0, 40), reinstall: newer(t.minRuntime || "0.0.0", this.runtime), got }; }
  async fetch() {
    const t = this.latest; if (!t) return { ok: false, why: "CHECK FOR UPDATES FIRST" }; if (newer(t.minRuntime || "0.0.0", this.runtime)) return { ok: false, why: "THIS ONE NEEDS THE NEW INSTALLER" };
    const raw = await this.get(this.base + t.file, BIGGEST); if (crypto.createHash("sha256").update(raw).digest("hex") !== t.sha256) return { ok: false, why: "THE DOWNLOAD WAS DAMAGED. TRY AGAIN" };
    const pack = JSON.parse(zlib.gunzipSync(raw, { maxOutputLength: BIGGEST * 2 }).toString("utf8")); if (pack.version !== t.version || !pack.files["index.html"] || !pack.files["version.js"]) return { ok: false, why: "THAT UPDATE LOOKS WRONG" };
    fs.mkdirSync(this.dir, { recursive: true }); const tmp = path.join(this.dir, "new-" + process.pid), end = path.join(this.dir, t.version); fs.rmSync(tmp, { recursive: true, force: true });
    try { for (const [name, data] of Object.entries(pack.files)) { if (!NAME.test(name)) throw new Error("bad name"); const f = path.join(tmp, name); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, Buffer.from(data, "base64")); } fs.rmSync(end, { recursive: true, force: true }); fs.renameSync(tmp, end); } catch (e) { fs.rmSync(tmp, { recursive: true, force: true }); return { ok: false, why: e.code === "ENOSPC" ? "THE DISK IS FULL" : "COULDN'T SAVE THE UPDATE" }; }
    this.state.bad = this.state.bad.filter(v => v !== t.version); this.save(); return { ok: true, version: t.version };
  }
}
module.exports = { Packs, newer };
