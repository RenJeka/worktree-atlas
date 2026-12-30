const fs = require("node:fs");
const { join } = require("node:path");
const { execFileSync } = require("node:child_process");
const f = require("./fixture.cjs")();
try {
  f.populate();
  const folder = join(f.root, "docs", "guide", "processes", "commercial");
  fs.mkdirSync(folder, { recursive: true });
  fs.writeFileSync(
    join(folder, "довга назва документа для перевірки переносу.md"),
    "text",
  );
  f.git("add", "docs");
  f.git("commit", "-qm", "Документація");
  fs.mkdirSync(join(f.cart, "docs", "design"), { recursive: true });
  fs.writeFileSync(join(f.cart, "docs", "design", "colors.md"), "# Кольори");
  fs.writeFileSync(
    join(f.cart, "docs", "design", "icon.png"),
    Buffer.from(
      "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=",
      "base64",
    ),
  );
  const profile = join(f.dir, "profile");
  fs.mkdirSync(profile);
  fs.writeFileSync(
    join(profile, "project.json"),
    JSON.stringify({ root: f.root }),
  );
  execFileSync(require("electron"), [join(__dirname, "ui.cjs"), profile], {
    stdio: "inherit",
    timeout: 35000,
  });
} finally {
  fs.rmSync(f.dir, { recursive: true, force: true, maxRetries: 5 });
}
