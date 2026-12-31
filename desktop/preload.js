"use strict";
const { contextBridge, ipcRenderer } = require("electron"); let full = false; ipcRenderer.on("full", (e, on) => { full = !!on; });
contextBridge.exposeInMainWorld("BitcadeHost", { full: () => ipcRenderer.send("full"), isFull: () => full, check: () => ipcRenderer.invoke("check"), fetch: () => ipcRenderer.invoke("fetch"), restart: () => ipcRenderer.send("restart"), hello: () => ipcRenderer.send("hello"), quit: () => ipcRenderer.send("quit") });
