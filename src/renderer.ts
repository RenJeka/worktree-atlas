const el = (id: string) => document.getElementById(id)!;
const button = (id: string) => el(id) as HTMLButtonElement;
const view = document.querySelector("main")!,
  map = el("map"),
  card = el("card");
const colors = ["#5ce6bc", "#bb9aff", "#95b9ef", "#ffab91", "#f29bcf"];
let data: Snapshot | undefined, selected: TreeInfo | undefined;
let anchor: HTMLButtonElement | null = null,
  pinned = false,
  timer = 0,
  requestId = 0;
function closeCard() {
  clearTimeout(timer);
  anchor?.classList.remove("pinned");
  anchor = null;
  pinned = false;
  card.hidden = true;
  requestId++;
}
function deferClose() {
  clearTimeout(timer);
  if (!pinned) timer = window.setTimeout(closeCard, 200);
}
function placeCard() {
  if (!anchor) return;
  const r = anchor.getBoundingClientRect(),
    w = card.offsetWidth,
    h = card.offsetHeight;
  const left = r.right + w + 20 < innerWidth ? r.right + 12 : r.left - w - 12;
  card.style.left = Math.max(8, left) + "px";
  card.style.top =
    Math.max(8, Math.min(innerHeight - h - 8, r.top - 32)) + "px";
}
async function showCard(node: HTMLButtonElement, c: CommitInfo, lock: boolean) {
  if (pinned && !lock) return;
  clearTimeout(timer);
  if (lock) {
    pinned = true;
    node.classList.add("pinned");
  }
  if (anchor === node) return;
  anchor = node;
  const id = ++requestId;
  el("author").textContent = c.author;
  el("date").textContent = new Date(c.date).toLocaleString("uk-UA");
  el("hash").textContent = c.hash;
  el("message").textContent = c.subject;
  card.hidden = false;
  card.scrollTop = 0;
  placeCard();
  const text = await window.atlas
    .details(c.hash)
    .catch(() => c.subject + "\nНе вдалося прочитати зміни");
  if (id === requestId) {
    el("message").textContent = text;
    placeCard();
  }
}
card.onpointerenter = () => clearTimeout(timer);
card.onpointerleave = deferClose;
el("close").onclick = closeCard;
document.addEventListener(
  "pointerdown",
  (e) => {
    if (!card.contains(e.target as Node) && !anchor?.contains(e.target as Node))
      closeCard();
  },
  true,
);
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") closeCard();
});
window.addEventListener("resize", placeCard);

let x = 0,
  y = 0,
  z = 1,
  width = 0,
  height = 0,
  fit = 1;
function paint() {
  const w = view.clientWidth,
    h = view.clientHeight;
  x = Math.min(w * 0.55, Math.max(w * 0.45 - width * z, x));
  y = Math.min(h * 0.55, Math.max(h * 0.45 - height * z, y));
  map.style.transform = "translate(" + x + "px," + y + "px) scale(" + z + ")";
  el("reset").textContent = Math.round(z * 100) + "%";
  view.style.backgroundPosition = "center," + x + "px " + y + "px";
  if (!pinned) closeCard();
}
function fitAll() {
  if (!width) return;
  const w = view.clientWidth,
    h = view.clientHeight;
  z = fit = Math.min(1.3, w / width, h / height);
  x = (w - width * z) / 2;
  y = (h - height * z) / 2;
  paint();
}
function zoom(n: number, u = view.clientWidth / 2, v = view.clientHeight / 2) {
  const next = Math.min(3, Math.max(fit * 0.6, z * Math.pow(1.2, n)));
  x = u - ((u - x) * next) / z;
  y = v - ((v - y) * next) / z;
  z = next;
  paint();
}
el("fit").onclick = el("reset").onclick = fitAll;
el("plus").onclick = () => zoom(1);
el("minus").onclick = () => zoom(-1);
view.onwheel = (e) => {
  if (e.ctrlKey || e.metaKey || !e.deltaY) return;
  e.preventDefault();
  const b = view.getBoundingClientRect();
  zoom(
    -Math.sign(e.deltaY) *
      Math.min(1, (Math.abs(e.deltaY) * (e.deltaMode ? 32 : 1)) / 90),
    e.clientX - b.left,
    e.clientY - b.top,
  );
};
let drag: number[] | null = null;
view.onpointerdown = (e) => {
  if (!e.isPrimary || e.button !== 0 || (e.target as Element).closest("button"))
    return;
  view.focus({ preventScroll: true });
  view.setPointerCapture(e.pointerId);
  drag = [e.clientX - x, e.clientY - y, e.pointerId];
  view.classList.add("drag");
};
view.onpointermove = (e) => {
  if (drag && drag[2] === e.pointerId) {
    x = e.clientX - drag[0];
    y = e.clientY - drag[1];
    paint();
  }
};
view.onlostpointercapture = () => {
  drag = null;
  view.classList.remove("drag");
};
view.onkeydown = (e) => {
  const d: Record<string, number[]> = {
    ArrowLeft: [70, 0],
    ArrowRight: [-70, 0],
    ArrowUp: [0, 70],
    ArrowDown: [0, -70],
  };
  if (d[e.key]) {
    e.preventDefault();
    x += d[e.key][0];
    y += d[e.key][1];
    paint();
  }
  if (e.key === "Home") {
    e.preventDefault();
    fitAll();
  }
};
new ResizeObserver(fitAll).observe(view);

function nameOf(path: string) {
  return path.split(/[\\/]/).pop() || path;
}
function activeTree(s: Snapshot) {
  return s.trees.find((t) => t.path === s.active) ?? s.trees[0];
}
function actions() {
  for (const key of ["go", "files", "reveal"])
    button(key).disabled = !selected || !!selected.error;
  button("go").disabled ||= selected?.path === data?.active;
  button("go").textContent =
    selected && selected.path === data?.active
      ? "Ви тут"
      : "Перейти в цю папку";
  button("center").disabled = button("refresh").disabled = !data;
}
function select(t: TreeInfo) {
  selected = t;
  for (const node of map.querySelectorAll<HTMLButtonElement>(".tree")) {
    const chosen = node.dataset.path === t.path;
    node.classList.toggle("focus", chosen);
    node.setAttribute("aria-pressed", String(chosen));
    node.querySelector("strong")!.textContent =
      node.getAttribute("aria-current") === "true"
        ? "● ВИ ТУТ"
        : chosen
          ? "ОГЛЯД"
          : "";
    node.querySelector<HTMLElement>(".files")!.hidden =
      !chosen || !t.changes.length;
  }
  el("info").textContent = t.error || t.path;
  el("info").title = t.path;
  actions();
}

function render(s: Snapshot) {
  closeCard();
  map.replaceChildren();
  el("empty").hidden = true;
  const active = activeTree(s);
  const rows: Array<TreeInfo | Snapshot["free"][number]> = [
    ...s.trees,
    ...s.free,
  ];
  const lit = colors[s.trees.indexOf(active) % colors.length];
  document.body.style.setProperty("--lit", lit);
  el("active").hidden = false;
  el("active").textContent =
    "● ВИ ТУТ　" + (active.branch || "detached") + " / " + nameOf(active.path);
  el("project").textContent = nameOf(s.trees[0].path);
  el("stats").textContent =
    "Папок: " +
    s.trees.length +
    " · Вільних гілок: " +
    s.free.length +
    " · Комітів: " +
    s.commits.length;
  const lookup = new Map(s.commits.map((c) => [c.hash, c]));
  const positions = new Map<string, { col: number; row: number }>();
  const occupied = new Set<string>();
  let lanes = rows.length;
  // Parents precede children. Shared ancestors have a single node.
  function layout(hash: string, row: number): number {
    const c = lookup.get(hash);
    if (!c) return -1;
    const existing = positions.get(hash);
    if (existing) return existing.col;
    const col =
      1 +
      Math.max(
        -1,
        ...c.parents.map((p, i) =>
          layout(p, i && !positions.has(p) && lookup.has(p) ? lanes++ : row),
        ),
      );
    if (occupied.has(row + ":" + col)) row = lanes++;
    occupied.add(row + ":" + col);
    positions.set(hash, { col, row });
    return col;
  }
  rows.forEach((r, i) => layout(r.hash, i));
  const last = Math.max(0, ...Array.from(positions.values(), (p) => p.col));
  const right = 245 + last * 154;
  width = right + 362;
  height = Math.max(410, lanes * 225 + 48);
  map.style.width = width + "px";
  map.style.height = height + "px";
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.classList.add("graph");
  map.append(svg);
  const cy = (row: number) => height / 2 + (row - (lanes - 1) / 2) * 225;
  const cx = (col: number) => 90 + col * 154;
  function line(
    a: number,
    b: number,
    c: number,
    d: number,
    color: string,
    hot: boolean,
    dashed = false,
  ) {
    const path = document.createElementNS(svg.namespaceURI, "path");
    const mid = (a + c) / 2;
    path.setAttribute(
      "d",
      "M" +
        a +
        " " +
        b +
        " C" +
        mid +
        " " +
        b +
        " " +
        mid +
        " " +
        d +
        " " +
        c +
        " " +
        d,
    );
    path.setAttribute("stroke", color);
    if (hot) path.classList.add("lit");
    if (dashed) path.setAttribute("stroke-dasharray", "6 6");
    svg.append(path);
  }
  function add(cls: string, left: number, top: number, color: string) {
    const node = document.createElement("button");
    node.className = cls;
    node.style.left = left + "px";
    node.style.top = top + "px";
    node.style.setProperty("--c", color);
    map.append(node);
    return node;
  }
  const hot = new Set<string>();
  function trace(hash: string) {
    if (hot.has(hash) || !lookup.has(hash)) return;
    hot.add(hash);
    lookup.get(hash)!.parents.forEach(trace);
  }
  trace(active.hash);
  for (const [hash, p] of positions) {
    const c = lookup.get(hash)!,
      a = cx(p.col),
      b = cy(p.row);
    const color = hot.has(hash) ? lit : colors[p.row % colors.length];
    for (const parent of c.parents) {
      const q = positions.get(parent);
      if (q) line(cx(q.col), cy(q.row), a, b, color, hot.has(hash));
    }
    const node = add(
      "node" + (hash === active.hash ? " hot" : ""),
      a,
      b,
      color,
    );
    node.dataset.label = c.subject || "Без назви";
    node.setAttribute("aria-label", node.dataset.label);
    node.onpointerenter = () => {
      if (!drag) void showCard(node, c, false);
    };
    node.onpointerleave = deferClose;
    node.onfocus = () => showCard(node, c, false);
    node.onblur = deferClose;
    node.onclick = () => {
      if (anchor !== node) closeCard();
      void showCard(node, c, true);
    };
  }
  rows.forEach((t, i) => {
    const color = i < s.trees.length ? colors[i % colors.length] : "#ffc174";
    const pos = positions.get(t.hash),
      b = cy(i);
    if (pos)
      line(cx(pos.col), cy(pos.row), right, b, color, t === active, true);
    if (!("path" in t)) {
      const node = add("free", right, b, color);
      node.textContent = t.branch + " · без папки";
      node.title = t.branch;
      node.onclick = () =>
        map
          .querySelectorAll<HTMLButtonElement>(".node")
          [Array.from(positions.keys()).indexOf(t.hash)]?.click();
      return;
    }
    const node = add("tree", right, b, color);
    node.setAttribute("aria-current", String(t === active));
    node.dataset.path = t.path;
    node.title = t.path;
    node.innerHTML =
      '<div class="row"><b></b><i></i><strong></strong></div><code></code><small></small><div class="files"></div>';
    node.querySelector("b")!.textContent = nameOf(t.path);
    node.querySelector("code")!.textContent =
      "HEAD → " + (t.branch || "detached") + (t.hash ? "" : " · без комітів");
    node.querySelector("small")!.textContent =
      t.error ||
      (t.locked ? "🔒 " : "") +
        (t.changes.length ? "Зміни: " + t.changes.length : "✓ Без змін");
    node.querySelector(".files")!.textContent = t.changes
      .slice(0, 2)
      .join(" · ");
    node.onclick = () => select(t);
  });
  select(s.trees.find((t) => t.path === selected?.path) ?? active);
}

async function loadProject(choose: boolean) {
  button("open").disabled = button("refresh").disabled = true;
  const previous = el("info").textContent;
  el("info").textContent = "Читаю Git…";
  try {
    const s = await window.atlas.load(choose);
    if (!s) {
      el("info").textContent = previous;
      return;
    }
    data = s;
    if (choose) selected = undefined;
    render(s);
    fitAll();
  } catch {
    el("info").textContent =
      "Не вдалося прочитати Git. Перевірте папку та доступність Git.";
  } finally {
    button("open").disabled = false;
    actions();
  }
}
el("open").onclick = el("start").onclick = () => loadProject(true);
el("refresh").onclick = () => loadProject(false);
el("help").onclick = () => (el("guide") as HTMLDialogElement).showModal();
el("center").onclick = () => {
  if (!data) return;
  select(activeTree(data));
  const node = map.querySelector<HTMLElement>(".tree[aria-current=true]")!;
  z = Math.max(z, 1);
  x = view.clientWidth / 2 - (node.offsetLeft + node.offsetWidth / 2) * z;
  y = view.clientHeight / 2 - node.offsetTop * z;
  paint();
};
el("go").onclick = async () => {
  if (!data || !selected) return;
  const s = data,
    path = selected.path;
  try {
    await window.atlas.activate(path);
    if (data !== s) return;
    s.active = path;
    render(s);
  } catch {
    el("info").textContent = "Не вдалося перейти в папку";
  }
};
el("reveal").onclick = async () => {
  if (selected)
    await window.atlas
      .reveal(selected.path)
      .catch(() => (el("info").textContent = "Не вдалося відкрити папку"));
};
el("files").onclick = async () => {
  if (!selected) return;
  const t = selected;
  el("caption").textContent = nameOf(t.path);
  el("content").textContent = "Читаю файли…";
  (el("list") as HTMLDialogElement).showModal();
  const names = await window.atlas
    .files(t.path)
    .catch(() => ["Не вдалося прочитати файли"]);
  if (t === selected)
    el("content").textContent =
      "Зміни (M змінено, A додано, D видалено, ?? новий)\n" +
      (t.changes.join("\n") || "Без змін") +
      "\n\nФайли Git та нові файли\n" +
      (names.join("\n") || "Порожньо");
};
actions();
void loadProject(false);
