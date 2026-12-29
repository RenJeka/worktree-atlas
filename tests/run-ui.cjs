const fs = require("node:fs");
const { join } = require("node:path");
const { execFileSync } = require("node:child_process");
const f = require("./fixture.cjs")();
try {
  f.populate();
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
