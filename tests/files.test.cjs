const test = require("node:test");
const assert = require("node:assert/strict");
const { join } = require("node:path");
const { rmSync, writeFileSync } = require("node:fs");
const { fileEntries } = require("../dist/git");
const { preview } = require("../dist/preview");
const fixture = require("./fixture.cjs");
test("Статуси, видалення та обмеження перегляду", async (t) => {
  const f = fixture();
  t.after(() => rmSync(f.dir, { recursive: true, force: true }));
  f.populate();
  f.git("mv", "menu.txt", "renamed.txt");
  const renamed = (await fileEntries(f.root)).find(
    (f) => f.name === "renamed.txt",
  );
  assert.equal(renamed.from, "menu.txt");
  assert.equal(renamed.status.trim(), "R");
  assert.equal((await preview(f.root, renamed.name)).value, "Нове меню");
  f.git("rm", "-f", "renamed.txt");
  assert.equal(
    (await fileEntries(f.root))
      .find((f) => f.name === "menu.txt")
      .status.trim(),
    "D",
  );
  assert.equal((await preview(f.root, "menu.txt")).kind, "notice");
  writeFileSync(join(f.root, "binary"), Buffer.from([0, 1, 2]));
  writeFileSync(join(f.root, "large"), Buffer.alloc(1024 * 1024 + 1, 65));
  for (const name of ["binary", "large", "../Кошик/menu.txt"])
    assert.equal((await preview(f.root, name)).kind, "notice");
});
