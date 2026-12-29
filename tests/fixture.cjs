const { mkdtempSync, writeFileSync } = require("node:fs");
const { tmpdir } = require("node:os");
const { join } = require("node:path");
const { execFileSync } = require("node:child_process");
module.exports = function fixture() {
  const dir = mkdtempSync(join(tmpdir(), "atlas-test-"));
  const root = join(dir, "Крамниця");
  const cart = join(dir, "Кошик");
  const git = (...args) =>
    execFileSync(
      "git",
      [
        "-C",
        root,
        "-c",
        "user.name=Atlas",
        "-c",
        "user.email=test@example.org",
        "-c",
        "commit.gpgsign=false",
        "-c",
        "core.hooksPath=NUL",
        ...args,
      ],
      { windowsHide: true, stdio: "pipe" },
    );
  execFileSync("git", ["init", "-q", "-b", "main", root]);
  function commit(subject) {
    writeFileSync(join(root, "menu.txt"), subject);
    git("add", ".");
    git("commit", "-qm", subject);
  }
  function populate() {
    commit("Початок");
    git("branch", "docs");
    git("worktree", "add", "-b", "cart", cart);
    git("worktree", "add", "--detach", join(dir, "review"));
    commit("Нове меню");
    writeFileSync(join(cart, "новий файл.txt"), "1");
    writeFileSync(join(cart, "menu.txt"), "2");
  }
  return { dir, root, cart, populate, git };
};
