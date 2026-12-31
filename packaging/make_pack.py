#!/usr/bin/env python3
"""Bundle app/ into one game pack and write updates/latest.json. Bump app/version.js first."""
import base64, gzip, hashlib, json, pathlib, re, sys
root = pathlib.Path(__file__).resolve().parent.parent
app, out = root / "app", root / "updates"
version = re.search(r'BITCADE_VERSION\s*=\s*"([\d.]+)"', (app / "version.js").read_text()).group(1)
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
