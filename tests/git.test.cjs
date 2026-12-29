const test = require("node:test");
const assert = require("node:assert/strict");
const { rmSync } = require("node:fs");
const { snapshot, files, details } = require("../dist/git");
const fixture = require("./fixture.cjs");
test("Git без комітів, worktree, detached HEAD і локальні зміни", async (t) => {
  const f = fixture();
  t.after(() => rmSync(f.dir, { recursive: true, force: true }));
  assert.equal((await snapshot(f.root)).commits.length, 0);
  f.populate();
  const before = f.git("worktree", "list", "--porcelain");
  const s = await snapshot(f.cart);
  assert.equal(s.active, s.trees.find((t) => t.branch === "cart").path);
  assert.equal(s.trees.length, 3);
  assert.ok(s.trees.some((t) => t.branch === ""));
  assert.equal(s.free[0].branch, "docs");
  assert.equal(s.commits.length, 2);
  assert.deepEqual(s.trees.find((t) => t.branch === "cart").changes, [
    " M menu.txt",
    "?? новий файл.txt",
  ]);
  assert.ok((await files(f.cart)).includes("новий файл.txt"));
  assert.match(
    await details(f.root, s.commits[0].hash),
    /Нове меню[\s\S]*M\s+menu.txt/,
  );
  await assert.rejects(details(f.root, "--all"));
  assert.deepEqual(f.git("worktree", "list", "--porcelain"), before);
});
