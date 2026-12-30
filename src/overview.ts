// The graph shares pan, zoom and commit interactions with the comparison view.
function buildOverview(
  s: Snapshot,
  active: TreeInfo,
  choose: (item: Target) => void,
) {
  const primary = s.trees[0];
  const attached = s.trees.filter((t) => t !== primary && t.branch);
  const detached = s.trees.filter((t) => t !== primary && !t.branch);
  const graph = layoutGraph<Target>(
    s.commits,
    [...attached, primary, ...detached, ...s.free],
    primary,
  );
  const { points, timeline, docks, dockBottom } = graph;
  const sequence = new Map(timeline.map((p, i) => [p.commit.hash, i]));
  const mainLane = points.get(primary.hash)?.lane;
  const palette = (lane: number) =>
    lane === mainLane
      ? "#bb9aff"
      : ["#5ce6bc", "#95b9ef", "#ffa269", "#ffda62"][
          ((lane > (mainLane ?? -1) ? lane - 1 : lane) + 4) % 4
        ];
  width = graph.width;
  height = graph.height;
  map.replaceChildren();
  map.style.width = width + "px";
  map.style.height = height + "px";
  const layer = el("edges") as HTMLCanvasElement;
  const ctx = layer.getContext("2d")!;
  const nodes = new Map<string, HTMLButtonElement>();
  const sideParents = new Set(s.commits.flatMap((c) => c.parents.slice(1)));
  const boxes = docks.map(({ target, point, x, y }) => {
    const box = document.createElement("button");
    box.className = "endpoint dock";
    box.style.left = x + "px";
    box.style.top = y + "px";
    box.style.setProperty(
      "--c",
      target === active ? colors[0] : point ? palette(point.lane) : "#a7b9d3",
    );
    box.setAttribute("aria-current", String(target === active));
    const label =
      target === active
        ? "● ВИ ТУТ"
        : "path" in target
          ? "WORKTREE"
          : "ГІЛКА БЕЗ ПАПКИ";
    const status =
      "path" in target && target.changes.length
        ? " · Змін: " + target.changes.length
        : "";
    const ref = "path" in target ? target.branch || "detached HEAD" : "";
    box.append(
      part("strong", label + status),
      part("b", targetName(target)),
      part(
        "code",
        [ref, target.hash.slice(0, 7)].filter(Boolean).join(" · ") ||
          "Без комітів",
      ),
    );
    box.title =
      "path" in target
        ? [target.path, ref, target.error].filter(Boolean).join("\n")
        : target.branch;
    box.onclick = () => choose(target);
    map.append(box);
    return box;
  });

  const summary = el("summary");
  const back = document.createElement("button"),
    next = document.createElement("button");
  back.textContent = "← Раніше";
  next.textContent = "Пізніше →";
  const label = part("b", "", "timeline-label");
  const legend = part(
    "span",
    timeline.length.toLocaleString("uk-UA") + " комітів　·　Час →",
    "timeline-count",
  );
  summary.replaceChildren(legend, back, label, next);
  summary.classList.add("timeline");
  let index = sequence.get(active.hash) ?? timeline.length - 1;
  function track(to: number, center = false) {
    index = to;
    const point = timeline[index];
    label.textContent = point
      ? point.commit.hash.slice(0, 7) + "  ·  " + point.commit.subject
      : "Історія порожня";
    label.title = label.textContent;
    back.disabled = index <= 0;
    next.disabled = index >= timeline.length - 1;
    for (const [hash, node] of nodes)
      node.dataset.picked = String(hash === point?.commit.hash);
    if (center && point) {
      closeCard();
      centerAt(point.x, point.y);
    }
  }
  back.onclick = () => track(index - 1, true);
  next.onclick = () => track(index + 1, true);
  track(index);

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
    ctx.setTransform(dpr * z, 0, 0, dpr * z, dpr * x, dpr * y);
    ctx.lineCap = "round";
    const left = -x / z,
      right = (w - x) / z,
      top = -y / z,
      bottom = (h - y) / z;
    const visible: GraphPoint[] = [];
    for (const child of timeline) {
      if (child.x > right + 110) break;
      if (child.x < left - 110) continue;
      if (child.y >= top - 75 && child.y <= bottom + 75) visible.push(child);
    }
    // A merge can reach the viewport even when its two endpoints are outside it.
    for (const child of timeline) {
      if (child.x < left) continue;
      child.commit.parents.forEach((hash, order) => {
        const parent = points.get(hash);
        if (!parent || parent.x > right) return;
        const span = child.x - parent.x;
        ctx.beginPath();
        ctx.moveTo(parent.x, parent.y);
        const clearance = dockBottom.get(hash);
        if (clearance !== undefined) {
          const rail = clearance + 16;
          const radius = 24;
          const bend =
            parent.x + graphGeometry.lead + graphGeometry.dockWidth + 14;
          ctx.lineTo(parent.x, rail - radius);
          ctx.quadraticCurveTo(parent.x, rail, parent.x + radius, rail);
          ctx.lineTo(bend, rail);
          ctx.bezierCurveTo(
            (bend + child.x) / 2,
            rail,
            child.x - Math.min(54, span / 4),
            child.y,
            child.x,
            child.y,
          );
        } else if (parent.y === child.y) {
          ctx.lineTo(child.x, child.y);
        } else {
          const bend = Math.min(64, span / 2);
          const start = clearance === undefined ? bend : 16;
          ctx.bezierCurveTo(
            parent.x + start,
            parent.y,
            child.x - bend,
            child.y,
            child.x,
            child.y,
          );
        }
        ctx.strokeStyle = palette(order > 0 ? parent.lane : child.lane);
        ctx.lineWidth = child.commit.hash === active.hash ? 5 : 4;
        ctx.stroke();
      });
    }
    ctx.setLineDash([5, 6]);
    for (const dock of docks) {
      const p = dock.point;
      if (!p || dock.x < left || p.x > right) continue;
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      if (dock.y !== p.y) ctx.quadraticCurveTo(p.x, dock.y, dock.x, dock.y);
      else ctx.lineTo(dock.x, dock.y);
      ctx.strokeStyle = palette(p.lane);
      ctx.lineWidth = 2;
      ctx.stroke();
    }
    ctx.setLineDash([]);
    const keep = new Set<string>();
    const compact = visible.length > 900;
    map.classList.toggle("quiet", z < 0.53);
    const picked = timeline[index]?.commit.hash;
    for (const p of visible) {
      const hash = p.commit.hash;
      if (compact && hash !== active.hash && hash !== picked) {
        ctx.fillStyle = palette(p.lane);
        const size = Math.min(20, 2 / z);
        ctx.fillRect(p.x - size / 2, p.y - size / 2, size, size);
        continue;
      }
      keep.add(hash);
      if (nodes.has(hash)) continue;
      const node = commitButton(p.commit, active);
      node.dataset.short = hash.slice(0, 7);
      node.dataset.picked = String(hash === picked);
      node.classList.toggle(
        "upper",
        p.lane === mainLane &&
          p.commit.parents.length <= 1 &&
          !sideParents.has(hash),
      );
      node.classList.toggle("sideParent", sideParents.has(hash));
      node.style.left = p.x + "px";
      node.style.top = p.y + "px";
      node.style.setProperty(
        "--c",
        hash === active.hash ? colors[0] : palette(p.lane),
      );
      node.addEventListener("click", () => track(sequence.get(hash)!));
      nodes.set(hash, node);
      map.append(node);
    }
    for (const [hash, node] of nodes)
      if (
        !keep.has(hash) &&
        node !== anchor &&
        node !== document.activeElement
      ) {
        node.remove();
        nodes.delete(hash);
      }
  }

  function centerAt(a: number, b: number) {
    z = Math.max(0.62, z);
    x = view.clientWidth * 0.48 - a * z;
    y = view.clientHeight * 0.47 - b * z;
    paint();
  }
  function reset() {
    fitAll();
    if (z >= 0.5 || !timeline.length) return;
    const recent = points.get(active.hash) ?? timeline[timeline.length - 1];
    z = Math.max(0.55, Math.min(0.85, view.clientHeight / height));
    x = view.clientWidth * 0.64 - recent.x * z;
    y =
      height * z < view.clientHeight
        ? (view.clientHeight - height * z) / 2
        : view.clientHeight * 0.52 - recent.y * z;
    paint();
  }
  function select(target: Target, center: boolean) {
    boxes.forEach((box, i) =>
      box.setAttribute("aria-pressed", String(docks[i].target === target)),
    );
    const dock = docks.find((d) => d.target === target);
    const to = sequence.get(target.hash);
    if (to !== undefined) track(to);
    if (center && dock) centerAt(dock.x, dock.y);
    else paint();
  }
  return { draw, reset, select };
}
