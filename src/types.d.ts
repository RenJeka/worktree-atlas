interface TreeInfo {
  path: string;
  branch: string;
  hash: string;
  locked: boolean;
  error?: string;
  changes: string[];
}
interface CommitInfo {
  hash: string;
  parents: string[];
  subject: string;
  author: string;
  date: string;
}
interface PermanentBranch {
  branch: string;
  hash: string;
  remote?: string;
}
interface Snapshot {
  permanent: PermanentBranch[];
  root: string;
  active: string;
  trees: TreeInfo[];
  free: { branch: string; hash: string }[];
  remoteTips: { branch: string; hash: string }[];
  commits: CommitInfo[];
}
interface FileEntry {
  name: string;
  status: string;
  from?: string;
}
interface FileIcon {
  icon: string;
  color: string;
}
interface FileTheme {
  icons: Record<string, string>;
  folder: FileIcon;
  fallback: FileIcon;
  types: (FileIcon & { matches: string[] })[];
  states: Record<string, { color: string; label: string }>;
}
interface Window {
  atlas: {
    compare: (a: string, b: string) => Promise<Comparison>;
    load: (choose: boolean) => Promise<Snapshot | null>;
    activate: (path: string) => Promise<void>;
    reveal: (path: string) => Promise<void>;
    files: (
      path: string,
    ) => Promise<{ entries: FileEntry[]; theme: FileTheme }>;
    preview: (
      path: string,
      name: string,
    ) => Promise<{
      kind: "image" | "text" | "notice";
      value: string;
      size?: number;
    }>;
    details: (
      hash: string,
    ) => Promise<{ message: string; changes: FileEntry[]; theme: FileTheme }>;
  };
}
interface Comparison {
  bases: CommitInfo[];
  counts: [number, number];
}
