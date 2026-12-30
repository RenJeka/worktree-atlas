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
const graphGeometry = { dockWidth: 214, dockHeight: 88, lead: 46 };

function layoutGraph<T extends { hash: string; branch: string; path?: string }>(
  commits: CommitInfo[],
  targets: T[],
  primary = targets[0],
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
  // Refs get the first lanes. Every remaining first-parent chain gets a lane,
  // including merged history whose original branch name no longer exists.
  if (primary) claim(primary.hash);
  for (const target of targets) claim(target.hash);
  for (const { commit } of points.values()) claim(commit.hash);

  // Keep the primary first-parent line continuous, then order lanes by refs.
  const laneOrder = new Map<number, number>();
  for (const point of [
    ...targets.map((target) => points.get(target.hash)),
    ...points.values(),
  ]) {
    if (point && !laneOrder.has(point.lane))
      laneOrder.set(point.lane, laneOrder.size);
  }
  for (const point of points.values()) point.lane = laneOrder.get(point.lane)!;

  const dockCounts = new Map<string, number>();
  for (const target of targets) {
    if (points.has(target.hash)) {
      dockCounts.set(target.hash, (dockCounts.get(target.hash) ?? 0) + 1);
    }
  }
  const stacks = Array.from({ length: lanes }, () => 1);
  const wide = new Set<number>();
  for (const point of timeline) {
    for (const hash of point.commit.parents) {
      const parent = points.get(hash);
      if (!parent) continue;
      point.rank = Math.max(point.rank, parent.rank + 1);
      if (dockCounts.has(hash)) wide.add(parent.rank);
    }
    stacks[point.lane] = Math.max(
      stacks[point.lane],
      dockCounts.get(point.commit.hash) ?? 0,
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
      if (order === 0) span.start = Math.min(span.start, parent.x);
      else spans[parent.lane].end = Math.max(spans[parent.lane].end, p.x);
    });
  }
  const main = points.get(primary?.hash)?.lane ?? 0;
  const tracks: { end: number; stack: number }[] = [];
  function pack(group: typeof spans) {
    const first = tracks.length;
    group.sort((a, b) => a.start - b.start || a.lane - b.lane);
    for (const span of group) {
      let row = first;
      while (row < tracks.length && tracks[row].end > span.start) row++;
      tracks[row] = {
        end: span.end,
        stack: Math.max(span.stack, tracks[row]?.stack ?? 1),
      };
      span.row = row;
    }
  }
  pack(spans.slice(0, main));
  const primaryRow = tracks.length;
  pack(spans.slice(main, main + 1));
  pack(spans.slice(main + 1));
  const rows: number[] = [];
  const dockGap = graphGeometry.dockHeight + 10;
  let bottom = 90;
  for (const { stack } of tracks) {
    rows.push(bottom);
    const gap = rows.length === primaryRow ? 150 : 116;
    bottom += gap + (stack - 1) * dockGap;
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
      y: point.y + index * dockGap,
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
    timeline,
    docks,
    dockBottom,
    width,
    height: Math.max(200, bottom - 24),
  };
}

if (typeof module !== "undefined")
  module.exports = { layoutGraph, graphGeometry };
