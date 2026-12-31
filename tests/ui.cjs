const { app, shell } = require("electron");
app.disableHardwareAcceleration();
const fs = require("node:fs");
const { join } = require("node:path");
const profile = process.argv[2];
app.setPath("userData", profile);
const timeout = setTimeout(() => app.exit(2), 20000);
app.once("browser-window-created", (_, win) => {
  win.webContents.setBackgroundThrottling(false);
  win.webContents.on("did-finish-load", async () => {
    try {
      const openPath = shell.openPath;
      let revealed;
      shell.openPath = async (path) => {
        revealed = path;
        return "";
      };
      const result = await win.webContents.executeJavaScript(
        "(" + check.toString() + ")()",
      );
      shell.openPath = openPath;
      if (require("node:path").basename(revealed) !== "review")
        throw Error("Wrong folder sent to Explorer");
      if (process.env.ATLAS_PREVIEW) {
        await win.webContents.executeJavaScript(`(async()=>{
          document.querySelector("#toggleCatalog").click();
          document.querySelector("#compare").click();
          document.querySelector("#foldersList .choice").click();
          for(let i=0;i<50&&!document.querySelector(".diff-commit");i++) await new Promise(r=>setTimeout(r,50));
        })()`);
        await new Promise((r) => setTimeout(r, 300));
        const comparison = await win.webContents.capturePage();
        fs.writeFileSync(
          join(__dirname, "../dist/unique.png"),
          comparison
            .crop({
              x: 0,
              y: 0,
              width: comparison.getSize().width,
              height: comparison.getSize().height - 110,
            })
            .resize({ width: 1200 })
            .toPNG(),
        );
        await win.webContents.executeJavaScript(
          'document.querySelector("#overview").click();document.querySelector("#toggleCatalog").click()',
        );
        await win.webContents.executeJavaScript(
          'document.querySelector("#fit").click(); new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))',
        );
        const { width, height } = win.getContentBounds();
        const preview = await win.webContents.capturePage({
          x: 0,
          y: 0,
          width,
          height: height - 72,
        });
        fs.writeFileSync(
          join(__dirname, "../dist/atlas-merge-git.png"),
          preview.toPNG(),
        );
      }
      // Exercise real renderer and IPC with a large synthetic file manifest.
      const git = require("../dist/git");
      const original = git.fileEntries;
      git.fileEntries = async () =>
        Array.from({ length: 16235 }, (_, i) => ({
          name: "src/file" + i + ".ts",
          status: "",
        }));
      console.log(
        await win.webContents.executeJavaScript(
          "(" + largeTree.toString() + ")()",
        ),
      );
      git.fileEntries = original;
      win.setContentSize(1800, 1050);
      await win.webContents.executeJavaScript(
        "(" + manyBranches.toString() + ")()",
      );
      if (process.env.ATLAS_PREVIEW) {
        for (const id of ["compare", "overview"]) {
          await win.webContents.executeJavaScript(
            'document.querySelector("#' + id + '").click()',
          );
          await new Promise((r) => setTimeout(r, 350));
          const preview = await win.webContents.capturePage({
            x: 0,
            y: 0,
            width: 1800,
            height: 942,
          });
          fs.writeFileSync(
            join(__dirname, "../dist/" + id + ".png"),
            preview.resize({ width: 1600 }).toPNG(),
          );
        }
      }
      await win.webContents.executeJavaScript(
        "(" + mergeExample.toString() + ")()",
      );
      if (process.env.ATLAS_PREVIEW) {
        await new Promise((r) => setTimeout(r, 250));
        const details = await win.webContents.capturePage();
        fs.writeFileSync(
          join(__dirname, "../dist/merge-details.png"),
          details.resize({ width: 1260 }).toPNG(),
        );
      }
      await win.webContents.executeJavaScript(`
        document.querySelector(".history-jumps button:last-child").click();
        if(!document.querySelector(".timeline-label").textContent.includes("010abc1"))throw Error("merge jump");
      `);
      await win.webContents.executeJavaScript(
        "(" + parallelExample.toString() + ")()",
      );
      for (const page of ["rails", "guide", "symbols"]) {
        if (page === "guide")
          await win.webContents.executeJavaScript(
            'document.querySelector("#help").click()',
          );
        if (page === "symbols")
          await win.webContents.executeJavaScript(
            'document.querySelector("[aria-controls=guide-symbols]").click();if(document.querySelector("#guide-symbols").hidden)throw Error("guide")',
          );
        if (process.env.ATLAS_PREVIEW) {
          await new Promise((r) => setTimeout(r, 300));
          const preview = await win.webContents.capturePage();
          fs.writeFileSync(
            join(__dirname, "../dist/" + page + ".png"),
            preview.resize({ width: 1320 }).toPNG(),
          );
        }
      }
      await win.webContents.executeJavaScript(
        'document.querySelector("#guide").close();document.querySelector("#refresh").click()',
      );
      await new Promise((r) => setTimeout(r, 700));
      for (const [width, height] of [
        [1366, 768],
        [1920, 1080],
        [960, 650],
      ]) {
        win.setContentSize(width, height);
        await win.webContents.executeJavaScript(
          "(" + layoutCheck.toString() + ")()",
        );
      }
      console.log(result);
      clearTimeout(timeout);
      app.exit(0);
    } catch (e) {
      console.error(e);
      app.exit(1);
    }
  });
});
require("../dist/main");
function parallelExample() {
  const trees = [
    { path: "Крамниця", branch: "feature/cart", hash: "712abe0", changes: [] },
  ];
  const free = [
    { branch: "main", hash: "cf20041" },
    { branch: "develop", hash: "aa90563" },
  ];
  const commits = [
    ["712abe0", ["cf20041"], "Новий кошик"],
    ["cf20041", ["108ea52"], "Випуск"],
    ["aa90563", ["e1a1304"], "Навігація"],
    ["e1a1304", ["b119783"], "Бічне меню"],
    [
      "25be271",
      ["aea2420", "85bd580"],
      "Merge branch 'fix/search' into 'stage'",
    ],
    ["85bd580", ["b119783"], "Збіги товарів"],
    ["aea2420", ["b119783"], "Збірка"],
    ["b119783", ["87d1908"], "Перевірки"],
    ["108ea52", ["7104ef4"], "Оплата"],
    ["7104ef4", ["87d1908"], "Каталог"],
    ["87d1908", [], "Початок"],
  ].map(([hash, parents, subject]) => ({
    hash,
    parents,
    subject,
    author: "Atlas",
    date: "2026-01-01",
  }));
  render({
    trees,
    free,
    commits,
    root: trees[0].path,
    active: trees[0].path,
    permanent: [
      free[0],
      { branch: "stage", remote: "origin/stage", hash: "25be271" },
      free[1],
    ],
    remoteTips: [{ hash: "25be271", branch: "origin/stage" }],
  });
  document.querySelector("#fit").click();
  const bars = document.querySelectorAll("#rail-bar button");
  if (
    bars.length !== 3 ||
    bars[0].textContent !== "main" ||
    !bars[1].textContent.includes("origin/stage")
  )
    throw Error("permanent branches");
  bars[1].click();
  if (
    !document
      .querySelector(".timeline-label")
      .textContent.includes("25be271") ||
    !document.querySelector("#active").textContent.includes("feature/cart")
  )
    throw Error("rail navigation");
  document.querySelector("#fit").click();
}
function mergeExample() {
  const q = (s) => document.querySelector(s);
  const trees = [
    { path: "Крамниця", branch: "main", hash: "f13c829", changes: [] },
  ];
  const commits = [
    ["f13c829", ["010abc1"], "Оновити меню"],
    ["010abc1", ["aa092c4", "fe55310"], "Merge branch 'feat/shop' into 'main'"],
    ["fe55310", ["b1231ef"], "Фільтр за ціною"],
    ["b1231ef", ["047c302"], "Пошук товарів"],
    ["aa092c4", ["047c302"], "Кошик"],
    ["047c302", [], "Початок"],
  ].map(([hash, parents, subject]) => ({
    hash,
    parents,
    subject,
    author: "Atlas",
    date: "2026-01-01",
  }));
  render({
    trees,
    free: [],
    commits,
    root: trees[0].path,
    active: trees[0].path,
  });
  q("#fit").click();
  const center = (short) => {
    const r = q('[data-short="' + short + '"]').getBoundingClientRect();
    return [r.x + r.width / 2, r.y + r.height / 2];
  };
  const [x1, y1] = center("fe55310"),
    [x2, y2] = center("010abc1");
  q("main").dispatchEvent(
    new MouseEvent("click", { clientX: (x1 + x2) / 2, clientY: (y1 + y2) / 2 }),
  );
  if (
    !q(".edge-flow")?.textContent.includes("Входить у злиття") ||
    q(".flow-row:last-child code").textContent !== "010abc1" ||
    !q("#author").textContent.includes("↳ feat/shop") ||
    !q(".history-mark .state-merged") ||
    !q(".history-flags .state-absent") ||
    !q(".history-active").textContent.includes("є в історії") ||
    !q(".detail-row").textContent.includes("feat/shop → main")
  )
    throw Error("merge direction");
}
function manyBranches() {
  const commits = [];
  const add = (hash, parents, subject) =>
    commits.push({
      hash,
      parents,
      subject,
      author: "Atlas",
      date: "2026-01-01",
    });
  const trees = [],
    free = [];
  const titles = [
    "Крамниця",
    "Каталог",
    "Контакти",
    "Оплата",
    "Доставка",
    "docs",
    "access",
    "auth",
    "settings",
    "export",
    "import",
    "styles",
    "tools",
    "tests",
    "login",
    "search",
  ];
  for (let i = 0; i < 16; i++) {
    const branch = i ? "feature/" + titles[i] : "main";
    const hash = i + "-0";
    if (i < 5) trees.push({ branch, path: titles[i], hash, changes: [] });
    else free.push({ branch, hash });
    if (i)
      for (let j = 0; j <= i % 7; j++)
        add(
          i + "-" + j,
          [j === i % 7 ? "0-" + (3 + i) : i + "-" + (j + 1)],
          "Крок " + (j + 1),
        );
  }
  for (let j = 0; j < 2000; j++)
    add("0-" + j, j === 1999 ? [] : ["0-" + (j + 1)], "Зміни " + j);
  render({ trees, free, commits, root: titles[0], active: titles[0] });
  const q = (s) => document.querySelector(s);
  const folders = [...document.querySelectorAll(".dock.worktree")];
  const primary = folders[0].getBoundingClientRect();
  if (
    !folders[0].textContent.includes("Основна папка") ||
    folders
      .slice(1)
      .some(
        (box) =>
          !box.textContent.includes("Окрема лінія") ||
          box.getBoundingClientRect().top <= primary.bottom,
      )
  )
    throw Error("worktree shelves below the main history");
  if (
    document.querySelectorAll(".endpoint").length !== 16 ||
    document.querySelectorAll(".node").length < 12
  )
    throw Error("overview");
  q("#fit").click();
  if (!q("#map.markers .worktree svg") || !q("#map.markers .branch svg"))
    throw Error("overview markers");
  const badges = [...document.querySelectorAll(".dock")].map((n) =>
    n.getBoundingClientRect(),
  );
  for (const [i, a] of badges.entries())
    for (const b of badges.slice(i + 1))
      if (
        a.left < b.right &&
        b.left < a.right &&
        a.top < b.bottom &&
        b.top < a.bottom
      )
        throw Error("overlapping markers");
  if (document.querySelectorAll(".node").length > 1000)
    throw Error("unbounded nodes");
  q("#overview").click();
  const path = q(".path-link");
  const rect = path.getBoundingClientRect();
  const row = q("#foldersList .choice");
  const beside = document.elementFromPoint(rect.right + 12, rect.top + 6);
  if (
    beside !== row ||
    document.elementFromPoint(rect.left + 5, rect.top + 6) !== path
  )
    throw Error("only path text opens Explorer");
}
async function check() {
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const q = (s) => document.querySelector(s);
  const assert = (cond, label) => {
    if (!cond) throw Error(label);
  };
  for (let i = 0; i < 80 && !q("#foldersList .choice"); i++) await wait(100);
  assert(
    document.querySelectorAll("#foldersList .choice").length === 3,
    "worktrees",
  );
  const node = q(".node"),
    card = q("#card");
  assert(
    q("#overview").getAttribute("aria-pressed") === "true" &&
      document.querySelectorAll(".endpoint").length === 4,
    "full graph by default",
  );
  assert(
    document.querySelectorAll(".dock.worktree").length === 3 &&
      document.querySelectorAll(".dock.branch").length === 1 &&
      q(".graph-key").textContent.includes("Злиття"),
    "distinguish folders, branches and merges",
  );
  assert(
    document.querySelectorAll(".node").length === 3,
    "one node per commit",
  );
  assert(
    q("#folders svg") &&
      q("#branches svg") &&
      q(".choice-ref svg") &&
      q(".path-link") &&
      q("#branchesList svg"),
    "catalog icons and path",
  );
  const link = q(".path-link");
  link.dispatchEvent(new PointerEvent("pointerenter"));
  assert(
    !q(".path-hint").hidden &&
      q(".path-hint").textContent.includes(link.textContent.slice(3)),
    "folder hint",
  );
  link.dispatchEvent(new PointerEvent("pointerleave"));
  const activeBefore = q("#active").textContent;
  const selectedBefore = q(".choice[aria-pressed=true]");
  [...document.querySelectorAll(".path-link")]
    .find((b) => b.textContent.endsWith("review"))
    .click();
  assert(
    q("#active").textContent === activeBefore &&
      selectedBefore.matches("[aria-pressed=true]"),
    "open path without switching",
  );
  const surface = q("main"),
    scene = q("#map");
  const positions = [...scene.querySelectorAll(".node")]
    .map((n) => n.getBoundingClientRect())
    .sort((a, b) => a.x - b.x);
  const coords = {
    clientX: (positions[1].right + positions[2].left) / 2,
    clientY: positions[1].top + positions[1].height / 2,
    bubbles: true,
  };
  surface.dispatchEvent(new PointerEvent("pointermove", coords));
  assert(
    !card.hidden &&
      card.classList.contains("line-card") &&
      q("#message").textContent.includes("Автори") &&
      q("#author").textContent.includes("main"),
    "line hover",
  );
  surface.dispatchEvent(new MouseEvent("click", coords));
  surface.dispatchEvent(new PointerEvent("pointerleave"));
  await wait(240);
  assert(!card.hidden, "line pin");
  q("#close").click();
  assert(card.hidden, "line close");
  const original = scene.style.transform,
    scale = q("#reset").textContent;
  surface.dispatchEvent(
    new WheelEvent("wheel", { shiftKey: true, deltaY: 80 }),
  );
  assert(
    original !== scene.style.transform && scale === q("#reset").textContent,
    "shift pan",
  );
  surface.dispatchEvent(
    new WheelEvent("wheel", { shiftKey: true, deltaX: -80 }),
  );
  assert(original === scene.style.transform, "shift horizontal delta");
  surface.dispatchEvent(new WheelEvent("wheel", { deltaY: -90, ...coords }));
  assert(scale !== q("#reset").textContent, "wheel zoom");
  q("#fit").click();
  q("#summary button").click();
  assert(
    q(".timeline-label").textContent.includes("Нове меню"),
    "earlier commit",
  );
  q("#summary button:last-of-type").click();
  assert(
    q(".timeline-label").textContent.includes("Документація"),
    "later commit",
  );
  q("#findTree").value = "cart";
  q("#findTree").dispatchEvent(new Event("input"));
  assert(
    document.querySelectorAll("#foldersList .choice:not([hidden])").length ===
      1,
    "filter worktrees",
  );
  q("#findTree").value = "";
  q("#findTree").dispatchEvent(new Event("input"));
  const hover = (n) => n.dispatchEvent(new PointerEvent("pointerenter"));
  hover(node);
  await wait(300);
  assert(
    !card.hidden &&
      q("#hash").textContent.length === 40 &&
      q("#commit-changes").textContent.includes("menu.txt"),
    "hover",
  );
  node.dispatchEvent(new PointerEvent("pointerleave"));
  await wait(250);
  assert(card.hidden, "leave");
  node.click();
  hover(q(".hot"));
  node.dispatchEvent(new PointerEvent("pointerleave"));
  await wait(250);
  assert(!card.hidden && node.classList.contains("pinned"), "pin");
  q("#close").click();
  assert(card.hidden, "close");
  node.click();
  q("main").dispatchEvent(new PointerEvent("pointerdown", { bubbles: true }));
  assert(card.hidden, "outside");
  node.click();
  document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }));
  assert(card.hidden, "escape");
  q(".hot").click();
  for (let i = 0; i < 50 && !q(".commit-file"); i++) await wait(50);
  const line = q(".commit-file");
  assert(
    line.dataset.hint.includes("commercial/довга") &&
      line.scrollWidth <= line.clientWidth &&
      line.querySelector(".commit-name").scrollHeight <= 24,
    "single file line",
  );
  q("#close").click();
  const second = [...document.querySelectorAll("#foldersList .choice")].find(
    (t) => t.textContent.includes("cart"),
  );
  second.click();
  assert(!second.matches("[aria-current=true]"), "preview");
  assert(
    document.querySelectorAll(".endpoint").length === 4,
    "preview keeps overview",
  );
  q("#compare").click();
  for (let i = 0; i < 60 && !q(".endpoint"); i++) await wait(50);
  assert(q("#summary").textContent.includes("містить усі"), "ancestor");
  assert(
    document.querySelectorAll(".diff-commit").length === 2 &&
      q(".diff-side:last-child p"),
    "unique commits",
  );
  q(".diff-commit").click();
  assert(
    !card.hidden &&
      q("#hash").textContent.startsWith(q(".diff-commit code").textContent),
    "comparison drilldown",
  );
  q("#close").click();
  q("#overview").click();
  assert(
    document.querySelectorAll(".endpoint").length === 4,
    "back to all worktrees",
  );
  q("#toggleCatalog").click();
  assert(q("#catalog").hidden, "expand canvas");
  q("#toggleCatalog").click();
  q("#branches").click();
  assert(
    q("#foldersList").hidden &&
      q("#branchesList .choice").textContent.includes("docs"),
    "separate tabs",
  );
  q("#branchesList .choice").click();
  assert(q("#go").hidden && q("#files").hidden, "no folder actions");
  q("#folders").click();
  second.click();
  q("#go").click();
  for (let i = 0; i < 40 && !q("#active").textContent.includes("cart"); i++)
    await wait(100);
  assert(
    q("#active").textContent.includes("cart"),
    "activate " + q("#active").textContent + " " + q("#go").textContent,
  );
  q("#fit").click();
  surface.dispatchEvent(new PointerEvent("pointermove", coords));
  for (let i = 0; i < 60 && !q(".line-comparison"); i++) await wait(50);
  assert(
    q(".line-comparison")?.textContent.includes("Спільний предок"),
    "line comparison with active folder",
  );
  document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }));
  assert(card.hidden, "line escape");
  q("#files").click();
  for (let i = 0; i < 60 && !q("#content .dir"); i++) await wait(50);
  assert(q("#content").textContent.includes("новий файл.txt"), "files");
  assert(q("#content .badge") && q("#content svg"), "icons and statuses");
  q("#content .dir").click();
  q("#content .dir[aria-expanded=false]").click();
  q("#content [data-hint^='docs/design/colors.md']").click();
  for (let i = 0; i < 40 && q("#preview").textContent !== "# Кольори"; i++)
    await wait(50);
  assert(q("#preview").textContent === "# Кольори", "text preview");
  assert(!q("#modes"), "tree only");
  q("#search").value = "icon.png";
  q("#search").dispatchEvent(new Event("input"));
  q("#changed").click();
  assert(
    document.querySelectorAll("#content .entry:not(.dir)").length === 1,
    "filter",
  );
  q("#content .entry:not(.dir)").click();
  for (let i = 0; i < 40 && !q("#preview img")?.naturalWidth; i++)
    await wait(50);
  assert(q("#preview img")?.naturalWidth === 1, "image preview");
  q("#list").close();
  q("#plus").click();
  assert(q("#map").style.transform.includes("scale"), "zoom");
  return "Electron UI OK";
}
async function layoutCheck() {
  await new Promise((r) => setTimeout(r, 300));
  document.querySelector("#fit").click();
  for (const id of [
    "go",
    "reset",
    "overview",
    "compare",
    "open",
    "refresh",
    "fit",
    "files",
    "reveal",
  ])
    if (!document.querySelector("#" + id + " .action-icon"))
      throw Error("icon " + id);
  if (document.querySelector("nav").scrollWidth > innerWidth)
    throw Error("toolbar overflow");
  const frame = document.querySelector("main").getBoundingClientRect();
  const rects = [...document.querySelectorAll(".endpoint,.node")].map((n) =>
    n.getBoundingClientRect(),
  );
  for (const [i, r] of rects.entries()) {
    if (
      r.left < frame.left ||
      r.right > frame.right ||
      r.top < frame.top ||
      r.bottom > frame.bottom
    )
      throw Error("Clipped graph");
    if (
      rects
        .slice(i + 1)
        .some(
          (t) =>
            t.left < r.right &&
            t.right > r.left &&
            t.top < r.bottom &&
            t.bottom > r.top,
        )
    )
      throw Error("Overlap");
  }
  document.querySelector(".node").click();
  const card = document.querySelector("#card").getBoundingClientRect();
  if (
    card.left < 0 ||
    card.right > innerWidth ||
    card.top < 0 ||
    card.bottom > innerHeight
  )
    throw Error("Clipped card");
  document.querySelector("#close").click();
  document.querySelector("#files").click();
  const dialog = document.querySelector("#list");
  if (
    dialog.clientWidth < innerWidth * 0.85 ||
    dialog.scrollWidth > dialog.clientWidth ||
    dialog.scrollHeight > dialog.clientHeight
  )
    throw Error("file layout");
  dialog.close();
}
async function largeTree() {
  const q = (s) => document.querySelector(s);
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  await wait(100);
  q("#files").click();
  for (let i = 0; i < 100 && !q("#content .dir"); i++) await wait(50);
  const start = performance.now();
  q("#content .dir").click();
  q("#search").value = ".ts";
  q("#search").dispatchEvent(new Event("input"));
  const content = q("#content");
  const total = content.scrollHeight;
  const drawMs = Math.round(performance.now() - start);
  content.scrollTop = total;
  for (let i = 0; i < 60 && !content.textContent.includes("file16234.ts"); i++)
    await wait(50);
  const rows = content.querySelectorAll(".entry").length;
  if (!content.textContent.includes("file16234.ts") || rows > 80)
    throw Error(
      "large tree " +
        JSON.stringify({
          rows,
          total,
          scroll: content.scrollTop,
          first: content.textContent.slice(0, 50),
        }),
    );
  q("#list").close();
  return { rows, drawMs };
}
