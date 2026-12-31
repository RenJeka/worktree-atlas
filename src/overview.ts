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
    s.permanent,
  );
  const { points, timeline, docks, dockBottom } = graph;
  const sequence = new Map(timeline.map((p, i) => [p.commit.hash, i]));
  const mainLane = 0;
  const railName = (ref: PermanentBranch) =>
    ref.remote ? "☁ " + ref.remote : ref.branch || "detached HEAD";
  const palette = (lane: number) => {
    if (lane === mainLane) return "#bb9aff";
    const ref = graph.fixed.get(lane)?.[0];
    if (ref)
      return (
        ({ stage: "#ffda62", develop: "#76baff" } as Record<string, string>)[
          ref.branch
        ] ?? ["#67d7e8", "#f794bd", "#c5db72"][lane % 3]
      );
    return ["#5ce6bc", "#95b9ef", "#ffa269", "#f29bcf"][(lane - 1) % 4];
  };
  width = graph.width;
  height = graph.height;
  map.replaceChildren();
  map.style.width = width + "px";
  map.style.height = height + "px";
  const layer = el("edges") as HTMLCanvasElement;
  const ctx = layer.getContext("2d")!;
  const nodes = new Map<string, HTMLButtonElement>();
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
  const history = historyIndex(s, active.hash);
  const { sources, remoteAt: remote } = history;
  const progress = new Map<string, Promise<string>>();
  function status(hash: string) {
    const flags: { icon: string; label: string; type: string }[] = [];
    if (history.merged.has(hash))
      flags.push({ icon: "✓", label: "Злито", type: "merged" });
    if (history.detached.has(hash))
      flags.push({
        icon: "◇",
        label: "Папка без гілки · detached HEAD",
        type: "detached",
      });
    const names = sources.get(hash) ?? [];
    const missing = names.filter((m) => !history.local.has(m.name));
    if (missing.length)
      flags.push({
        icon: "⊘",
        label:
          "Немає локально · " +
          [...new Set(missing.map((m) => m.name))].join(", "),
        type: "absent",
      });
    if (remote.has(hash) || names.some((m) => history.remoteByName.has(m.name)))
      flags.push({
        icon: "☁",
        label: "Є збережена віддалена гілка",
        type: "remote",
      });
    return flags;
  }
  function describe(hash: string) {
    const block = part("section", "", "history-summary");
    const chips = part("div", "", "history-flags");
    for (const flag of status(hash))
      chips.append(
        part("span", flag.icon + " " + flag.label, "state-" + flag.type),
      );
    if (chips.childElementCount) block.append(chips);
    const merges = history.merged.get(hash) ?? [];
    const nav = part("div", "", "history-jumps");
    function jump(label: string, destination: string) {
      const to = sequence.get(destination);
      if (to === undefined) return;
      const link = document.createElement("button");
      link.textContent = label + " · " + destination.slice(0, 7);
      link.onclick = () => {
        track(to, true);
        view.focus({ preventScroll: true });
      };
      nav.append(link);
    }
    const point = points.get(hash);
    if (point && point.lane !== mainLane) {
      const fork = lanes.get(point.lane)?.[0].commit.parents[0];
      if (fork) jump("↖ До розвилки", fork);
    }
    const names = new Set<string>();
    for (const merge of merges) {
      const source = sources.get(hash)?.find((m) => m.hash === merge.hash);
      if (source) names.add(source.name);
      const line = source
        ? source.name + (source.into ? " → " + source.into : "")
        : merge.subject;
      const entry = detailRow("Злиття", line + " · " + merge.hash.slice(0, 8));
      entry.append(
        part(
          "small",
          new Date(merge.date).toLocaleDateString("uk-UA") +
            " · " +
            merge.author,
        ),
      );
      block.append(entry);
      jump("До злиття ↗", merge.hash);
    }
    if (nav.childElementCount) block.append(nav);
    if (active.hash)
      block.append(
        part(
          "div",
          history.included.has(hash)
            ? "✓ Коміт є в історії активної папки"
            : "Коміту немає в історії активної папки",
          "history-active",
        ),
      );
    for (const name of names) {
      const local = history.local.get(name);
      if (local && local !== hash)
        block.append(detailRow("Локальна", name + " · " + local.slice(0, 8)));
    }
    for (const branch of remote.get(hash) ?? [])
      block.append(detailRow("Збережено", branch + " · той самий коміт"));
    const related = [...names]
      .flatMap((name) => history.remoteByName.get(name) ?? [])
      .filter((t) => t.hash !== hash);
    for (const tip of related) {
      const row = part("div", "", "history-remote");
      const info = part("small", "Порівнюю історії…");
      row.append(
        part("b", "☁ " + tip.branch + " · " + tip.hash.slice(0, 8)),
        info,
      );
      block.append(row);
      window.setTimeout(async () => {
        if (!info.isConnected || card.hidden) return;
        const key = hash + ":" + tip.hash;
        if (!progress.has(key))
          progress.set(
            key,
            window.atlas
              .compare(hash, tip.hash)
              .then(describeProgress)
              .catch(() => {
                progress.delete(key);
                return "Не вдалося порівняти збережені коміти";
              }),
          );
        info.textContent = await progress.get(key)!;
        if (info.isConnected && !card.hidden) placeCard();
      }, 300);
    }
    return block;
  }
  const extraLabels = new Map<number, string>();
  for (const [lane, chain] of lanes) {
    const hash = chain.at(-1)!.commit.hash;
    const rail = graph.fixed.get(lane)?.[0];
    if (rail) {
      if (!refs.has(lane)) refs.set(lane, []);
      if (rail.remote) extraLabels.set(lane, railName(rail));
      continue;
    }
    if (refs.get(lane)?.some((t) => t.hash === hash)) continue;
    const names = new Set(sources.get(hash)?.map((m) => m.name));
    if (remote.has(hash))
      extraLabels.set(lane, "☁ " + remote.get(hash)!.join(" · "));
    else if (names.size === 1) extraLabels.set(lane, "↳ " + [...names][0]);
    else continue;
    if (!refs.has(lane)) refs.set(lane, []);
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
      (graph.fixed.has(lane) ? railName(graph.fixed.get(lane)![0]) : "") ||
      targets
        .filter((t) => t.hash === last.hash && t.branch)
        .map((t) => t.branch)
        .join(" · ") ||
      extraLabels.get(lane) ||
      (targets.some((t) => t.hash === last.hash)
        ? "Окремий коміт · detached HEAD"
        : "Історія без назви гілки");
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
        const panel = part("div", "", "edge-details");
        const focus = order ? parent.commit.hash : last.hash;
        panel.append(describe(focus));
        const flow = part("section", "", "edge-flow");
        flow.append(part("strong", relation));
        for (const [i, p] of [parent, child].entries()) {
          const row = part("div", "", "flow-row");
          const rail = graph.fixed.get(p.lane)?.[0];
          const names = rail
            ? [railName(rail)]
            : (refs.get(p.lane) ?? [])
                .filter(
                  (t) =>
                    t.branch &&
                    t.hash === lanes.get(p.lane)!.at(-1)!.commit.hash,
                )
                .map((t) => t.branch);
          row.style.setProperty("--tone", palette(p.lane));
          row.append(
            part("small", i ? "Куди" : "Звідки"),
            part("code", p.commit.hash.slice(0, 7)),
            part("div", p.commit.subject),
          );
          if (!names.length && extraLabels.has(p.lane))
            names.push(extraLabels.get(p.lane)!);
          if (names.length) row.append(part("em", names.join(" · ")));
          flow.append(row);
        }
        const stats = part("section", "", "edge-stats");
        for (const [label, value] of [
          ["Коміти", chain.length],
          ["Злиття", merges],
          ["Автори", authors.size],
        ]) {
          const cell = part("div", "");
          cell.append(part("b", String(value)), part("small", String(label)));
          stats.append(cell);
        }
        panel.append(
          flow,
          stats,
          detailRow("Автори", [...authors].join(", ")),
          detailRow(
            "Початок",
            first.hash.slice(0, 7) +
              " · " +
              new Date(first.date).toLocaleDateString("uk-UA"),
          ),
        );
        if (first.parents.length)
          panel.append(detailRow("Перед ним", first.parents[0].slice(0, 7)));
        for (const t of targets) {
          const folder = "path" in t;
          const group = part("section", "", folder ? "edge-tree" : "edge-free");
          group.append(
            graphKey(folder, folder ? targetName(t) : t.branch),
            part(
              "code",
              (folder ? (t.branch || "detached HEAD") + " · " : "") +
                t.hash.slice(0, 7),
            ),
          );
          if (folder)
            group.append(
              part("div", t.path),
              part(
                "small",
                [
                  t.error || "Змін: " + t.changes.length,
                  t.locked ? "Заблоковано" : "",
                  t === active ? "Ви тут" : "",
                ]
                  .filter(Boolean)
                  .join(" · "),
              ),
            );
          panel.append(group);
        }
        return panel;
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
    if (
      !folder &&
      point &&
      graph.fixed
        .get(point.lane)
        ?.some((ref) => ref.branch === target.branch && !ref.remote)
    ) {
      box.classList.add("fixed-branch");
      box.style.setProperty("--rail", palette(point.lane));
    }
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
    box.dataset.hint =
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
  const railBar = el("rail-bar");
  railBar.replaceChildren();
  railBar.hidden = !graph.fixed.size;
  railBar.append(part("span", "Доріжки"));
  for (const [lane, branches] of graph.fixed) {
    for (const ref of branches) {
      const jump = document.createElement("button");
      jump.style.setProperty("--rail", palette(lane));
      jump.textContent = railName(ref);
      const point = points.get(ref.hash)!;
      jump.dataset.hint = [
        railName(ref) + " · " + ref.hash.slice(0, 8),
        ref.remote ? "Збережена віддалена гілка" : "Локальна історія",
        ref !== branches[0] ? "Спільна доріжка з " + railName(branches[0]) : "",
        "Показати вершину на графі",
      ]
        .filter(Boolean)
        .join("\n");
      jump.onclick = () => track(sequence.get(point.commit.hash)!, true);
      railBar.append(jump);
    }
  }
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
    part("span", "➜ ◎ Злиття"),
  );
  key.dataset.hint =
    "✓ Коміт увійшов у злиття\n⊘ Історичної гілки немає локально\n◇ Worktree без гілки\n↳ Назва із запису злиття\n☁ Збережена віддалена гілка";
  summary.replaceChildren(legend, back, label, next, key);
  summary.classList.add("timeline");
  let index = sequence.get(active.hash) ?? timeline.length - 1;
  function track(to: number, center = false) {
    index = to;
    const point = timeline[index];
    label.textContent = point
      ? point.commit.hash.slice(0, 7) + "  ·  " + point.commit.subject
      : "Історія порожня";
    label.dataset.hint = label.textContent;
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
    const arrows: { shape: ReturnType<typeof mergeArrow>; color: string }[] =
      [];
    // A merge can reach the viewport even when its two endpoints are outside it.
    for (const child of timeline) {
      if (child.x < left) continue;
      child.commit.parents.forEach((hash, order) => {
        const parent = points.get(hash);
        if (!parent || parent.x > right) return;
        const span = child.x - parent.x;
        const path = new Path2D();
        const color = palette(order > 0 ? parent.lane : child.lane);
        function finish(x0: number, y0: number, x1: number, x2: number) {
          path.bezierCurveTo(x1, y0, x2, child.y, child.x, child.y);
          if (
            order > 0 &&
            z >= 0.23 &&
            child.x < right + 90 &&
            child.y >= top - 90 &&
            child.y <= bottom + 90
          )
            arrows.push({ shape: mergeArrow(child, x0, y0, x1, x2, z), color });
        }
        path.moveTo(parent.x, parent.y);
        const clearance = dockBottom.get(hash);
        if (graph.shelves.has(hash) && child.y <= parent.y) {
          // History stays on the rail. The shelf is only a pointer to HEAD.
          const bend =
            parent.x + graphGeometry.lead + graphGeometry.dockWidth + 12;
          path.lineTo(bend, parent.y);
          finish(bend, parent.y, bend + 36, child.x - 36);
        } else if (clearance !== undefined) {
          const rail = clearance + 16;
          const radius = 24;
          const bend =
            parent.x + graphGeometry.lead + graphGeometry.dockWidth + 14;
          path.lineTo(parent.x, rail - radius);
          path.quadraticCurveTo(parent.x, rail, parent.x + radius, rail);
          path.lineTo(bend, rail);
          finish(
            bend,
            rail,
            (bend + child.x) / 2,
            child.x - Math.min(54, span / 4),
          );
        } else {
          const bend = Math.min(64, span / 2);
          finish(parent.x, parent.y, parent.x + bend, child.x - bend);
        }
        ctx.strokeStyle = color;
        ctx.lineWidth =
          graph.fixed.has(order ? parent.lane : child.lane) ||
          child.commit.hash === active.hash
            ? 5
            : 4;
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
    for (const {
      shape: { tip, base, angle, size },
      color,
    } of arrows) {
      const dx = Math.sin(angle) * 7 * size,
        dy = Math.cos(angle) * 7 * size;
      ctx.beginPath();
      ctx.moveTo(tip.x, tip.y);
      ctx.lineTo(base.x - dx, base.y + dy);
      ctx.lineTo(base.x + dx, base.y - dy);
      ctx.closePath();
      ctx.strokeStyle = "#101620";
      ctx.lineWidth = 3 * size;
      ctx.stroke();
      ctx.fillStyle = color;
      ctx.fill();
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
        if (extraLabels.has(lane)) labels.set(last, [extraLabels.get(lane)!]);
        const rails = graph.fixed.get(lane);
        if (rails) {
          for (const ref of rails)
            if (ref.remote) {
              const point = points.get(ref.hash)!;
              labels.set(point, [
                ...new Set([railName(ref), ...(labels.get(point) ?? [])]),
              ]);
            }
          const name = railName(rails[0]);
          if (
            first.x < left - 80 &&
            last.x > left + 300 &&
            first.y > top &&
            first.y < bottom
          ) {
            ctx.fillStyle = palette(lane);
            ctx.fillText(name, left + 14 / z, first.y - 30, 210);
          }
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
          const start =
            p === first && first !== last && !dockBottom.has(p.commit.hash);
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
          const tx = start ? p.x - 40 : p.x + 24 - length,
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
      const flags = status(hash);
      if (flags.length) {
        const mark = part("span", "", "history-mark");
        for (const flag of flags)
          mark.append(part("span", flag.icon, "state-" + flag.type));
        node.append(mark);
        node.setAttribute(
          "aria-label",
          [p.commit.subject, ...flags.map((f) => f.label)].join(". "),
        );
      }
      node.dataset.short = hash.slice(0, 7);
      node.dataset.picked = String(hash === picked);

      node.classList.toggle(
        "upper",
        p.commit.parents.length > 1 &&
          p.lane === mainLane &&
          !dockBottom.has(hash) &&
          p !== lanes.get(p.lane)?.[0],
      );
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
  return { draw, reset, select, inspect, describe };
}
