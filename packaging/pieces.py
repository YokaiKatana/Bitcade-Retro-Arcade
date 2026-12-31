"""Cut app/ into the engine room and one piece per game. Used by make_pack.py and build_deb.py."""
import base64, gzip, hashlib, json, pathlib, re
root = pathlib.Path(__file__).resolve().parent.parent
app = root / "app"
STARTERS = ["nebula", "blocks", "rover", "bramble", "bomb"]  # what a brand new arcade opens with
SHARED = {"games/options.js", "games/demo.js", "games/buddies_art.js", "games/list.js"}
def version(): return re.search(r'BITCADE_VERSION\s*=\s*"([\d.]+)"', (app / "version.js").read_text()).group(1)
def games():
    """id -> files, read from the PARTS table in games/list.js"""
    t = (app / "games/list.js").read_text(); block = t[t.index("const PARTS"):t.index("const Parts")]
    out = {i: [f"games/{f}.js" for f in fs.split()] for i, fs in re.findall(r'\["(\w+)", "([\w ]+)"\]', block)}
    for i in re.search(r'\.\.\.\("([\w ]+)"\)', block).group(1).split(): out[i] = [f"games/{i}.js"]
    out["kart"] += ["kart.png"] + sorted(str(f.relative_to(app)) for f in (app / "kart").rglob("*") if f.is_file())
    return out
def pack(files):
    """The same files always make the same pack, so an unchanged game is never downloaded twice."""
    raw = gzip.compress(json.dumps({"files": {f: base64.b64encode((app / f).read_bytes()).decode() for f in sorted(files)}}, sort_keys=True).encode(), 9, mtime=0)
    return raw, hashlib.sha256(raw).hexdigest()
def cut():
    G = games(); P = {i: pack(fs) for i, fs in G.items()}
    (app / "sizes.js").write_text("window.BITCADE_SIZES = " + json.dumps({i: len(r) for i, (r, h) in P.items()}) + ";\n")
    every = {str(f.relative_to(app)) for f in app.rglob("*") if f.is_file()}; mine = {f for fs in G.values() for f in fs}; core = every - mine
    lost = {f for f in core if f.startswith("games/")} - SHARED
    if lost: raise SystemExit(f"No game in games/list.js uses {sorted(lost)}")
    shop = set(re.findall(r'"id": "(\w+)"', (app / "shop.js").read_text()))
    if shop != set(G): raise SystemExit(f"Run packaging/shop.py: {sorted(shop ^ set(G))} not in both the shop and the list")
    return version(), pack(core), P, {**G, "": sorted(core)}
