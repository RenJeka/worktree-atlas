import { contextBridge, ipcRenderer } from "electron";
const api: Window["atlas"] = {
  compare: (a, b) => ipcRenderer.invoke("compare", a, b),
  load: (choose) => ipcRenderer.invoke("load", choose),
  activate: (path) => ipcRenderer.invoke("activate", path),
  reveal: (path) => ipcRenderer.invoke("reveal", path),
  files: (path) => ipcRenderer.invoke("files", path),
  preview: (path, name) => ipcRenderer.invoke("preview", path, name),
  details: (hash) => ipcRenderer.invoke("details", hash),
};
contextBridge.exposeInMainWorld("atlas", api);
