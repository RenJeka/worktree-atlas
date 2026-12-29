import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { resolve } from "node:path";
const execute = promisify(execFile);

async function git(cwd: string, ...args: string[]) {
  const { stdout } = await execute(
    "git",
    [
      "--no-optional-locks",
      "-c",
      "core.fsmonitor=false",
      "-c",
      "core.quotePath=false",
      ...args,
    ],
    {
      cwd,
      windowsHide: true,
      maxBuffer: 32 * 1024 * 1024,
      timeout: 30000,
      encoding: "utf8",
    },
  );
  return stdout;
}

async function changes(path: string) {
  const entries = (
    await git(path, "status", "--porcelain=v1", "-z", "-uall")
  ).split("\0");
  const result: FileEntry[] = [];
  for (let i = 0; i < entries.length && entries[i]; i++) {
    const line = entries[i];
    const status = line.slice(0, 2);
    result.push({
      name: line.slice(3),
      status,
      from: /[RC]/.test(status) ? entries[++i] : undefined,
    });
  }
  return result;
}

export async function snapshot(folder: string): Promise<Snapshot> {
  const root = resolve(
    (await git(folder, "rev-parse", "--show-toplevel")).trimEnd(),
  );
  const list = await git(root, "worktree", "list", "--porcelain", "-z");
  const trees: TreeInfo[] = [];
  for (const record of list.split("\0\0")) {
    const fields = record.split("\0");
    if (!record || fields.includes("bare")) continue;
    const value = (k: string) =>
      fields.find((f) => f.startsWith(k + " "))?.slice(k.length + 1) ?? "";
    const path = resolve(value("worktree"));
    const tree: TreeInfo = {
      path,
      branch: value("branch").replace(/^refs\/heads\//, ""),
      hash: value("HEAD").replace(/^0+$/, ""),
      locked: fields.some((f) => f.startsWith("locked")),
      changes: [],
    };
    try {
      if (fields.some((f) => f.startsWith("prunable"))) throw Error();
      tree.changes = (await changes(path)).map(
        (f) => f.status + " " + f.name + (f.from ? " ← " + f.from : ""),
      );
    } catch {
      tree.error = "Папка недоступна або Git не зміг прочитати стан";
    }
    trees.push(tree);
  }
  const refs = await git(
    root,
    "for-each-ref",
    "--format=%(objectname) %(refname:strip=2)",
    "refs/heads",
  );
  const free = refs
    .split(/\r?\n/)
    .filter(Boolean)
    .map((line) => {
      const [hash, branch] = line.split(" ");
      return { hash, branch };
    })
    .filter((b) => !trees.some((t) => t.branch === b.branch));
  const commits = new Map<string, CommitInfo>();
  const heads = new Set([...trees, ...free].map((t) => t.hash).filter(Boolean));
  // Limit each history independently so older worktrees remain visible.
  for (const head of heads) {
    if (commits.has(head)) continue;
    const log = await git(
      root,
      "log",
      "-6",
      "-z",
      "--format=%H%x00%P%x00%an%x00%aI%x00%s",
      head,
      "--",
    );
    const fields = log.split("\0");
    for (let i = 0; i + 4 < fields.length; i += 5) {
      const [hash, parents, author, date, subject] = fields.slice(i, i + 5);
      commits.set(hash, {
        hash,
        parents: parents.split(" ").filter(Boolean),
        author,
        date,
        subject,
      });
    }
  }
  return { root, active: root, trees, free, commits: [...commits.values()] };
}

export async function files(path: string) {
  return (
    await git(
      path,
      "ls-files",
      "-z",
      "--cached",
      "--others",
      "--exclude-standard",
      "--deduplicate",
    )
  )
    .split("\0")
    .filter(Boolean);
}

export async function fileEntries(path: string) {
  const [names, modified] = await Promise.all([files(path), changes(path)]);
  const entries = new Map<string, FileEntry>();
  for (const name of names) entries.set(name, { name, status: "" });
  for (const file of modified) entries.set(file.name, file);
  return [...entries.values()];
}

export async function details(root: string, hash: string) {
  if (!/^(?:[a-f0-9]{40}|[a-f0-9]{64})$/.test(hash))
    throw Error("Невідомий коміт");
  return (
    await git(
      root,
      "show",
      "--no-ext-diff",
      "--no-textconv",
      "--diff-merges=first-parent",
      "--format=%B",
      "--name-status",
      hash,
      "--",
    )
  ).trim();
}
