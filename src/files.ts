function fileGlyph(theme: FileTheme, style: FileIcon) {
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("aria-hidden", "true");
  svg.style.color = style.color;
  const path = document.createElementNS(svg.namespaceURI, "path");
  path.setAttribute("d", theme.icons[style.icon] ?? theme.icons.file);
  svg.append(path);
  return svg;
}
function part(tag: string, text: string, cls = "") {
  const element = document.createElement(tag);
  element.textContent = text;
  element.className = cls;
  return element;
}
async function openFiles(tree: TreeInfo) {
  const dialog = el("list") as HTMLDialogElement;
  const search = el("search") as HTMLInputElement,
    changed = el("changed") as HTMLInputElement;
  const content = el("content"),
    panel = el("preview"),
    title = el("filename"),
    size = el("size");
  const lifetime = new AbortController();
  dialog.onclose = () => {
    lifetime.abort();
    content.onscroll = content.onkeydown = null;
    search.oninput = changed.onchange = null;
    dialog.onclose = null;
    panel.replaceChildren();
    content.replaceChildren();
  };
  search.value = "";
  changed.checked = false;
  changed.disabled = search.disabled = true;
  el("caption").textContent = nameOf(tree.path);
  el("caption").dataset.hint = tree.path;
  el("file-count").textContent = "";
  title.textContent = "Перегляд";
  title.dataset.hint = "";
  size.textContent = "";
  panel.textContent = "Виберіть файл ліворуч";
  content.textContent = "Читаю файли…";
  dialog.showModal();
  const result = await window.atlas.files(tree.path).catch(() => null);
  if (lifetime.signal.aborted || !dialog.open) return;
  if (!result) {
    content.textContent =
      "Не вдалося відкрити список файлів. Перевірте папку та config/files.json.";
    return;
  }
  const { entries, theme } = result;
  const ordering = new Intl.Collator("uk", {
    numeric: true,
    sensitivity: "base",
  });
  entries.sort((a, b) => ordering.compare(a.name, b.name));
  const count = entries.filter((f) => f.status).length;
  changed.disabled = !count;
  search.disabled = false;
  search.focus();
  let current = "",
    request = 0;
  const expanded = new Set<string>();
  const collapsed = new Set<string>();
  const fileButtons = new Map<string, HTMLButtonElement>();
  const matches = new Map(
    theme.types.flatMap((type) =>
      type.matches.map((key) => [key, type] as const),
    ),
  );
  function state(file: FileEntry) {
    const code = file.status.trim();
    return theme.states[
      /U|AA|DD/.test(code) ? "U" : code === "??" ? code : code[0]
    ];
  }
  async function show(file: FileEntry) {
    const id = ++request;
    fileButtons.get(current)?.removeAttribute("aria-current");
    current = file.name;
    for (
      let i = current.indexOf("/");
      i >= 0;
      i = current.indexOf("/", i + 1)
    ) {
      expanded.add(current.slice(0, i + 1));
    }
    fileButtons.get(current)?.setAttribute("aria-current", "true");
    title.textContent = current;
    title.dataset.hint = current;
    size.textContent = state(file)?.label ?? "";
    panel.textContent = "Завантаження…";
    panel.scrollTop = panel.scrollLeft = 0;
    const result = await window.atlas
      .preview(tree.path, file.name)
      .catch(() => null);
    if (lifetime.signal.aborted || id !== request) return;
    if (!result) {
      panel.textContent = "Файл недоступний";
      return;
    }
    if (result.size !== undefined)
      size.textContent += [
        size.textContent ? " · " : "",
        result.size.toLocaleString("uk-UA"),
        " Б",
      ].join("");
    if (result.kind === "image") {
      const img = new Image();
      img.alt = file.name;
      img.onerror = () => {
        if (img.parentNode === panel)
          panel.textContent = "Не вдалося показати зображення";
      };
      img.src = result.value;
      panel.replaceChildren(img);
    } else if (result.kind === "text" && result.value) {
      panel.replaceChildren(part("pre", result.value));
    } else panel.textContent = result.value || "Порожній файл";
  }
  function row(file: FileEntry, level = 0) {
    const node = document.createElement("button");
    node.className = "entry";
    node.style.setProperty("--level", String(level));
    const name = file.name.split("/").pop()!;
    const key = name.toLowerCase();
    const type =
      matches.get(key) ?? matches.get(key.split(".").pop()!) ?? theme.fallback;
    node.append(fileGlyph(theme, type), part("span", name, "basename"));
    node.dataset.hint = file.name;
    if (file.status) {
      const style = state(file);
      const label = style?.label ?? "Зміни";
      const badge = part("b", file.status.trim(), "badge");
      badge.style.color = style?.color ?? "white";
      badge.setAttribute("aria-label", label);
      node.dataset.hint += " · " + label + (file.from ? " ← " + file.from : "");

      node.append(badge);
    }
    if (current === file.name) node.setAttribute("aria-current", "true");
    node.onclick = () => show(file);
    fileButtons.set(file.name, node);
    return node;
  }
  type Item =
    | { level: number; file: FileEntry }
    | {
        level: number;
        path: string;
        label: string;
        open: boolean;
        count: number;
      };
  const items: Item[] = [];
  const windowEl = part("div", "", "file-window");
  const mounted = new Map<number, HTMLButtonElement>();
  const step = 36;
  function makeFolder(item: Extract<Item, { path: string }>, index: number) {
    const { level, path, label, open, count } = item;
    const button = document.createElement("button");
    button.className = "entry dir";
    button.style.setProperty("--level", String(level));
    button.setAttribute("aria-expanded", String(open));
    button.append(
      part("span", open ? "⌄" : "›", "arrow"),
      fileGlyph(theme, theme.folder),
      part("span", label, "basename"),
      part("small", String(count)),
    );
    button.dataset.hint = path;
    button.onclick = () => {
      if (search.value.trim() || changed.checked) {
        if (open) collapsed.add(path);
        else collapsed.delete(path);
      } else if (open) expanded.delete(path);
      else expanded.add(path);
      draw();
      mounted.get(index)?.focus({ preventScroll: true });
    };
    return button;
  }
  // Keep only the viewport and a small buffer mounted, even for broad searches.
  function paintRows() {
    const start = Math.max(0, Math.floor(content.scrollTop / step) - 6);
    const end = Math.min(
      items.length,
      Math.ceil((content.scrollTop + content.clientHeight) / step) + 6,
    );
    for (const [i, node] of mounted) {
      if (i >= start && i < end) continue;
      const item = items[i];
      if ("file" in item) fileButtons.delete(item.file.name);
      node.remove();
      mounted.delete(i);
    }
    let next: HTMLButtonElement | null = null;
    for (let i = end - 1; i >= start; i--) {
      let node = mounted.get(i);
      if (!node) {
        const item = items[i];
        node =
          "file" in item ? row(item.file, item.level) : makeFolder(item, i);
        node.dataset.index = String(i);
        node.style.top = i * step + "px";
        windowEl.insertBefore(node, next);
        mounted.set(i, node);
      }
      next = node;
    }
  }
  content.onscroll = paintRows;
  const observer = new ResizeObserver(paintRows);
  observer.observe(content);
  lifetime.signal.addEventListener("abort", () => observer.disconnect());
  content.onkeydown = (e) => {
    if (!(e.target instanceof HTMLButtonElement)) return;
    const i = Number(e.target.dataset.index);
    const index = (
      {
        ArrowDown: i + 1,
        ArrowUp: i - 1,
        Home: 0,
        End: items.length - 1,
      } as Record<string, number>
    )[e.key];
    if (!items[index]) return;
    e.preventDefault();
    if (index * step < content.scrollTop) content.scrollTop = index * step;
    if ((index + 1) * step + 16 > content.scrollTop + content.clientHeight)
      content.scrollTop = (index + 1) * step + 16 - content.clientHeight;
    paintRows();
    mounted.get(index)?.focus({ preventScroll: true });
  };
  function draw() {
    const query = search.value.trim().toLowerCase();
    const filtered = entries.filter(
      (f) =>
        (!changed.checked || f.status) && f.name.toLowerCase().includes(query),
    );
    el("file-count").textContent =
      "Файлів: " +
      filtered.length +
      (filtered.length === entries.length ? "" : " з " + entries.length) +
      " · Змін: " +
      count;
    fileButtons.clear();
    mounted.clear();
    items.length = 0;
    windowEl.replaceChildren();
    function directory(
      childrenHere: FileEntry[],
      level: number,
      prefix: string,
    ) {
      const folders = new Map<string, FileEntry[]>(),
        files: FileEntry[] = [];
      for (const item of childrenHere) {
        const index = item.name.indexOf("/", prefix.length);
        if (index < 0) {
          files.push(item);
          continue;
        }
        const path = item.name.slice(0, index + 1);
        if (!folders.has(path)) folders.set(path, []);
        folders.get(path)!.push(item);
      }
      for (const [path, children] of folders) {
        const open =
          query || changed.checked ? !collapsed.has(path) : expanded.has(path);
        items.push({
          path,
          label: path.slice(prefix.length, -1),
          level,
          open,
          count: children.length,
        });
        if (open) directory(children, level + 1, path);
      }
      for (const file of files) items.push({ level, file });
    }
    if (!filtered.length) {
      content.textContent = entries.length
        ? "За цим запитом файлів немає"
        : "У папці немає файлів Git";
      return;
    }
    directory(filtered, 0, "");
    windowEl.style.height = items.length * step + "px";
    if (!windowEl.isConnected) content.replaceChildren(windowEl);
    paintRows();
  }
  search.oninput = changed.onchange = () => {
    collapsed.clear();
    content.scrollTop = 0;
    draw();
  };
  draw();
  const first = entries.find(
    (f) => /^readme\.md$/i.test(f.name) && !f.status.includes("D"),
  );
  if (first) void show(first);
}
