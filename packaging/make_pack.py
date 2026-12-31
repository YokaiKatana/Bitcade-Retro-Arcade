#!/usr/bin/env python3
"""Write updates/: catalog.json and parts/ (one piece per game, for 1.3 and newer), and latest.json with one big pack for older installs. Bump app/version.js first."""
import base64, gzip, hashlib, json, pathlib, re, sys
from pieces import cut
root = pathlib.Path(__file__).resolve().parent.parent
app, out = root / "app", root / "updates"
version = re.search(r'BITCADE_VERSION\s*=\s*"([\d.]+)"', (app / "version.js").read_text()).group(1)
cut_version, core, parts, _ = cut()
def ready(f):
    """Script addresses carry the version, so the app can never mix old files from memory with new ones."""
    data = f.read_bytes()
    if f.suffix == ".html": data = re.sub(rb'src="([\w./-]+\.js)"', rb'src="\1?v=' + version.encode() + b'"', data)
    return data
files = {str(f.relative_to(app)): base64.b64encode(ready(f)).decode() for f in sorted(app.rglob("*")) if f.is_file()}
raw = gzip.compress(json.dumps({"version": version, "files": files}, sort_keys=True).encode(), 9, mtime=0)
out.mkdir(exist_ok=True)
for old in out.glob("games-*.pack"): old.unlink()
name = f"games-{version}.pack"
(out / name).write_bytes(raw)
info = {"version": version, "file": name, "sha256": hashlib.sha256(raw).hexdigest(), "size": len(raw), "minRuntime": sys.argv[2] if len(sys.argv) > 2 else "1.0.0", "notes": sys.argv[1] if len(sys.argv) > 1 else ""}
(out / "latest.json").write_text(json.dumps(info, indent=2) + "\n")
print(name, len(files), "files", len(raw), "bytes")

# ---- the pieces. The last release's files stay for one more round, because GitHub hands out the old list for a few minutes
bits = out / "parts"; bits.mkdir(exist_ok=True); cat = out / "catalog.json"
old = json.loads(cat.read_text()) if cat.exists() else {"core": {"file": ""}, "games": {}}
keep = {old["core"]["file"]} | {g["file"] for g in old["games"].values()}
def put(name, raw, sha):
    f = f"parts/{name}-{sha[:10]}.pack"; (out / f).write_bytes(raw); keep.add(f); return {"file": f, "sha256": sha, "size": len(raw)}
new = {"version": version, "minRuntime": "1.3.0", "notes": info["notes"], "core": put("core", *core), "games": {i: put(i, *p) for i, p in parts.items()}}
for f in bits.iterdir():
    if f"parts/{f.name}" not in keep: f.unlink()
cat.write_text(json.dumps(new, indent=1) + "\n")
fresh = [i for i, p in new["games"].items() if old["games"].get(i, {}).get("sha256") != p["sha256"]]
print("engine room", new["core"]["size"], "bytes,", len(parts), "games", sum(p["size"] for p in new["games"].values()), "bytes. Changed:", " ".join(fresh) or "none")
