const el = (id: string) => document.getElementById(id)!;
const button = (id: string) => el(id) as HTMLButtonElement;
const glyphs = {
  open: "M3 18V5h7l3 3h7v3M3 19l3-8h16l-3 8Z",
  refresh: "M20 10A8 8 0 1 0 19 16 M20 4v6h-6",
  overview: "M2 12h20M6 12c5 0 4 7 9 7h7M11 12c5 0 4-7 9-7h2",
  compare: "M7 4h12l-4-4M17 20H5l4 4M5 4v10M19 10v10",
  fit: "M3 9V3h6M15 3h6v6M21 15v6h-6M9 21H3v-6",
  files: "M4 3v15h5M4 7h5M12 4h9v6h-9zM12 15h9v6h-9z",
  go: "M3 12h13m-5-5 5 5-5 5M15 3h6v18h-6",
  reset: "M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0M15 15l6 6",
  symbols: "M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z",
  keys: "M2 5h20v14H2zM6 9h1m4 0h1m4 0h1M7 14h10",
  more: "M6 9l6 6 6-6",
  commit: "M8 12a4 4 0 1 1 8 0 4 4 0 1 1-8 0M2 12h6m8 0h6",
  file: "M6 2h8l5 5v15H6zM14 2v6h5M9 12h7M9 16h6",
};
function addGlyph(target: HTMLElement, key: keyof typeof glyphs) {
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("aria-hidden", "true");
  svg.classList.add("action-icon");
  const path = document.createElementNS(svg.namespaceURI, "path");
  path.setAttribute("d", glyphs[key]);
  svg.append(path);
  target.prepend(svg);
}
for (const id of [
  "open",
  "refresh",
  "overview",
  "compare",
  "fit",
  "files",
  "go",
  "reset",
] as const)
  addGlyph(el(id), id);
addGlyph(el("start"), "open");
addGlyph(el("reveal"), "open");
for (const [id, key] of Object.entries({
  "guide-map": "overview",
  "guide-symbols": "symbols",
  "guide-actions": "keys",
  "guide-files": "file",
} as const))
  addGlyph(
    document.querySelector<HTMLElement>('[aria-controls="' + id + '"]')!,
    key,
  );
for (const btn of document.querySelectorAll<HTMLButtonElement>(
  "button[aria-label]",
))
  btn.dataset.hint = btn.getAttribute("aria-label")!;
el("reset").dataset.hint = "Вмістити весь граф · Home";
const view = document.querySelector("main")!,
  map = el("map"),
  card = el("card");
const colors = ["#5ce6bc", "#bb9aff", "#95b9ef", "#ffab91", "#f29bcf"];
let data: Snapshot | undefined, selected: TreeInfo | undefined;
let anchor: HTMLElement | null = null,
  pinned = false,
  timer = 0,
  requestId = 0;
const edgeAnchor = part("span", "");
edgeAnchor.id = "edge-anchor";
document.body.append(edgeAnchor);
function detailRow(label: string, value: string) {
  const row = part("div", "", "detail-row");
  row.append(part("small", label), part("div", value));
  return row;
}
function showEdge(
  e: MouseEvent,
  lock: boolean,
  key: string,
  color: string,
  title: string,
  last: CommitInfo,
  details: () => HTMLElement,
  compare?: () => Promise<string>,
) {
  if (pinned && !lock) return;
  clearTimeout(timer);
  if (anchor === edgeAnchor && edgeAnchor.dataset.key === key) {
    pinned ||= lock;
    return;
  }
  closeCard();
  anchor = edgeAnchor;
  pinned = lock;
  edgeAnchor.dataset.key = key;
  edgeAnchor.style.left = e.clientX + "px";
  edgeAnchor.style.top = e.clientY + "px";
  card.classList.add("line-card");
  card.style.setProperty("--line", color);
  card.setAttribute("aria-label", "Деталі доріжки");
  el("author").textContent = title;
  el("date").textContent =
    "Останній коміт · " +
    last.author +
    " · " +
    new Date(last.date).toLocaleString("uk-UA");
  el("hash").textContent = last.hash;
  el("commit-refs").textContent = last.subject;
  el("message").replaceChildren(details());
  if (compare) {
    const id = requestId;
    window.setTimeout(async () => {
      if (id !== requestId) return;
      const result = await compare().catch(() => "Порівняння недоступне");
      if (id !== requestId) return;
      el("message").append(part("p", result, "line-comparison"));
      placeCard();
    }, 300);
  }
  card.hidden = false;
  card.scrollTop = 0;
  placeCard();
}
function closeCard() {
  clearTimeout(timer);
  anchor?.classList.remove("pinned");
  anchor = null;
  pinned = false;
  card.hidden = true;
  card.classList.remove("line-card");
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
  const gap =
    pinned && anchor === edgeAnchor && r.right + w + 145 < innerWidth
      ? 135
      : 12;
  const left =
    r.right + w + gap + 8 < innerWidth ? r.right + gap : r.left - w - 12;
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
  card.classList.remove("line-card");
  card.style.setProperty(
    "--line",
    node.style.getPropertyValue("--c") || colors[0],
  );
  card.setAttribute("aria-label", "Деталі коміту");
  anchor = node;
  const id = ++requestId;
  el("author").textContent = c.author;
  el("date").textContent = new Date(c.date).toLocaleString("uk-UA");
  el("hash").textContent = c.hash;
  const refs = el("commit-refs");
  refs.replaceChildren();
  if (c.parents.length > 1)
    refs.append(
      part("span", "◎ Злиття · " + c.parents.length + " батьків", "merge-tag"),
    );
  for (const t of [...(data?.trees ?? []), ...(data?.free ?? [])]) {
    if (t.hash !== c.hash) continue;
    refs.append(
      graphKey(
        "path" in t,
        "path" in t
          ? targetName(t) + " · " + (t.branch || "detached HEAD")
          : t.branch,
      ),
    );
  }
  if (fullGraph && node.querySelector(".history-mark"))
    refs.append(fullGraph.describe(c.hash));
  el("message").textContent = c.subject;
  el("commit-changes").textContent = "Читаю зміни…";
  card.hidden = false;
  card.scrollTop = 0;
  placeCard();
  const result = await window.atlas.details(c.hash).catch(() => null);
  if (id !== requestId) return;
  const list = el("commit-changes");
  if (!result) {
    list.textContent = "Не вдалося прочитати зміни";
    return;
  }
  const { message, changes, theme } = result;
  const [subject, ...body] = message.split("\n");
  el("message").replaceChildren(part("b", subject || "Без назви"));
  if (body.join("").trim())
    el("message").append(part("p", body.join("\n").trim()));
  const heading = part(
    "div",
    "Змінені файли · " + changes.length,
    "changes-title",
  );
  list.replaceChildren(heading);
  const more = part("button", "Показати ще", "more-changes");
  addGlyph(more, "more");
  let index = 0;
  function batch() {
    more.remove();
    const end = Math.min(index + 80, changes.length);
    for (; index < end; index++) {
      const file = changes[index],
        split = file.name.lastIndexOf("/") + 1;
      const folder = file.name.slice(0, Math.max(0, split - 1)),
        name = file.name.slice(split);
      const key = name.toLowerCase();
      const style =
        theme.types.find((t) => t.matches.includes(key)) ??
        theme.types.find((t) => t.matches.includes(key.split(".").pop()!)) ??
        theme.fallback;
      const state = theme.states[file.status];
      const row = part("div", "", "commit-file");
      row.dataset.hint =
        (state?.label ?? file.status) +
        " · " +
        file.name +
        (file.from ? " ← " + file.from : "");
      const badge = part("span", file.status, "badge");
      badge.style.color = state?.color ?? "white";
      badge.setAttribute("aria-label", state?.label ?? file.status);
      const filename = part("span", "", "commit-name");
      const ext = name.lastIndexOf(".");
      const stem = ext > 0 && name.length - ext < 12 ? ext : name.length;
      filename.append(part("span", name.slice(0, stem)), name.slice(stem));
      row.append(
        badge,
        fileGlyph(theme, style),
        filename,
        part("span", folder, "commit-path"),
      );
      list.append(row);
    }
    if (index < changes.length) list.append(more);
  }
  more.onclick = batch;
  batch();
  placeCard();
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
  el("reset").lastChild!.textContent =
    (z < 0.005 ? "<1" : Math.round(z * 100)) + "%";
  fullGraph?.draw();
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
  if (e.ctrlKey || e.metaKey) return;
  if (e.shiftKey) {
    e.preventDefault();
    x -=
      (e.deltaX || e.deltaY) *
      (e.deltaMode === 1 ? 32 : e.deltaMode === 2 ? view.clientWidth : 1);
    paint();
    return;
  }
  if (!e.deltaY) return;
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
let pressedAt: number[] | undefined;
view.addEventListener("click", (e) => {
  if (
    !pressedAt ||
    Math.hypot(e.clientX - pressedAt[0], e.clientY - pressedAt[1]) < 5
  )
    fullGraph?.inspect(e, true);
  pressedAt = undefined;
});
view.onpointerleave = () => {
  if (anchor === edgeAnchor) deferClose();
};
view.onpointerdown = (e) => {
  if (!e.isPrimary || e.button !== 0 || (e.target as Element).closest("button"))
    return;
  pressedAt = [e.clientX, e.clientY];
  view.focus({ preventScroll: true });
  if (comparing && e.target instanceof SVGPathElement) return;
  view.setPointerCapture(e.pointerId);
  drag = [e.clientX - x, e.clientY - y, e.pointerId];
  view.classList.add("drag");
};
view.onpointermove = (e) => {
  if (!drag && !pinned) fullGraph?.inspect(e);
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
new ResizeObserver(() => (fullGraph ? fullGraph.reset() : fitAll())).observe(
  view,
);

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
  button("go").lastChild!.textContent =
    selected && selected.path === data?.active
      ? "Ви тут"
      : "Перейти в цю папку";
  button("center").disabled = button("refresh").disabled = !data;
}
type Target = TreeInfo | Snapshot["free"][number];
let generation = 0;
let fullGraph: ReturnType<typeof buildOverview> | undefined;
let comparing = false;
function targetName(t: Target) {
  return "path" in t ? nameOf(t.path) : t.branch;
}
function branchName(t: Target) {
  return t.branch || "Окремий коміт · detached HEAD";
}
function tab(folders: boolean) {
  for (const key of ["folders", "branches"]) {
    const open = folders === (key === "folders");
    el(key).setAttribute("aria-pressed", String(open));
    el(key + "List").hidden = !open;
  }
}
for (const [id, label] of [
  ["folders", "Worktree"],
  ["branches", "Вільні гілки"],
]) {
  el(id).replaceChildren(graphKey(id === "folders", label), part("b", ""));
}
const hint = part("div", "", "path-hint");
hint.hidden = true;
hint.setAttribute("role", "tooltip");
document.body.append(hint);
function folderHint(button: HTMLElement, text: string) {
  button.dataset.hint = text;
}
function showHint(e: Event) {
  if (!(e.target instanceof Element)) return;
  const button = e.target.closest<HTMLElement>("[data-hint]");
  const text = button?.dataset.hint;
  if (!button || !text) return;
  const host = button.closest("dialog") ?? document.body;
  if (hint.parentElement !== host) host.append(hint);
  const r = button.getBoundingClientRect();
  const lines = text.split("\n");
  hint.replaceChildren(
    ...lines.map((line, i) =>
      part("div", line, i ? "hint-detail" : "hint-heading"),
    ),
  );
  hint.style.setProperty(
    "--hint",
    button.style.getPropertyValue("--c") ||
      button.querySelector<HTMLElement>(".badge")?.style.color ||
      (button.closest("#branchesList") ? "#ffcc75" : colors[0]),
  );
  hint.hidden = false;
  const right = r.right + 10;
  const left =
    right + hint.offsetWidth < innerWidth
      ? right
      : r.left - hint.offsetWidth - 10;
  hint.style.left =
    Math.max(
      6,
      Math.min(left > 0 ? left : r.left, innerWidth - hint.offsetWidth - 8),
    ) + "px";
  hint.style.top =
    Math.max(
      6,
      Math.min(
        left > 0 ? r.top : r.bottom + 6,
        innerHeight - hint.offsetHeight - 8,
      ),
    ) + "px";
}
for (const event of ["pointerenter", "focusin"])
  document.addEventListener(event, showHint, true);
for (const event of ["pointerleave", "focusout", "close"])
  document.addEventListener(event, () => (hint.hidden = true), true);
document.addEventListener("scroll", () => (hint.hidden = true), true);
document.addEventListener("pointerdown", () => (hint.hidden = true), true);
document.addEventListener("keydown", () => (hint.hidden = true), true);
el("folders").onclick = () => tab(true);
el("branches").onclick = () => tab(false);

function render(s: Snapshot) {
  hint.hidden = true;
  const active = activeTree(s);
  for (const id of ["overview", "compare", "toggleCatalog"])
    button(id).disabled = false;
  const catalog = el("catalog");
  const toggle = el("toggleCatalog");
  catalog.hidden = toggle.getAttribute("aria-expanded") === "false";
  toggle.onclick = () => {
    catalog.hidden = !catalog.hidden;
    toggle.setAttribute("aria-expanded", String(!catalog.hidden));
  };
  el("empty").hidden = true;
  el("summary").hidden = false;
  document.body.style.setProperty("--lit", colors[0]);
  el("active").hidden = false;
  el("active").textContent =
    "● ВИ ТУТ　" + branchName(active) + " / " + targetName(active);
  el("active").dataset.hint = active.path;
  el("project").textContent = nameOf(s.trees[0].path);
  const initial = s.trees.find((t) => t.path === selected?.path) ?? active;
  const choices = new Map<Target, HTMLButtonElement>();
  const filter = el("findTree") as HTMLInputElement;
  function applyFilter() {
    const query = filter.value.trim().toLocaleLowerCase("uk");
    for (const choice of choices.values())
      choice.hidden = choice.parentElement!.hidden = !choice
        .getAttribute("aria-label")!
        .toLocaleLowerCase("uk")
        .includes(query);
  }
  filter.oninput = applyFilter;
  filter.value = "";
  let target = initial as Target;
  function choose(t: Target, center = true) {
    target = t;
    selected = "path" in t ? t : undefined;
    for (const [item, b] of choices) {
      b.setAttribute("aria-pressed", String(item === t));
      b.querySelector("strong")!.textContent =
        item === active ? "● ВИ ТУТ" : item === t ? "ОГЛЯД" : "";
    }
    el("info").textContent =
      "path" in t ? t.error || t.path : "Вільна гілка · " + t.branch;
    el("info").dataset.hint = el("info").textContent;
    for (const id of ["go", "files", "reveal"]) el(id).hidden = !selected;
    actions();
    if (comparing) void focusHistory(s, active, t);
    else fullGraph?.select(t, center);
  }
  for (const key of ["folders", "branches"]) {
    const list = el(key + "List"),
      items: Target[] = key === "folders" ? s.trees : s.free;
    el(key).querySelector("b")!.textContent = String(items.length);
    list.replaceChildren();
    list.append(
      part(
        "p",
        key === "folders"
          ? "Папки на диску"
          : "Не відкриті в жодній робочій папці",
      ),
    );
    for (const t of items) {
      const b = document.createElement("button");
      choices.set(t, b);
      b.className = "choice";
      b.setAttribute("aria-current", String(t === active));
      const wrap = part("div", "", "catalog-item");
      wrap.append(b);
      const folder = "path" in t;
      const detail = folder
        ? "Папка · " +
          t.path +
          "\n" +
          (t.branch ? "Гілка · " + t.branch : "Окремий коміт · detached HEAD") +
          (t.error ? "\n" + t.error : "")
        : "Вільна гілка · " + t.branch;
      b.setAttribute("aria-label", detail);
      folderHint(b, detail);
      const row = part("div", "", "choice-title");
      row.append(
        graphKey(folder, ""),
        part("b", targetName(t)),
        part("strong", ""),
      );
      b.append(row);
      if ("path" in t) {
        const sub = part("div", "", "choice-ref");
        const status = t.error
          ? "Помилка"
          : t.changes.length
            ? "Змін: " + t.changes.length
            : "✓ Без змін";
        sub.append(
          t.branch ? graphKey(false, "") : part("span", "◎"),
          part("code", branchName(t)),
          part(
            "small",
            (t.locked ? "🔒 " : "") + status,
            t.changes.length ? "dirty" : "",
          ),
        );
        b.append(sub);
        const path = document.createElement("button");
        path.className = "path-link";
        path.textContent = "↗  " + t.path;
        path.setAttribute("aria-label", "Відкрити у Провіднику " + t.path);
        folderHint(path, "Відкрити у Провіднику\n" + t.path);
        path.disabled = !!t.error;
        path.onclick = () => revealFolder(t.path);
        wrap.append(path);
      }
      b.onclick = () => choose(t);
      list.append(wrap);
    }
  }
  tab(true);
  function mode(compare: boolean) {
    comparing = compare;
    el("differences").hidden = true;
    el("differences").replaceChildren();
    button("overview").setAttribute("aria-pressed", String(!compare));
    button("compare").setAttribute("aria-pressed", String(compare));
    closeCard();
    generation++;
    view.style.cursor = "";
    fullGraph = undefined;
    el("summary").classList.remove("timeline");
    el("edges").hidden = compare;
    el("rail-bar").hidden = true;
    map.classList.toggle("overview", !compare);
    if (!compare) {
      fullGraph = buildOverview(s, active, (item) => {
        filter.value = "";
        applyFilter();
        tab("path" in item);
        choose(item, false);
        if (!catalog.hidden)
          choices.get(item)?.scrollIntoView({ block: "nearest" });
      });
      fullGraph.reset();
    }
    choose(target, false);
  }
  el("overview").onclick = () => mode(false);
  el("compare").onclick = () => mode(true);
  mode(comparing);
  el("center").onclick = () => {
    filter.value = "";
    applyFilter();
    tab(true);
    choose(active);
    choices.get(active)!.scrollIntoView({ block: "nearest" });
  };
}

function showDifferences(
  s: Snapshot,
  active: TreeInfo,
  other: Target,
  counts: number[],
  accent: string,
) {
  const panel = el("differences");
  const sides = uniqueCommits(s.commits, active.hash, other.hash);
  [active, other].forEach((target, i) => {
    const col = part("section", "", "diff-side");
    const color = i ? accent : colors[0];
    col.style.setProperty("--tone", color);
    const head = part("div", "", "diff-heading");
    const name = part(
      "strong",
      (i ? "Вибрана" : "Активна") + " · " + targetName(target),
    );
    name.dataset.hint = branchName(target);
    head.append(name, part("span", "Лише тут · " + counts[i]));
    const list = part("div", "", "diff-commits");
    let index = 0;
    const more = document.createElement("button");
    more.textContent = "Показати ще";
    addGlyph(more, "more");
    more.onclick = () => {
      more.remove();
      const end = Math.min(index + 40, sides[i].length);
      for (; index < end; index++) {
        const c = sides[i][index];
        const row = document.createElement("button");
        row.className = "diff-commit";
        row.style.setProperty("--c", color);
        row.append(
          part("code", c.hash.slice(0, 7)),
          part("span", c.subject),
          part("small", new Date(c.date).toLocaleDateString("uk-UA")),
        );
        row.onclick = () => {
          closeCard();
          void showCard(row, c, true);
        };
        addGlyph(row, "commit");
        list.append(row);
      }
      if (index < sides[i].length) list.append(more);
    };
    if (sides[i].length !== counts[i])
      list.append(part("p", "Історія змінилася. Натисніть «Оновити»."));
    else if (!counts[i])
      list.append(part("p", "Усі коміти вже є з іншого боку."));
    else more.click();
    col.append(head, list);
    panel.append(col);
  });
  panel.hidden = false;
}
async function focusHistory(s: Snapshot, active: TreeInfo, t: Target) {
  el("differences").hidden = true;
  el("differences").replaceChildren();
  const id = ++generation;
  closeCard();
  map.replaceChildren();
  const single = active === t;
  const summary = el("summary");
  summary.textContent = "Шукаю спільну історію…";
  width = height = 0;
  if (!active.hash || !t.hash) {
    summary.textContent = "У папці ще немає комітів для показу.";
    return;
  }
  const lookup = new Map(s.commits.map((c) => [c.hash, c]));
  const tips = [lookup.get(active.hash)!, lookup.get(t.hash)!];
  let comparison: Comparison | undefined;
  if (!single) {
    try {
      comparison = await window.atlas.compare(active.hash, t.hash);
    } catch {
      if (id === generation)
        summary.textContent = "Не вдалося порівняти історії. Оновіть проєкт.";
      return;
    }
    if (id !== generation) return;
  }
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.classList.add("graph");
  map.append(svg);
  function link(
    x1: number,
    y1: number,
    x2: number,
    y2: number,
    color: string,
    dash = false,
  ) {
    const path = document.createElementNS("http://www.w3.org/2000/svg", "path"),
      mid = (x1 + x2) / 2;
    path.setAttribute(
      "d",
      `M${x1} ${y1} C${mid} ${y1} ${mid} ${y2} ${x2} ${y2}`,
    );
    path.setAttribute("stroke", color);
    if (dash) path.setAttribute("stroke-dasharray", "5 7");
    if (!dash) {
      const item = color === colors[0] ? active : t;
      const tip = lookup.get(item.hash)!;
      path.style.pointerEvents = "stroke";
      path.style.cursor = "pointer";
      const inspect = (e: MouseEvent, lock = false) =>
        showEdge(
          e,
          lock,
          item.hash + color,
          color,
          branchName(item),
          tip,
          () => {
            const panel = part("div", "", "edge-details");
            panel.append(
              detailRow(
                "Стан",
                summary.querySelector("strong")?.textContent ||
                  summary.textContent ||
                  "",
              ),
            );
            if ("path" in item)
              panel.append(
                detailRow("Папка", item.path),
                detailRow("Зміни", String(item.changes.length)),
              );
            else panel.append(graphKey(false, "Вільна гілка"));
            if (comparison)
              panel.append(
                detailRow(
                  "Лише тут",
                  String(comparison.counts[item === active ? 0 : 1]),
                ),
              );
            return panel;
          },
        );
      path.addEventListener("pointerenter", (e) => inspect(e as PointerEvent));
      path.addEventListener("pointerleave", deferClose);
      path.addEventListener("click", (e) => inspect(e as MouseEvent, true));
    }
    svg.append(path);
  }
  function place(node: HTMLElement, a: number, b: number, color: string) {
    node.style.left = a + "px";
    node.style.top = b + "px";
    node.style.setProperty("--c", color);
    map.append(node);
  }
  function dot(c: CommitInfo, a: number, b: number, color: string) {
    place(commitButton(c, active), a, b, color);
  }
  function endpoint(
    item: Target,
    a: number,
    b: number,
    color: string,
    label: string,
  ) {
    const box = part("div", "", "endpoint");
    box.append(
      part(
        "strong",
        item === active
          ? "● ВИ ТУТ"
          : "path" in item
            ? "ОГЛЯД"
            : "ВІЛЬНА ГІЛКА",
      ),
      part("b", targetName(item)),
    );
    if ("path" in item) box.append(part("code", branchName(item)));
    box.append(part("small", label));
    box.dataset.hint =
      "path" in item ? item.path + "\n" + branchName(item) : item.branch;
    place(box, a, b, color);
  }
  const mint = colors[0],
    accent = "path" in t ? colors[1] : "#ffc174";
  if (!comparison) {
    const chain: CommitInfo[] = [];
    let c: CommitInfo | undefined = tips[0];
    const limit = view.clientWidth < 900 ? 3 : 6;
    while (c && chain.length < limit) {
      chain.unshift(c);
      c = lookup.get(c.parents[0]);
    }
    summary.textContent =
      (chain[0].parents.length ? "Показано останні коміти. " : "") +
      "Виберіть іншу папку чи вільну гілку зліва, щоб побачити, яких комітів бракує з кожного боку.";
    const end = 90 + 150 * (chain.length - 1);
    width = end + 420;
    height = 300;
    if (chain[0].parents.length) link(15, 150, 90, 150, mint, true);
    link(90, 150, end, 150, mint);
    chain.forEach((c, i) => {
      const a = 90 + i * 150;
      dot(c, a, 150, mint);
      place(
        part(
          "small",
          new Date(c.date).toLocaleDateString("uk-UA"),
          "graph-note",
        ),
        a,
        96,
        mint,
      );
    });
    link(end, 150, end + 95, 150, mint, true);
    endpoint(active, end + 95, 150, mint, "Активна папка");
  } else {
    const { counts, bases } = comparison;
    const same = active.hash === t.hash;
    const base = bases[0];
    function included(a: Target, b: Target, count: number) {
      const name = (item: Target) =>
        "«" + (item.branch || targetName(item)) + "»";
      return (
        name(a) +
        " містить усі коміти " +
        name(b) +
        ". Додаткових комітів у " +
        name(a) +
        " — " +
        count +
        "."
      );
    }
    const relation = same
      ? "Обидві вказують на той самий коміт."
      : !base
        ? "Спільного предка в доступній історії не знайдено."
        : !counts[0]
          ? included(t, active, counts[1])
          : !counts[1]
            ? included(active, t, counts[0])
            : "Історії розійшлися. Кожна має власні коміти.";

    const note = part(
      "small",
      "Незакомічені зміни не враховано",
      "compare-note",
    );
    const pending = [active, t].map((item) =>
      "path" in item && !item.error ? item.changes.length : null,
    );
    note.textContent +=
      " · Активна: " +
      (pending[0] ?? "—") +
      " · Вибрана: " +
      (pending[1] ?? "—");
    summary.replaceChildren(
      part(
        "strong",
        relation +
          (bases.length > 1
            ? " Показано одного з кількох спільних предків."
            : ""),
      ),
      note,
    );
    showDifferences(s, active, t, counts, accent);
    width = 790;
    height = 416;
    if (base) {
      dot(base, 108, 208, "#e4eafe");
      place(
        part("b", same ? "Спільний коміт" : "Спільний предок", "graph-note"),
        108,
        145,
        "#e4eafe",
      );
      place(
        part(
          "small",
          new Date(base.date).toLocaleDateString("uk-UA"),
          "graph-note",
        ),
        108,
        293,
        "#e4eafe",
      );
    }
    [active, t].forEach((item, i) => {
      const b = i ? 315 : 101,
        color = i ? accent : mint;
      const atBase = base?.hash === item.hash;
      if (!atBase) {
        if (base) link(108, 208, 360, b, color);
        dot(tips[i], 360, b, color);
      }
      link(atBase ? 108 : 360, atBase ? 208 : b, 465, b, color, true);
      endpoint(
        item,
        465,
        b,
        color,
        same ? "Однакова історія" : "Комітів лише тут: " + counts[i],
      );
    });
  }
  map.style.width = width + "px";
  map.style.height = height + "px";
  fitAll();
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
    if (choose) {
      selected = undefined;
      comparing = false;
    }
    render(s);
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
async function revealFolder(path: string) {
  await window.atlas
    .reveal(path)
    .catch(() => (el("info").textContent = "Не вдалося відкрити папку"));
}
el("reveal").onclick = () => {
  if (selected) void revealFolder(selected.path);
};
el("files").onclick = () => {
  if (selected) void openFiles(selected);
};
actions();
void loadProject(false);
function commitButton(c: CommitInfo, active: TreeInfo) {
  const node = document.createElement("button");
  node.className = "node" + (c.hash === active.hash ? " hot" : "");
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
  return node;
}
for (const [id, folder, label] of [
  ["guide-folder", true, "Worktree"],
  ["guide-free", false, "Вільна гілка"],
] as const) {
  el(id).append(graphKey(folder, label));
}
const guideTabs =
  el("guide").querySelectorAll<HTMLButtonElement>(".guide-tabs button");
for (const tab of guideTabs)
  tab.onclick = () => {
    for (const item of guideTabs) {
      item.setAttribute("aria-pressed", String(item === tab));
      el(item.getAttribute("aria-controls")!).hidden = item !== tab;
    }
    el("guide").scrollTop = 0;
  };
for (const [icon, label, description] of [
  [
    "open",
    "Проєкт",
    "Вибрати папку Git. Кнопка «У Провіднику» відкриває вибрану папку.",
  ],
  ["refresh", "Оновити", "Перечитати локальні зміни й історію."],
  ["overview", "Весь граф", "Повернутися до загального вигляду."],
  [
    "compare",
    "Порівняння",
    "Перевірити, які коміти є лише в одній з двох історій.",
  ],
  ["fit", "Вмістити", "Показати всю історію в межах вікна."],
  ["files", "Файли", "Відкрити дерево та перегляд файлів."],
] as const) {
  const term = part("dt", label);
  addGlyph(term, icon);
  el("guide-tools").append(term, part("dd", description));
}
