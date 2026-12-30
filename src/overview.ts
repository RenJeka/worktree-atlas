// The graph shares pan/zoom and commit interactions with the comparison view.
function buildOverview(
  s: Snapshot,
  active: TreeInfo,
  choose: (item: Target) => void,
) {
  const rows: Target[] = [
    active,
    ...s.trees.filter((t) => t !== active),
    ...s.free,
  ];
  const points = new Map(
    s.commits.map((c) => [c.hash, { c, depth: 0, lane: -1 }]),
  );
  let depth = 0;
  // git log --topo-order guarantees every child precedes its parents.
  for (const p of points.values()) {
    depth = Math.max(depth, p.depth);
    for (const hash of p.c.parents) {
      const parent = points.get(hash);
      if (parent) parent.depth = Math.max(parent.depth, p.depth + 1);
    }
  }
  // Reserve one lane per worktree/branch. Shared history appears only once.
  function assign(hash: string, lane: number) {
    let p = points.get(hash),
      end = 0;
    while (p && p.lane === -1) {
      p.lane = lane;
      end = p.depth;
      p = points.get(p.c.parents[0]);
    }
    return end;
  }
  rows.forEach((item, i) => assign(item.hash, i));
  const ends: number[] = [];
  const ordered = [...points.values()].sort((a, b) => a.depth - b.depth);
  for (const p of ordered) {
    if (p.lane !== -1) continue;
    let slot = ends.findIndex((end) => end + 1 < p.depth);
    if (slot === -1) slot = ends.length;
    ends[slot] = assign(p.c.hash, rows.length + slot);
  }
  const dense = rows.length > 8;
  map.classList.toggle("dense", dense);
  const rowGap = dense ? 62 : 126;
  const top = (i: number) => (dense ? 40 : 80) + rowGap * i;
  const column = (d: number) => 90 + (depth - d) * (dense ? 84 : 154);
  const right = column(0) + 114;
  width = right + 334;
  height = Math.max(230, top(rows.length + ends.length - 1) + top(0));
  map.replaceChildren();
  map.style.width = width + "px";
  map.style.height = height + "px";
  const layer = el("edges") as HTMLCanvasElement;
  const ctx = layer.getContext("2d")!;
  const nodes = new Map<string, HTMLButtonElement>();
  const palette = (lane: number) =>
    lane === 0 ? colors[0] : colors[1 + ((lane - 1) % (colors.length - 1))];
  const boxes = rows.map((item, i) => {
    const box = document.createElement("button");
    box.className = "endpoint";
    box.style.left = right + "px";
    box.style.top = top(i) + "px";
    box.style.setProperty("--c", "path" in item ? palette(i) : "#ffc174");
    box.setAttribute("aria-current", String(item === active));
    const label =
      "path" in item
        ? item === active
          ? "● ВИ ТУТ"
          : "WORKTREE"
        : "БЕЗ ПАПКИ";
    box.append(part("strong", label), part("b", targetName(item)));
    if ("path" in item) {
      box.append(part("code", branchName(item)));
      const status =
        item.error ||
        (!item.hash
          ? "Без комітів"
          : item.changes.length
            ? "Змін: " + item.changes.length
            : "✓ Без змін");
      box.querySelector("strong")!.textContent += "   ·   " + status;
      box.title = item.path + "\n" + branchName(item);
    } else box.title = item.branch;
    if (dense) {
      box.querySelector("strong")!.textContent =
        item === active ? "● ВИ ТУТ" : "path" in item ? "▣" : "⑂";
      box.setAttribute("aria-label", label + " " + targetName(item));
    }
    box.onclick = () => choose(item);
    map.append(box);
    return box;
  });
  const summary = el("summary");
  summary.textContent =
    "Worktree: " +
    s.trees.length +
    "　·　Без папки: " +
    s.free.length +
    "　·　Комітів: " +
    s.commits.length.toLocaleString("uk-UA") +
    "　　← Старіші коміти";
  let selectedRow = 0;
  function draw() {
    const w = view.clientWidth,
      h = view.clientHeight,
      dpr = devicePixelRatio;
    if (
      layer.width !== Math.round(w * dpr) ||
      layer.height !== Math.round(h * dpr)
    ) {
      layer.width = Math.round(w * dpr);
      layer.height = Math.round(h * dpr);
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    const X = (d: number) => x + column(d) * z,
      Y = (lane: number) => y + top(lane) * z;
    function line(
      a: number,
      b: number,
      c: number,
      d: number,
      color: string,
      strong: boolean,
    ) {
      if (c < 0 || a > w || Math.max(b, d) < 0 || Math.min(b, d) > h) return;
      ctx.beginPath();
      ctx.moveTo(a, b);
      const mid = (a + c) / 2;
      ctx.bezierCurveTo(mid, b, mid, d, c, d);
      ctx.strokeStyle = color;
      ctx.globalAlpha = strong ? 1 : 0.65;
      ctx.lineWidth = Math.max(0.7, (strong ? 4 : 2.5) * z);
      ctx.stroke();
    }
    const visible: typeof ordered = [];
    for (const p of ordered) {
      const a = X(p.depth),
        b = Y(p.lane);
      if (a < -90 * z) break;
      if (a <= w + 90 * z && b >= -60 * z && b <= h + 20 * z) visible.push(p);
      for (const hash of p.c.parents) {
        const parent = points.get(hash);
        if (parent)
          line(
            X(parent.depth),
            Y(parent.lane),
            a,
            b,
            palette(p.lane),
            p.lane === 0,
          );
      }
    }
    ctx.setLineDash([5, 5]);
    rows.forEach((item, i) => {
      const p = points.get(item.hash);
      if (p)
        line(
          X(p.depth),
          Y(p.lane),
          x + right * z,
          Y(i),
          "path" in item ? palette(i) : "#ffc174",
          i === selectedRow,
        );
    });
    ctx.setLineDash([]);
    ctx.globalAlpha = 1;
    // At overview scale use pixels, not thousands of tiny DOM buttons.
    const compact = visible.length > 1000;
    const keep = new Set<string>();
    for (let i = visible.length - 1; i >= 0; i--) {
      const p = visible[i];
      if (
        compact &&
        p.c.hash !== active.hash &&
        p.c.hash !== rows[selectedRow].hash
      ) {
        ctx.fillStyle = palette(p.lane);
        ctx.fillRect(X(p.depth) - 1, Y(p.lane) - 1, 2, 2);
        continue;
      }
      keep.add(p.c.hash);
      if (nodes.has(p.c.hash)) continue;
      const node = commitButton(p.c, active);
      node.style.left = column(p.depth) + "px";
      node.style.top = top(p.lane) + "px";
      node.style.setProperty("--c", palette(p.lane));
      nodes.set(p.c.hash, node);
      map.append(node);
    }
    for (const [hash, node] of nodes)
      if (!keep.has(hash)) {
        node.remove();
        nodes.delete(hash);
      }
  }
  function reset() {
    const w = view.clientWidth,
      h = view.clientHeight;
    fit = Math.min(1.3, w / width, h / height);
    z = Math.max(
      fit,
      Math.min(1, h / (top(rows.length - 1) + top(0)), w / 1050),
    );
    x = width * z > w ? w - width * z : (w - width * z) / 2;
    y = Math.max(0, (h - height * z) / 2);
    paint();
  }
  function select(t: Target, center: boolean) {
    selectedRow = rows.indexOf(t);
    boxes.forEach((box, i) =>
      box.setAttribute("aria-pressed", String(i === selectedRow)),
    );
    if (center) {
      closeCard();
      const p = points.get(t.hash);
      z = Math.max(0.9, z);
      x = view.clientWidth - 32 - (right + 302) * z;
      y = view.clientHeight / 2 - top(selectedRow) * z;
      if (p && x + column(p.depth) * z < 45)
        x = view.clientWidth * 0.35 - column(p.depth) * z;
    }
    paint();
  }
  return { draw, reset, select };
}
