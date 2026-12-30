const test = require("node:test");
const assert = require("node:assert/strict");
const { rmSync } = require("node:fs");
const { snapshot, files, details, compare } = require("../dist/git");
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
  const detail = await details(f.root, s.trees[0].hash);
  assert.equal(detail.message, "Нове меню");
  assert.equal(detail.changes[0].name, "menu.txt");
  assert.equal(detail.changes[0].status, "M");
  await assert.rejects(details(f.root, "--all"));
  assert.deepEqual(f.git("worktree", "list", "--porcelain"), before);
});
test("Спільний предок за межами короткої історії", async (t) => {
  const f = fixture();
  t.after(() => rmSync(f.dir, { recursive: true, force: true }));
  f.populate();
  const hash = (ref) => f.git("rev-parse", ref).toString().trim();
  const base = hash("docs");
  for (let i = 0; i < 7; i++)
    f.git("commit", "--allow-empty", "-qm", "main " + i);
  f.git("-C", f.cart, "commit", "-qam", "Інша зміна");
  const left = hash("main"),
    right = hash("cart");
  const result = await compare(f.root, left, right);
  const full = await snapshot(f.root);
  assert.equal(full.commits.length, 10);
  const order = full.commits.map((c) => c.hash);
  for (const c of full.commits)
    for (const p of c.parents)
      assert.ok(order.indexOf(p) > order.indexOf(c.hash));
  assert.equal(result.bases[0].hash, base);
  assert.deepEqual(result.counts, [8, 1]);
  assert.deepEqual((await compare(f.root, left, left)).counts, [0, 0]);
  assert.deepEqual((await compare(f.root, left, base)).counts, [8, 0]);
});
