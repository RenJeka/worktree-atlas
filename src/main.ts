import { app, BrowserWindow, dialog, ipcMain, shell } from "electron";
import { join } from "node:path";
import { readFile, writeFile } from "node:fs/promises";
import { snapshot, fileEntries, details, compare } from "./git";
import { preview } from "./preview";

app.whenReady().then(async () => {
  const win = new BrowserWindow({
    width: 1500,
    height: 900,
    minWidth: 960,
    minHeight: 650,
    backgroundColor: "#0d1018",
    autoHideMenuBar: true,
    webPreferences: {
      preload: join(__dirname, "preload.js"),
      contextIsolation: true,
      sandbox: true,
      nodeIntegration: false,
    },
  });
  win.webContents.setWindowOpenHandler(() => ({ action: "deny" }));
  win.webContents.on("will-navigate", (e) => e.preventDefault());
  const state = join(app.getPath("userData"), "project.json");
  let current: Snapshot | undefined;
  function check(path: string) {
    if (!current?.trees.some((t) => t.path === path && !t.error))
      throw Error("Папка недоступна");
  }
  async function save(data: Snapshot) {
    await writeFile(
      state,
      JSON.stringify({ root: data.root, active: data.active }),
    );
    current = data;
  }
  ipcMain.handle("load", async (_, choose) => {
    let root = current?.root,
      active = current?.active;
    if (choose) {
      const result = await dialog.showOpenDialog(win, {
        properties: ["openDirectory"],
        title: "Виберіть папку Git-проєкту",
      });
      if (result.canceled) return null;
      root = result.filePaths[0];
      active = undefined;
    } else if (!root) {
      try {
        const saved = JSON.parse(await readFile(state, "utf8"));
        root = saved.root;
        active = saved.active;
      } catch {
        return null;
      }
    }
    if (!root) return null;
    const data = await snapshot(root);
    if (data.trees.some((t) => t.path === active && !t.error))
      data.active = active!;
    await save(data);
    return data;
  });
  ipcMain.handle("activate", async (_, path) => {
    check(path);
    await save({ ...current!, active: path });
  });
  ipcMain.handle("reveal", async (_, path) => {
    check(path);
    if (await shell.openPath(path)) throw Error("Не вдалося відкрити папку");
  });
  let visibleFiles = new Set<string>();
  let visibleRoot = "";
  async function fileTheme(): Promise<FileTheme> {
    return JSON.parse(
      await readFile(join(__dirname, "../config/files.json"), "utf8"),
    );
  }
  ipcMain.handle("files", async (_, path) => {
    check(path);
    const [entries, theme] = await Promise.all([
      fileEntries(path),
      fileTheme(),
    ]);
    visibleFiles = new Set(entries.map((f) => f.name));
    visibleRoot = path;
    return { entries, theme };
  });
  ipcMain.handle("preview", (_, path, name) => {
    check(path);
    if (visibleRoot !== path || !visibleFiles.has(name))
      throw Error("Файл поза списком");
    return preview(path, name);
  });
  ipcMain.handle("compare", async (_, a, b) => {
    const s = current;
    if (
      !s ||
      !a ||
      !b ||
      !s.commits.some((c) => c.hash === a) ||
      ![...s.trees, ...s.free, ...s.remoteTips].some((t) => t.hash === b)
    )
      throw Error("Невідома вершина");
    const result = await compare(s.root, a, b);
    for (const c of result.bases)
      if (!s.commits.some((v) => v.hash === c.hash)) s.commits.push(c);
    return result;
  });
  ipcMain.handle("details", async (_, hash) => {
    if (!current?.commits.some((c) => c.hash === hash))
      throw Error("Невідомий коміт");
    const [result, theme] = await Promise.all([
      details(current.root, hash),
      fileTheme(),
    ]);
    return { ...result, theme };
  });
  await win.loadFile(join(__dirname, "../ui/index.html"));
});
app.on("window-all-closed", () => app.quit());
