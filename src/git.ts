import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { resolve } from "node:path";
import { readFile } from "node:fs/promises";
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
      env: { ...process.env, GIT_NO_LAZY_FETCH: "1" },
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
    "--format=%(objectname) %(refname) %(symref)",
    "refs/heads",
    "refs/remotes",
  );
  const free: Snapshot["free"] = [],
    remoteTips: Snapshot["remoteTips"] = [];
  for (const line of refs.split(/\r?\n/)) {
    const [hash, ref, symbolic] = line.split(" ");
    if (!ref || symbolic) continue;
    const branch = ref.split("/").slice(2).join("/");
    if (ref.startsWith("refs/remotes/")) remoteTips.push({ hash, branch });
    else if (!trees.some((t) => t.branch === branch))
      free.push({ hash, branch });
  }
  const config: { primary: string[]; parallel: string[] } = JSON.parse(
    await readFile(resolve(__dirname, "../config/branches.json"), "utf8"),
  );
  const local = [...trees, ...free];
  function findBranch(branch: string): PermanentBranch | undefined {
    const here = local.find((t) => t.branch === branch && t.hash);
    if (here) return { branch, hash: here.hash };
    const candidates = remoteTips.filter(
      (t) => t.branch.slice(t.branch.indexOf("/") + 1) === branch,
    );
    const saved =
      candidates.find((t) => t.branch === "origin/" + branch) ??
      (candidates.length === 1 ? candidates[0] : undefined);
    if (saved) return { branch, hash: saved.hash, remote: saved.branch };
  }
  const permanent: PermanentBranch[] = [];
  const main = config.primary.map(findBranch).find((t) => t);
  if (main) permanent.push(main);
  else if (trees[0]?.hash)
    permanent.push({ branch: trees[0].branch, hash: trees[0].hash });
  for (const name of config.parallel) {
    const ref = findBranch(name);
    if (ref && !permanent.some((t) => t.branch === name)) permanent.push(ref);
  }
  // Include detached worktrees and cached permanent tips, without fetching.
  const tips = [
    ...new Set([...trees, ...permanent].map((t) => t.hash).filter(Boolean)),
  ];
  const commits =
    tips.length || free.length
      ? await readCommits(root, "--topo-order", "--branches", ...tips)
      : [];
  return { root, active: root, trees, free, remoteTips, permanent, commits };
}

async function readCommits(root: string, ...args: string[]) {
  const log = await git(
    root,
    "log",
    "-z",
    "--format=%H%x00%P%x00%an%x00%aI%x00%s",
    ...args,
    "--",
  );
  const commits: CommitInfo[] = [];
  const fields = log.split("\0");
  for (let i = 0; i + 4 < fields.length; i += 5) {
    const [hash, parents, author, date, subject] = fields.slice(i, i + 5);
    commits.push({
      hash,
      parents: parents.split(" ").filter(Boolean),
      author,
      date,
      subject,
    });
  }
  return commits;
}

export async function compare(
  root: string,
  a: string,
  b: string,
): Promise<Comparison> {
  const base = await git(root, "merge-base", "--all", a, b).catch((error) => {
    if (error.code === 1) return "";
    throw error;
  });
  const ids = base.trim().split(/\s+/).filter(Boolean);
  const [left, right] = (
    await git(root, "rev-list", "--left-right", "--count", a + "..." + b, "--")
  )
    .trim()
    .split(/\s+/)
    .map(Number);
  return {
    bases: ids.length ? await readCommits(root, "--no-walk", ...ids) : [],
    counts: [left, right],
  };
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
  const output = await git(
    root,
    "show",
    "--no-ext-diff",
    "--no-textconv",
    "--diff-merges=first-parent",
    "--format=%B",
    "--name-status",
    "-z",
    hash,
    "--",
  );
  const [message, ...parts] = output.split("\0");
  const changes: FileEntry[] = [];
  for (let i = 0; i + 1 < parts.length;) {
    const status = parts[i++].trim()[0];
    const from = status === "R" || status === "C" ? parts[i++] : undefined;
    changes.push({ status, name: parts[i++], from });
  }
  return { message: message.trim(), changes };
}
