const { app } = require("electron");
app.disableHardwareAcceleration();
const fs = require("node:fs");
const { join } = require("node:path");
const profile = process.argv[2];
app.setPath("userData", profile);
const timeout = setTimeout(() => app.exit(2), 20000);
app.once("browser-window-created", (_, win) => {
  win.webContents.on("did-finish-load", async () => {
    try {
      const result = await win.webContents.executeJavaScript(
        "(" + check.toString() + ")()",
      );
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
async function check() {
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const q = (s) => document.querySelector(s);
  const assert = (cond, label) => {
    if (!cond) throw Error(label);
  };
  for (let i = 0; i < 80 && !q(".tree"); i++) await wait(100);
  assert(document.querySelectorAll(".tree").length === 3, "worktrees");
  const node = q(".node"),
    card = q("#card");
  const hover = (n) => n.dispatchEvent(new PointerEvent("pointerenter"));
  hover(node);
  await wait(300);
  assert(
    !card.hidden &&
      q("#hash").textContent.length === 40 &&
      q("#message").textContent.includes("menu.txt"),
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
  const second = [...document.querySelectorAll(".tree")].find((t) =>
    t.textContent.includes("cart"),
  );
  second.click();
  assert(!second.matches("[aria-current=true]"), "preview");
  q("#go").click();
  for (let i = 0; i < 40 && !q("#active").textContent.includes("cart"); i++)
    await wait(100);
  assert(
    q("#active").textContent.includes("cart"),
    "activate " + q("#active").textContent + " " + q("#go").textContent,
  );
  q("#files").click();
  await wait(400);
  assert(q("#content").textContent.includes("новий файл.txt"), "files");
  q("#list").close();
  q("#plus").click();
  assert(q("#map").style.transform.includes("scale"), "zoom");
  return "Electron UI OK";
}
async function layoutCheck() {
  await new Promise((r) => setTimeout(r, 300));
  document.querySelector("#fit").click();
  const frame = document.querySelector("main").getBoundingClientRect();
  const rects = [...document.querySelectorAll(".tree,.free,.node")].map((n) =>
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
}
