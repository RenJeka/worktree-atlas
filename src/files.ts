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
  const modes = document.querySelectorAll<HTMLButtonElement>("#modes button");
  const lifetime = new AbortController();
  dialog.onclose = () => {
    lifetime.abort();
    search.oninput = changed.onchange = null;
    modes.forEach((b) => (b.onclick = null));
    dialog.onclose = null;
    panel.replaceChildren();
    content.replaceChildren();
  };
  search.value = "";
  changed.checked = false;
  changed.disabled = search.disabled = true;
  modes.forEach((b) => (b.disabled = true));
  el("caption").textContent = nameOf(tree.path);
  el("caption").title = tree.path;
  el("file-count").textContent = "";
  title.textContent = "Перегляд";
  title.title = "";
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
  let mode = localStorage.getItem("atlas.fileMode") || "tree";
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
    title.title = current;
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
    node.append(
      fileGlyph(theme, type),
      part("span", mode === "list" ? file.name : name, "basename"),
    );
    if (mode === "tiles")
      node.append(part("small", file.name.slice(0, -name.length) || "./"));
    node.title = file.name;
    if (file.status) {
      const style = state(file);
      const label = style?.label ?? "Зміни";
      const badge = part("b", file.status.trim(), "badge");
      badge.style.color = style?.color ?? "white";
      badge.setAttribute("aria-label", label);
      node.title += " · " + label + (file.from ? " ← " + file.from : "");
      badge.title = node.title;
      node.append(badge);
    }
    if (current === file.name) node.setAttribute("aria-current", "true");
    node.onclick = () => show(file);
    fileButtons.set(file.name, node);
    return node;
  }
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
    content.dataset.mode = mode;
    modes.forEach((b) =>
      b.setAttribute("aria-pressed", String(b.dataset.mode === mode)),
    );
    fileButtons.clear();
    const fragment = document.createDocumentFragment();
    function directory(items: FileEntry[], level: number, prefix: string) {
      const folders = new Map<string, FileEntry[]>(),
        files: FileEntry[] = [];
      for (const item of items) {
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
        const button = document.createElement("button");
        const open =
          query || changed.checked ? !collapsed.has(path) : expanded.has(path);
        button.className = "entry dir";
        button.style.setProperty("--level", String(level));
        button.setAttribute("aria-expanded", String(open));
        button.append(
          part("span", open ? "⌄" : "›", "arrow"),
          fileGlyph(theme, theme.folder),
          part("span", path.slice(prefix.length, -1), "basename"),
          part("small", String(children.length)),
        );
        button.title = path;
        button.onclick = () => {
          if (query || changed.checked) {
            if (open) collapsed.add(path);
            else collapsed.delete(path);
          } else if (open) expanded.delete(path);
          else expanded.add(path);
          const offset = content.scrollTop;
          draw();
          content.scrollTop = offset;
          Array.from(content.querySelectorAll<HTMLButtonElement>(".dir"))
            .find((b) => b.title === path)
            ?.focus({ preventScroll: true });
        };
        fragment.append(button);
        if (open) directory(children, level + 1, path);
      }
      for (const file of files) fragment.append(row(file, level));
    }
    if (!filtered.length)
      fragment.append(
        part(
          "p",
          entries.length
            ? "За цим запитом файлів немає"
            : "У папці немає файлів Git",
        ),
      );
    else if (mode === "tree") directory(filtered, 0, "");
    else for (const file of filtered) fragment.append(row(file));
    content.replaceChildren(fragment);
  }
  search.oninput = changed.onchange = () => {
    collapsed.clear();
    content.scrollTop = 0;
    draw();
  };
  modes.forEach((b) => {
    b.disabled = false;
    b.onclick = () => {
      mode = b.dataset.mode!;
      localStorage.setItem("atlas.fileMode", mode);
      draw();
      fileButtons.get(current)?.scrollIntoView({ block: "nearest" });
    };
  });
  draw();
  const first = entries.find(
    (f) => /^readme\.md$/i.test(f.name) && !f.status.includes("D"),
  );
  if (first) void show(first);
}
