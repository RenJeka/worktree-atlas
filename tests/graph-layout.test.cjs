const test = require("node:test");
const assert = require("node:assert/strict");
const { rmSync } = require("node:fs");
const { join } = require("node:path");
const { snapshot } = require("../dist/git");
const { layoutGraph, graphGeometry } = require("../dist/graph-layout");
const fixture = require("./fixture.cjs");

test("Граф Git зберігає початки доріжок, detached HEAD, refs і батьків merge", async (t) => {
  const f = fixture();
  t.after(() => rmSync(f.dir, { recursive: true, force: true }));
  f.populate();
  const docs = join(f.dir, "Документи");
  const review = join(f.dir, "review");
  const commit = (dir, subject) =>
    f.git("-C", dir, "commit", "--allow-empty", "-qm", subject);
  f.git("worktree", "add", docs, "docs");
  commit(docs, "Перший документ");
  commit(docs, "Приклади");
  commit(review, "Перевірка");
  commit(review, "Результат перевірки");
  f.git("switch", "-c", "release", "HEAD");
  commit(f.root, "Кандидат");
  commit(f.root, "Пакет");
  f.git("switch", "main");
  f.git("merge", "--no-ff", "-m", "Злиття", "docs");
  f.git("branch", "alias", "docs");
  const s = await snapshot(f.root);
  const g = layoutGraph(s.commits, [...s.trees, ...s.free]);
  const bySubject = (subject) =>
    g.timeline.find((p) => p.commit.subject === subject);
  const merge = bySubject("Злиття");
  const examples = bySubject("Приклади");
  assert.deepEqual(merge.commit.parents, [
    bySubject("Нове меню").commit.hash,
    examples.commit.hash,
  ]);
  assert.notEqual(merge.lane, examples.lane);
  assert.ok(
    examples.x + graphGeometry.lead + graphGeometry.dockWidth < merge.x,
  );
  const sameHead = g.docks.filter((d) => d.point === examples);
  assert.equal(sameHead.length, 2);
  assert.ok(sameHead[1].y - sameHead[0].y >= graphGeometry.dockHeight);
  assert.ok(g.dockBottom.get(examples.commit.hash) > sameHead[1].y);
  const detached = g.docks.find(
    (d) => d.point === bySubject("Результат перевірки"),
  );
  const free = g.docks.find((d) => d.target.branch === "release");
  assert.equal(detached.target.branch, "");
  assert.equal(free.target.path, undefined);
  for (const [tip, first, fork] of [
    [detached.point, bySubject("Перевірка"), bySubject("Початок")],
    [free.point, bySubject("Кандидат"), bySubject("Нове меню")],
  ]) {
    assert.equal(tip.lane, first.lane);
    assert.notEqual(first.lane, fork.lane);
    assert.deepEqual(first.commit.parents, [fork.commit.hash]);
    assert.ok(fork.x < first.x && first.x < tip.x);
  }
  for (const dock of g.docks) {
    assert.equal(dock.x, dock.point.x + graphGeometry.lead);
  }
  for (const point of g.timeline) {
    for (const hash of point.commit.parents)
      assert.ok(g.points.get(hash).x < point.x);
  }
});

test("Граф залишає картку worktree у репозиторії без комітів", () => {
  const graph = layoutGraph([], [{ branch: "main", hash: "", path: "new" }]);
  assert.equal(graph.timeline.length, 0);
  assert.equal(graph.docks.length, 1);
  assert.ok(graph.docks[0].y + graphGeometry.dockHeight / 2 < graph.height);
});

test("Сто послідовних злиттів займають лише два ряди", () => {
  const commits = [{ hash: "m0", parents: [] }];
  for (let i = 1; i <= 100; i++) {
    const parent = "m" + (i - 1);
    commits.push(
      { hash: "s" + i, parents: [parent] },
      { hash: "m" + i, parents: [parent, "s" + i] },
    );
  }
  const graph = layoutGraph(commits.reverse(), [
    { hash: "m100", branch: "main", path: "." },
  ]);
  assert.equal(graph.timeline.length, 201);
  assert.equal(new Set(graph.timeline.map((p) => p.y)).size, 2);
  assert.ok(graph.points.get("s1").y > graph.points.get("m0").y);
  assert.ok(graph.height < 320);
});

test("Одночасні відгалуження до спільного merge мають окремі ряди", () => {
  const graph = layoutGraph(
    [
      { hash: "merge", parents: ["root", "a", "b"] },
      { hash: "b", parents: ["root"] },
      { hash: "a", parents: ["root"] },
      { hash: "root", parents: [] },
    ],
    [{ hash: "merge", branch: "main", path: "." }],
  );
  assert.equal(new Set(graph.timeline.map((p) => p.y)).size, 3);
});

test("Worktree переходить зі спільного HEAD на власну доріжку після коміту", () => {
  const root = { hash: "base", parents: [] };
  const main = { hash: "base", branch: "main", path: "project" };
  const topic = { hash: "base", branch: "topic", path: "other" };
  const shared = layoutGraph([root], [main, topic], main);
  assert.equal(shared.timeline.length, 1);
  assert.equal(shared.docks[0].point, shared.docks[1].point);
  assert.ok(
    shared.docks[0].y - graphGeometry.dockHeight / 2 > shared.timeline[0].y,
  );
  const g = layoutGraph(
    [
      { hash: "next", parents: ["work"] },
      { hash: "work", parents: ["base"] },
      { hash: "main2", parents: ["base"] },
      root,
    ],
    [
      { ...topic, hash: "next" },
      { ...main, hash: "main2" },
    ],
    { ...main, hash: "main2" },
  );
  const base = g.points.get("base"),
    work = g.points.get("work"),
    next = g.points.get("next");
  assert.equal(base.y, g.points.get("main2").y);
  assert.ok(work.y > base.y);
  assert.equal(work.y, next.y);
  assert.equal(g.docks[0].point, next);
  assert.equal(g.docks[0].y, next.y + graphGeometry.shelf);
  assert.ok(g.docks[1].y + graphGeometry.dockHeight / 2 < work.y);
});
