#!/usr/bin/env python3
"""Fill the shop window: app/shop.js (what each game is) and app/shop/<id>.webp (one still each). Run it when a game is added or looks different.
Needs Playwright and Chrome. Usage: shop.py [id ...]   (no ids: every picture again)"""
import base64, json, pathlib, sys
from playwright.sync_api import sync_playwright
app = pathlib.Path(__file__).resolve().parent.parent / "app"; (app / "shop").mkdir(exist_ok=True)
with sync_playwright() as p:
    g = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox", "--allow-file-access-from-files"]).new_page(); g.goto((app / "index.html").as_uri()); g.wait_for_timeout(1200)
    info = g.evaluate("GAMES.map(g => ({ id: g.id, name: g.name, short: g.short, bits: g.bits, players: g.players || undefined, demo: g.demo || undefined, blurb: g.blurb, tint: g.tint }))")
    for x in info:
        f = app / "shop" / (x["id"] + ".webp")
        if (sys.argv[1:] and x["id"] not in sys.argv[1:]) and f.exists(): continue
        d = g.evaluate("""async id => { Snd.quiet = true; const gm = GAMES.find(x => x.id === id), a = canvas(320, 180), q = a.getContext("2d"), b = canvas(160, 90), w = b.getContext("2d"); if (gm.make) { let s = gm.make({ demo: true }); for (let i = 0; i < Math.max(gm.skip ?? 120, 60) + 60; i++) { if (s.over) s = gm.make({ demo: true }); s.update(s.bot ? s.bot() : idle()); } s.draw(q); } else { const im = new Image(); im.src = "kart.png"; await im.decode(); q.drawImage(im, 0, 0, 320, 180); } w.imageSmoothingQuality = "high"; w.drawImage(a, 0, 0, 160, 90); return b.toDataURL("image/webp", 0.72); }""", x["id"])
        f.write_bytes(base64.b64decode(d.split(",")[1]))
    ids = {x["id"] for x in info}
    for f in (app / "shop").glob("*.webp"):
        if f.stem not in ids: f.unlink()
(app / "shop.js").write_text('"use strict";\n// Made by packaging/shop.py\nwindow.BITCADE_SHOP = [\n' + ",\n".join(json.dumps(x) for x in info) + "\n];\n")
print(len(info), "games,", sum(f.stat().st_size for f in (app / "shop").iterdir()), "bytes of pictures")
