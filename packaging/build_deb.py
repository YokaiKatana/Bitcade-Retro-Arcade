#!/usr/bin/env python3
"""Build the .deb. Usage: build_deb.py <electron dist folder> <output folder>"""
import json, os, pathlib, shutil, subprocess, sys, tempfile
from PIL import Image
from pieces import cut, app, STARTERS
root = pathlib.Path(__file__).resolve().parent.parent
dist, out = pathlib.Path(sys.argv[1]), pathlib.Path(sys.argv[2])
version = json.loads((root / "desktop/package.json").read_text())["version"]
name = "mega-bit-arcade"
t = pathlib.Path(tempfile.mkdtemp()) / name
opt = t / "opt" / name
shutil.copytree(dist, opt)
(opt / "electron").rename(opt / name)
(opt / "resources/default_app.asar").unlink(missing_ok=True)
for f in (opt / "locales").iterdir():
    if f.stem not in ("en-GB", "en-US"): f.unlink()
shutil.copytree(root / "desktop", opt / "resources/app")
lib = opt / "resources/library"; pack_version, core, parts, files = cut()
def lay(sha, names):
    for f in names: q = lib / "pieces" / sha / f; q.parent.mkdir(parents=True, exist_ok=True); shutil.copyfile(app / f, q)
lay(core[1], files[""])
for i in STARTERS: lay(parts[i][1], files[i])
(lib / "set.json").write_text(json.dumps({"version": pack_version, "core": core[1], "games": {i: parts[i][1] for i in STARTERS}}))
def write(path, text, mode=0o644):
    p = t / path; p.parent.mkdir(parents=True, exist_ok=True); p.write_text(text); p.chmod(mode)
write(f"usr/share/applications/{name}.desktop", f"""[Desktop Entry]
Type=Application
Name=Mega Bit Arcade
GenericName=Arcade Games
Comment=A little arcade of 8-bit and 16-bit pixel games
Exec={name}
Icon={name}
Terminal=false
Categories=Game;ArcadeGame;
Keywords=retro;pixel;8-bit;16-bit;arcade;kart;
StartupWMClass={name}
""")
icon = Image.open(root / "desktop/icon.png")
for s in (32, 64, 128, 256, 512):
    p = t / f"usr/share/icons/hicolor/{s}x{s}/apps/{name}.png"; p.parent.mkdir(parents=True); icon.resize((s, s), Image.NEAREST).save(p)
write(f"usr/share/doc/{name}/copyright", f"Mega Bit Arcade\nCopyright YokaiKatana\n\nIncludes Electron and Chromium. Their licences are in /opt/{name}/LICENSE\nand /opt/{name}/LICENSES.chromium.html\n")
(t / "usr/bin").mkdir(parents=True); (t / f"usr/bin/{name}").symlink_to(f"/opt/{name}/{name}")
size = sum(f.stat().st_size for f in t.rglob("*") if f.is_file() and not f.is_symlink()) // 1024
write("DEBIAN/control", f"""Package: {name}
Version: {version}
Section: games
Priority: optional
Architecture: amd64
Installed-Size: {size}
Maintainer: YokaiKatana <98910589+YokaiKatana@users.noreply.github.com>
Homepage: https://github.com/YokaiKatana/Bitcade-Retro-Arcade
Depends: libgtk-3-0t64 | libgtk-3-0, libnss3, libasound2t64 | libasound2, libgbm1, libdrm2, libxkbcommon0, libatspi2.0-0t64 | libatspi2.0-0, libcups2t64 | libcups2
Conflicts: bitcade-retro-arcade
Replaces: bitcade-retro-arcade
Provides: bitcade-retro-arcade
Description: A little arcade of 8-bit and 16-bit pixel games
 Five games on a wall of televisions, for keyboard, mouse or game pad.
 Switch on the ones you like from the shop. Each is a tiny download.
""")
for p in t.rglob("*"):
    if not p.is_symlink(): p.chmod(0o755 if p.is_dir() or os.access(p, os.X_OK) else 0o644)
(opt / "chrome-sandbox").chmod(0o4755)
t.chmod(0o755); out.mkdir(parents=True, exist_ok=True)
deb = out / f"{name}_{version}_amd64.deb"
subprocess.run(["dpkg-deb", "--root-owner-group", "-Zxz", "-z6", "--build", str(t), str(deb)], check=True)
shutil.rmtree(t.parent); print(deb, deb.stat().st_size // 1048576, "MB")
