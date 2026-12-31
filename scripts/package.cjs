const fs = require("node:fs");
const path = require("node:path");
const { name, version, main } = require("../package.json");

if (process.platform !== "win32") throw Error("Ця збірка призначена для Windows.");
const binary = require("electron");
const root = path.resolve(__dirname, "..");
const out = path.join(root, "release", "Worktree Atlas");
const app = path.join(out, "resources", "app");
const exe = path.join(out, "Worktree Atlas.exe");
fs.mkdirSync(app, { recursive: true });

// Copy the runtime with its licenses. Only the application replaces the demo.
try {
  fs.copyFileSync(binary, exe);
} catch (error) {
  console.error("Закрийте Worktree Atlas і перевірте доступ до папки release.");
  throw error;
}
const runtime = path.dirname(binary);
fs.cpSync(runtime, out, {
  recursive: true,
  filter: (file) => file !== binary && file !== path.join(runtime, "resources", "default_app.asar"),
});

// Keep screenshots, test data and local settings out of the distribution.
for (const dir of ["dist", "ui", "config"]) {
  const source = path.join(root, dir);
  const dest = path.join(app, dir);
  fs.mkdirSync(dest, { recursive: true });
  for (const file of fs.readdirSync(source)) {
    if (dir === "dist" && !file.endsWith(".js")) continue;
    if (dir === "ui" && !/\.(css|html)$/.test(file)) continue;
    if (dir === "config" && !["files.json","branches.json"].includes(file)) continue;
    fs.copyFileSync(path.join(source, file), path.join(dest, file));
  }
}
fs.writeFileSync(path.join(app, "package.json"), JSON.stringify({ name, version, main }));
console.log("Готово — " + path.relative(root, exe));
