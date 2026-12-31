interface GraphPoint {
  commit: CommitInfo;
  lane: number;
  rank: number;
  x: number;
  y: number;
}
interface GraphDock<T> {
  target: T;
  point?: GraphPoint;
  x: number;
  y: number;
}
const graphGeometry = { dockWidth: 214, dockHeight: 88, lead: 46, shelf: 64 };

function layoutGraph<T extends { hash: string; branch: string; path?: string }>(
  commits: CommitInfo[],
  targets: T[],
  primary = targets[0],
  permanent: PermanentBranch[] = targets.filter((t) => t.branch === "main"),
) {
  const points = new Map<string, GraphPoint>();
  for (const commit of commits) {
    points.set(commit.hash, { commit, lane: -1, rank: 0, x: 0, y: 0 });
  }
  const timeline = [...points.values()].reverse();

  let lanes = 0;
  function claim(hash: string) {
    let point = points.get(hash);
    if (!point || point.lane >= 0) return;
    const lane = lanes++;
    while (point && point.lane < 0) {
      point.lane = lane;
      point = points.get(point.commit.parents[0]);
    }
  }
  // Branch priority is independent of the folder currently being inspected.
  const fixed = new Map<number, PermanentBranch[]>();
  for (const ref of permanent) {
    claim(ref.hash);
    const point = points.get(ref.hash);
    if (!point) continue;
    if (!fixed.has(point.lane)) fixed.set(point.lane, []);
    fixed.get(point.lane)!.push(ref);
  }
  if (primary) claim(primary.hash);
  for (const target of targets) claim(target.hash);
  for (const { commit } of points.values()) claim(commit.hash);
  const dockCounts = new Map<string, number>();
  const shelves = new Set<string>();
  for (const target of targets) {
    if (points.has(target.hash)) {
      if (target.path) shelves.add(target.hash);
      dockCounts.set(target.hash, (dockCounts.get(target.hash) ?? 0) + 1);
    }
  }
  const dockGap = graphGeometry.dockHeight + 10;
  const stacks = Array.from({ length: lanes }, () => 0);
  const wide = new Set<number>();
  for (const point of timeline) {
    for (const hash of point.commit.parents) {
      const parent = points.get(hash);
      if (!parent) continue;
      point.rank = Math.max(point.rank, parent.rank + 1);
      if (dockCounts.has(hash)) wide.add(parent.rank);
    }
    const hash = point.commit.hash;
    const extra = ((dockCounts.get(hash) ?? 1) - 1) * dockGap;
    stacks[point.lane] = Math.max(
      stacks[point.lane],
      extra + (shelves.has(hash) ? graphGeometry.shelf - 12 : 0),
    );
  }
  const columns: number[] = [];
  const last = timeline.reduce((rank, point) => Math.max(rank, point.rank), 0);
  for (let rank = 0, x = 90; rank <= last; rank++) {
    columns.push(x);
    x += wide.has(rank) ? 350 : 156;
  }
  // A lane identifies a chain, not a permanent screen row. Reserve its
  // horizontal span from the fork through the last merge or card.
  const spans = stacks.map((stack, lane) => ({
    lane,
    stack,
    start: Infinity,
    end: 0,
    row: 0,
    parent: -1,
  }));
  for (const p of timeline) {
    p.x = columns[p.rank];
    const span = spans[p.lane];
    const tail = dockCounts.has(p.commit.hash)
      ? graphGeometry.lead + graphGeometry.dockWidth + 16
      : 76;
    span.start = Math.min(span.start, p.x - 76);
    span.end = Math.max(span.end, p.x + tail);
    p.commit.parents.forEach((hash, order) => {
      const parent = points.get(hash);
      if (!parent || parent.lane === p.lane) return;
      if (order === 0) {
        span.parent = parent.lane;
        span.start = Math.min(span.start, parent.x);
      } else spans[parent.lane].end = Math.max(spans[parent.lane].end, p.x);
    });
  }
  // A parent span starts before its fork. Reserve permanent rows first,
  // then reuse a free row only below the actual first-parent chain.
  const reserved = Math.min(lanes, Math.max(1, fixed.size));
  const tracks = spans.slice(0, reserved).map((span) => {
    span.row = span.lane;
    return { end: Infinity, stack: span.stack };
  });
  const remaining = spans
    .slice(reserved)
    .sort((a, b) => a.start - b.start || b.end - a.end || a.lane - b.lane);
  for (const span of remaining) {
    let row = Math.max(
      reserved,
      span.parent < 0 ? 0 : spans[span.parent].row + 1,
    );
    while (row < tracks.length && tracks[row].end > span.start) row++;
    tracks[row] = {
      end: span.end,
      stack: Math.max(span.stack, tracks[row]?.stack ?? 0),
    };
    span.row = row;
  }
  const rows: number[] = [];
  let bottom = 56;
  for (const { stack } of tracks) {
    rows.push(bottom);
    bottom += 116 + stack;
  }
  for (const point of timeline) {
    point.y = rows[spans[point.lane].row];
  }
  const used = new Map<string, number>();
  const docks: GraphDock<T>[] = targets.map((target) => {
    const point = points.get(target.hash);
    if (!point) {
      const y = bottom;
      bottom += dockGap;
      return { target, x: columns[last] + graphGeometry.lead, y };
    }
    const index = used.get(target.hash) ?? 0;
    used.set(target.hash, index + 1);
    return {
      target,
      point,
      x: point.x + graphGeometry.lead,
      y:
        point.y +
        (shelves.has(target.hash) ? graphGeometry.shelf : 0) +
        index * dockGap,
    };
  });
  const dockBottom = new Map<string, number>();
  for (const dock of docks) {
    if (dock.point)
      dockBottom.set(dock.target.hash, dock.y + graphGeometry.dockHeight / 2);
  }
  timeline.sort((a, b) => a.x - b.x || a.lane - b.lane);
  const width =
    columns[last] + graphGeometry.lead + graphGeometry.dockWidth + 32;
  return {
    points,
    fixed,
    timeline,
    docks,
    dockBottom,
    shelves,
    width,
    height: Math.max(200, bottom - 24),
  };
}

// Git supplies children before parents. Propagate one bit per tip through
// every parent, including the second and later parents of merges.
function uniqueCommits(commits: CommitInfo[], left: string, right: string) {
  const mask = new Map<string, number>([
    [left, 1],
    [right, left === right ? 3 : 2],
  ]);
  const sides: CommitInfo[][] = [[], []];
  for (const c of commits) {
    const side = mask.get(c.hash);
    if (!side) continue;
    if (side !== 3) sides[side - 1].push(c);
    for (const hash of c.parents) mask.set(hash, (mask.get(hash) ?? 0) | side);
  }
  return sides;
}

// Walk the final cubic backwards from the merge. Its tangent at t=1
// is horizontal even when the incoming line is almost vertical.
function mergeArrow(
  child: { x: number; y: number },
  startX: number,
  startY: number,
  controlX: number,
  endControlX: number,
  scale: number,
) {
  const size = Math.max(1, 0.76 / scale);
  function offset(distance: number) {
    let lo = 0,
      hi = 1;
    for (let i = 0; i < 12; i++) {
      const t = (lo + hi) / 2,
        u = 1 - t;
      const dx =
        3 * u * u * t * (child.x - endControlX) +
        3 * u * t * t * (child.x - controlX) +
        t * t * t * (child.x - startX);
      const dy = t * t * (3 - 2 * t) * (child.y - startY);
      if (Math.hypot(dx, dy) < distance) lo = t;
      else hi = t;
    }
    const t = hi,
      u = 1 - t;
    return {
      x:
        u * u * u * child.x +
        3 * u * u * t * endControlX +
        3 * u * t * t * controlX +
        t * t * t * startX,
      y: child.y + t * t * (3 - 2 * t) * (startY - child.y),
    };
  }
  const tip = offset(16 + 3 * size),
    base = offset(16 + 17 * size);
  return { tip, base, angle: Math.atan2(tip.y - base.y, tip.x - base.x), size };
}
// A merge subject is evidence about the second parent, never a live ref.
function mergeSources(commits: CommitInfo[]) {
  const result = new Map<
    string,
    { name: string; into?: string; hash: string }[]
  >();
  for (const c of commits) {
    if (c.parents.length !== 2) continue;
    const match =
      /^Merge (?:branch|remote-tracking branch) '([^'\s]+)'(?: into '?([^'\s]+)'?)?$/.exec(
        c.subject,
      );
    if (!match) continue;
    const tip = c.parents[1];
    if (!result.has(tip)) result.set(tip, []);
    result.get(tip)!.push({ name: match[1], into: match[2], hash: c.hash });
  }
  return result;
}
function historyIndex(s: Snapshot, active: string) {
  const included = new Set([active]);
  const merged = new Map<string, CommitInfo[]>();
  const local = new Map<string, string>();
  const detached = new Set<string>();
  const remoteByName = new Map<string, Snapshot["remoteTips"]>();
  const remoteAt = new Map<string, string[]>();
  for (const t of [...s.trees, ...s.free]) {
    if (t.branch) local.set(t.branch, t.hash);
    else if (t.hash) detached.add(t.hash);
  }
  for (const tip of s.remoteTips ?? []) {
    const name = tip.branch.slice(tip.branch.indexOf("/") + 1);
    if (!remoteByName.has(name)) remoteByName.set(name, []);
    remoteByName.get(name)!.push(tip);
    if (!remoteAt.has(tip.hash)) remoteAt.set(tip.hash, []);
    remoteAt.get(tip.hash)!.push(tip.branch);
  }
  // Snapshot order is topological, newest first.
  for (const c of s.commits) {
    if (included.has(c.hash))
      for (const parent of c.parents) included.add(parent);
    for (const parent of c.parents.slice(1)) {
      if (!merged.has(parent)) merged.set(parent, []);
      merged.get(parent)!.push(c);
    }
  }
  return {
    included,
    merged,
    local,
    detached,
    remoteByName,
    remoteAt,
    sources: mergeSources(s.commits),
  };
}

function describeProgress({ counts: [oldOnly, newOnly], bases }: Comparison) {
  if (!oldOnly && !newOnly) return "Той самий коміт";
  if (!oldOnly) return "Містить цей коміт · ще " + newOnly;
  if (!newOnly) return "Старіша вершина · бракує " + oldOnly;
  if (!bases.length) return "Спільного предка не знайдено";
  return "Історії розійшлися · лише тут " + oldOnly + " · лише там " + newOnly;
}
if (typeof module !== "undefined")
  module.exports = {
    layoutGraph,
    graphGeometry,
    uniqueCommits,
    mergeArrow,
    mergeSources,
    historyIndex,
    describeProgress,
  };
