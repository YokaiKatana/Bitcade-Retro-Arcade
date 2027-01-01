"use strict";
const { app, BrowserWindow, Menu, protocol, net, ipcMain, session } = require("electron"), path = require("path"), fs = require("fs"), { pathToFileURL } = require("url"), { Library } = require("./library.js");
const HOME = "https://raw.githubusercontent.com/YokaiKatana/Bitcade-Retro-Arcade/main/updates/", test = process.env.BITCADE_UPDATES || "";
const base = /^http:\/\/127\.0\.0\.1:\d+\/$/.test(test) ? test : HOME; // only a server on this very computer can stand in, for testing
app.commandLine.appendSwitch("autoplay-policy", "no-user-gesture-required");
protocol.registerSchemesAsPrivileged([{ scheme: "bitcade", privileges: { standard: true, secure: true, supportFetchAPI: true } }]);
// It was called Bitcade once. Anyone with that folder keeps using it, so scores, games and settings stay put
{ const old = path.join(app.getPath("appData"), "Bitcade Retro Arcade"); if (fs.existsSync(old)) app.setPath("userData", old); }
let win = null, packs = null, waiting = null;
async function get(url, most, on) { const r = await net.fetch(url + "?t=" + Date.now(), { cache: "no-store", signal: AbortSignal.timeout(60000) }); if (!r.ok) throw new Error("answer " + r.status); const all = +r.headers.get("content-length") || 0, bits = []; let n = 0; for await (const c of r.body) { n += c.length; if (n > most) throw new Error("too big"); bits.push(Buffer.from(c)); if (on && all) on(Math.min(1, n / all)); } return Buffer.concat(bits); }
function load() { const now = packs.choose(); clearTimeout(waiting); if (now.trying) waiting = setTimeout(() => { if (packs.failed()) load(); }, 12000); win.loadURL("bitcade://games/index.html"); }
function make() {
  win = new BrowserWindow({ width: 1280, height: 720, minWidth: 640, minHeight: 360, backgroundColor: "#181020", title: "Mega Bit Arcade", icon: path.join(__dirname, "icon.png"), autoHideMenuBar: true, show: false, webPreferences: { preload: path.join(__dirname, "preload.js"), contextIsolation: true, sandbox: true, nodeIntegration: false } });
  win.once("ready-to-show", () => win.show()); for (const e of ["enter-full-screen", "leave-full-screen"]) win.on(e, () => win.webContents.send("full", win.isFullScreen())); win.webContents.on("did-finish-load", () => win.webContents.send("full", win.isFullScreen()));
  win.webContents.setWindowOpenHandler(() => ({ action: "deny" })); win.webContents.on("will-navigate", (e, url) => { if (!url.startsWith("bitcade://games/")) e.preventDefault(); });
  win.webContents.on("before-input-event", (e, k) => { if (k.type !== "keyDown") return; if (k.key === "F11") { win.setFullScreen(!win.isFullScreen()); e.preventDefault(); } if (k.control && k.key.toLowerCase() === "q") app.quit(); });
  win.webContents.on("render-process-gone", () => { if (packs.failed()) load(); }); win.on("closed", () => { win = null; }); load();
}
if (!app.requestSingleInstanceLock()) app.quit(); else {
  app.on("second-instance", () => { if (win) { if (win.isMinimized()) win.restore(); win.focus(); } });
  app.whenReady().then(() => {
    Menu.setApplicationMenu(null); packs = new Library({ builtIn: path.join(process.resourcesPath, "library"), home: app.getPath("userData"), runtime: app.getVersion(), base, get });
    protocol.handle("bitcade", async req => { const u = new URL(req.url); if (u.host !== "games") return new Response("no", { status: 403 }); const f = packs.find(decodeURIComponent(u.pathname).slice(1)); if (!f) return new Response("not here", { status: 404 }); try { const r = await net.fetch(pathToFileURL(f).href), h = new Headers(r.headers); h.set("cache-control", "no-store"); return new Response(r.body, { status: r.status, headers: h }); } catch { return new Response("not here", { status: 404 }); } });
    session.defaultSession.setPermissionRequestHandler((w, what, ok) => ok(what === "fullscreen"));
    const mine = e => e.senderFrame && e.senderFrame.url.startsWith("bitcade://games/"); ipcMain.on("full", e => { if (mine(e)) win.setFullScreen(!win.isFullScreen()); }); ipcMain.on("hello", e => { if (mine(e)) { clearTimeout(waiting); packs.hello(); } }); ipcMain.on("restart", e => { if (mine(e)) load(); }); ipcMain.on("quit", e => { if (mine(e)) app.quit(); });
    ipcMain.handle("check", e => mine(e) ? packs.check() : null); ipcMain.handle("fetch", e => mine(e) ? packs.fetch() : null); ipcMain.on("about", e => { e.returnValue = packs.about(); }); ipcMain.handle("getgame", (e, id) => mine(e) ? packs.getGame(String(id), f => { if (win) win.webContents.send("progress", String(id), f); }) : null); ipcMain.handle("dropgame", (e, id) => mine(e) ? packs.removeGame(String(id)) : null); ipcMain.on("gotall", e => { if (mine(e)) packs.gotAll(); }); make();
  }); app.on("window-all-closed", () => app.quit());
}
