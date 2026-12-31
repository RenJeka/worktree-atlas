function graphKey(folder: boolean, text: string) {
  const key = part("span", text, folder ? "folder-key" : "branch-key");
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("aria-hidden", "true");
  const path = document.createElementNS(svg.namespaceURI, "path");
  path.setAttribute(
    "d",
    folder
      ? "M2 5h8l3 3h9v12H2Z"
      : "M6 7v10m0-3c0-5 12 0 12-7 M4 5a2 2 0 1 0 4 0a2 2 0 1 0-4 0 M16 5a2 2 0 1 0 4 0a2 2 0 1 0-4 0 M4 19a2 2 0 1 0 4 0a2 2 0 1 0-4 0",
  );
  svg.append(path);
  key.prepend(svg);
  return key;
}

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
    [primary, ...attached, ...detached, ...s.free],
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
  const lanes = new Map<number, GraphPoint[]>();
  const refs = new Map<number, Target[]>();
  for (const p of timeline) {
    if (!lanes.has(p.lane)) lanes.set(p.lane, []);
    lanes.get(p.lane)!.push(p);
  }
  for (const { point, target } of docks)
    if (point) {
      if (!refs.has(point.lane)) refs.set(point.lane, []);
      refs.get(point.lane)!.push(target);
    }
  const hits: {
    path: Path2D;
    parent: GraphPoint;
    child: GraphPoint;
    lane: number;
    order: number;
  }[] = [];
  const probe = document.createElement("canvas").getContext("2d")!;
  function hit(e: MouseEvent) {
    const rect = view.getBoundingClientRect();
    const a = (e.clientX - rect.left - x) / z,
      b = (e.clientY - rect.top - y) / z;
    const pad = 6 / z + 2;
    probe.lineWidth = pad * 2;
    for (let i = hits.length - 1; i >= 0; i--) {
      const edge = hits[i];
      if (a < edge.parent.x - pad || a > edge.child.x + pad) continue;
      if (probe.isPointInStroke(edge.path, a, b)) return edge;
    }
  }
  const comparisons = new Map<string, Promise<string>>();
  function compareTip(hash: string) {
    if (!comparisons.has(hash)) {
      comparisons.set(
        hash,
        window.atlas
          .compare(active.hash, hash)
          .then(({ counts, bases }) =>
            [
              "Порівняно з папкою «" + targetName(active) + "»",
              "Лише на цій вершині · " +
                counts[1] +
                "   /   Лише в активній · " +
                counts[0],
              bases.length
                ? "Спільний предок · " +
                  bases.map((c) => c.hash.slice(0, 7)).join(", ")
                : "Немає спільного предка",
            ].join("\n"),
          )
          .catch((error) => {
            comparisons.delete(hash);
            throw error;
          }),
      );
    }
    return comparisons.get(hash)!;
  }
  function inspect(e: MouseEvent, lock = false) {
    const edge = (e.target as Element).closest("button") ? undefined : hit(e);
    view.style.cursor = edge ? "pointer" : "";
    if (!edge) {
      if (anchor === edgeAnchor) deferClose();
      return;
    }
    const { parent, child, lane, order } = edge;
    const chain = lanes.get(lane)!;
    const last = chain[chain.length - 1].commit;
    const first = chain[0].commit;
    const targets = refs.get(lane) ?? [];
    const title =
      targets
        .filter((t) => t.hash === last.hash && t.branch)
        .map((t) => t.branch)
        .join(" · ") ||
      (targets.some((t) => t.hash === last.hash)
        ? "Окремий коміт · detached HEAD"
        : "Доріжка історії без назви");
    showEdge(
      e,
      lock,
      parent.commit.hash + ":" + child.commit.hash,
      palette(lane),
      title,
      last,
      () => {
        const authors = new Set(chain.map((p) => p.commit.author));
        const merges = chain.filter((p) => p.commit.parents.length > 1).length;
        const relation = order
          ? "Входить у злиття"
          : parent.lane !== child.lane
            ? "Відгалуження"
            : "Послідовні коміти";
        return [
          relation +
            " · " +
            parent.commit.hash.slice(0, 7) +
            " → " +
            child.commit.hash.slice(0, 7),
          parent.commit.subject + " → " + child.commit.subject,
          "",
          "На доріжці · " + chain.length + " комітів · " + merges + " злиттів",
          "Автори (" + authors.size + ") · " + [...authors].join(", "),
          "Початок доріжки · " +
            first.hash.slice(0, 7) +
            " · " +
            new Date(first.date).toLocaleDateString("uk-UA"),
          ...(first.parents.length
            ? ["Попередній коміт · " + first.parents[0].slice(0, 7)]
            : []),
          "",
          ...targets.map(
            (t) =>
              ("path" in t
                ? "Папка · " +
                  t.path +
                  "\n" +
                  (t.error || "Змін: " + t.changes.length) +
                  (t.locked ? " · заблокована" : "") +
                  (t === active ? " · ви тут" : "") +
                  "\n" +
                  (t.branch || "detached HEAD")
                : "Вільна гілка · " + t.branch) +
              " · " +
              t.hash.slice(0, 7),
          ),
          ...(!targets.length
            ? ["Git не зберігає назву гілки в самому коміті."]
            : []),
        ].join("\n");
      },
      active.hash &&
        active.hash !== last.hash &&
        targets.some((t) => t.hash === last.hash)
        ? () => compareTip(last.hash)
        : undefined,
    );
  }
  const boxes = docks.map(({ target, point, x, y }) => {
    const box = document.createElement("button");
    const folder = "path" in target;
    box.className = "endpoint dock " + (folder ? "worktree" : "branch");
    box.style.left = x + "px";
    box.style.top = y + "px";
    box.style.setProperty("--c", folder ? colors[0] : "#ffcc75");
    box.setAttribute("aria-current", String(target === active));
    const relation =
      target === primary
        ? "Основна папка"
        : !point
          ? "Папка"
          : target.hash === primary.hash
            ? "Спільний HEAD"
            : point.lane === mainLane
              ? "На основній лінії"
              : "Окрема лінія";
    const label = folder
      ? (target === active ? "● Ви тут · " : "") + relation
      : "ВІЛЬНА ГІЛКА";
    const status =
      "path" in target && target.changes.length
        ? " · Змін: " + target.changes.length
        : "";
    const ref = "path" in target ? target.branch || "detached HEAD" : "";
    box.append(
      graphKey(folder, label),
      part("b", targetName(target)),
      part(
        "code",
        [ref, target.hash.slice(0, 7)].filter(Boolean).join(" · ") ||
          "Без комітів",
      ),
    );
    if (folder && status)
      box.append(part("small", String(target.changes.length), "shelf-changes"));
    box.setAttribute(
      "aria-label",
      (folder ? "Worktree · " : "Вільна гілка · ") + targetName(target),
    );
    box.title =
      "path" in target
        ? ["Worktree · " + relation + status, target.path, ref, target.error]
            .filter(Boolean)
            .join("\n")
        : "Вільна гілка · " + target.branch;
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
  const key = part("span", "", "graph-key");
  key.append(
    graphKey(true, "Worktree"),
    graphKey(false, "Вільна гілка"),
    part("span", "◎ Злиття"),
  );
  key.title =
    "Лінії з’єднують коміти. Після злиття історія залишається, навіть якщо гілку видалено.";
  summary.replaceChildren(legend, back, label, next, key);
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
    hits.length = 0;
    // A merge can reach the viewport even when its two endpoints are outside it.
    for (const child of timeline) {
      if (child.x < left) continue;
      child.commit.parents.forEach((hash, order) => {
        const parent = points.get(hash);
        if (!parent || parent.x > right) return;
        const span = child.x - parent.x;
        const path = new Path2D();
        path.moveTo(parent.x, parent.y);
        const clearance = dockBottom.get(hash);
        if (graph.shelves.has(hash) && child.y <= parent.y) {
          // History stays on the rail. The shelf is only a pointer to HEAD.
          const bend =
            parent.x + graphGeometry.lead + graphGeometry.dockWidth + 12;
          path.lineTo(bend, parent.y);
          if (child.y === parent.y) path.lineTo(child.x, child.y);
          else
            path.bezierCurveTo(
              bend + 36,
              parent.y,
              child.x - 36,
              child.y,
              child.x,
              child.y,
            );
        } else if (clearance !== undefined) {
          const rail = clearance + 16;
          const radius = 24;
          const bend =
            parent.x + graphGeometry.lead + graphGeometry.dockWidth + 14;
          path.lineTo(parent.x, rail - radius);
          path.quadraticCurveTo(parent.x, rail, parent.x + radius, rail);
          path.lineTo(bend, rail);
          path.bezierCurveTo(
            (bend + child.x) / 2,
            rail,
            child.x - Math.min(54, span / 4),
            child.y,
            child.x,
            child.y,
          );
        } else if (parent.y === child.y) {
          path.lineTo(child.x, child.y);
        } else {
          const bend = Math.min(64, span / 2);
          const start = clearance === undefined ? bend : 16;
          path.bezierCurveTo(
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
        ctx.stroke(path);
        hits.push({
          path,
          parent,
          child,
          order,
          lane: order ? parent.lane : child.lane,
        });
      });
    }
    // At overview scale, several HEADs can be less than a pixel apart.
    // Spread only their badges, keeping each leader anchored to its commit.
    const occupied = new Set<string>();
    ctx.setLineDash(z < 0.25 ? [3 / z, 3 / z] : [5, 6]);
    for (const [i, dock] of docks.entries()) {
      const p = dock.point;
      let dx = dock.x,
        dy = dock.y;
      if (z < 0.25 && dx >= left && dx <= right && dy >= top && dy <= bottom) {
        const cols = Math.max(1, Math.floor(w / 28));
        const rows = Math.max(1, Math.floor(h / 28));
        const col = Math.min(cols - 1, Math.floor(((dx - left) * z) / 28));
        const row = Math.min(rows - 1, Math.floor(((dy - top) * z) / 28));
        search: for (let offset = 0; offset < cols; offset++) {
          const c = (col + offset) % cols;
          for (let j = 0; j < rows * 2; j++) {
            const r = row + (j % 2 ? 1 : -1) * Math.ceil(j / 2);
            if (r < 0 || r >= rows || occupied.has(c + "/" + r)) continue;
            occupied.add(c + "/" + r);
            dx = left + (c * 28 + 4) / z;
            dy = top + (r * 28 + 14) / z;
            break search;
          }
        }
      }
      boxes[i].style.left = dx + "px";
      boxes[i].style.top = dy + "px";
      if (!p || dx < left || p.x > right) continue;
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      if ("path" in dock.target && z >= 0.42) {
        ctx.setLineDash([]);
        ctx.lineTo(p.x + 22, p.y + 18);
        ctx.lineTo(p.x + 22, dy - 10);
        ctx.quadraticCurveTo(p.x + 22, dy, p.x + 32, dy);
        ctx.lineTo(dx, dy);
      } else if (dy !== p.y) ctx.quadraticCurveTo(p.x, dy, dx, dy);
      else ctx.lineTo(dx, dy);
      ctx.strokeStyle = "path" in dock.target ? colors[0] : palette(p.lane);
      ctx.lineWidth = Math.max(2, 1 / z);
      ctx.stroke();
      ctx.setLineDash(z < 0.25 ? [3 / z, 3 / z] : [5, 6]);
    }
    ctx.setLineDash([]);
    if (z >= 0.42) {
      ctx.font = "600 15px Segoe UI";
      ctx.textBaseline = "middle";
      for (const [lane, items] of refs) {
        const chain = lanes.get(lane)!;
        const first = chain[0],
          last = chain[chain.length - 1];
        const labels = new Map<GraphPoint, string[]>();
        for (const t of items)
          if (t.branch) {
            const p = points.get(t.hash)!;
            if (!labels.has(p)) labels.set(p, []);
            labels.get(p)!.push(t.branch);
          }
        const tip = labels.get(last);
        if (tip && first !== last) {
          if (!dockBottom.has(first.commit.hash)) labels.set(first, tip);
          else {
            ctx.fillStyle = palette(lane);
            ctx.fillText(
              "→ " + tip.join(" · "),
              first.x + 46,
              first.y - 30,
              214,
            );
          }
        }
        for (const [p, names] of labels) {
          if (p.x < left - 280 || p.x > right + 280) continue;
          let text = names.join(" · ");
          const start = p === first && !dockBottom.has(p.commit.hash);
          const room = last.x - first.x;
          const limit =
            room >= 300 &&
            labels.size <= 2 &&
            (start ||
              (p === last &&
                labels.has(first) &&
                !dockBottom.has(first.commit.hash)))
              ? Math.min(265, room / 2 + 28)
              : 108;
          if (ctx.measureText(text).width > limit) {
            const suffix = text.slice(-6);
            text = text.slice(0, -6).slice(0, 30);
            while (
              text.length &&
              ctx.measureText(text + "…" + suffix).width > limit
            )
              text = text.slice(0, -1);
            text += "…" + suffix;
          }
          const length = ctx.measureText(text).width;
          const tx = start ? p.x - 40 : p.x + 30 - length,
            ty = p.y - 30;
          ctx.fillStyle = "#101620";
          ctx.fillRect(tx - 2, ty - 10, ctx.measureText(text).width + 4, 20);
          ctx.fillStyle = palette(lane);
          ctx.fillText(text, tx, ty);
        }
      }
    }
    const keep = new Set<string>();
    const compact = visible.length > 900;
    map.classList.toggle("quiet", z < 0.53);
    map.classList.toggle("markers", z < 0.42);
    map.style.setProperty("--badge-scale", String(Math.max(1, 20 / (40 * z))));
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
      node.classList.toggle("merge", p.commit.parents.length > 1);
      node.dataset.short = hash.slice(0, 7);
      node.dataset.picked = String(hash === picked);

      node.classList.toggle("sideParent", sideParents.has(hash));
      node.classList.toggle("has-dock", dockBottom.has(hash));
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
        : Math.min(20, view.clientHeight * 0.52 - recent.y * z);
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
  return { draw, reset, select, inspect };
}
