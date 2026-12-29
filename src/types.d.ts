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
interface Snapshot {
  root: string;
  active: string;
  trees: TreeInfo[];
  free: { branch: string; hash: string }[];
  commits: CommitInfo[];
}
interface Window {
  atlas: {
    load: (choose: boolean) => Promise<Snapshot | null>;
    activate: (path: string) => Promise<void>;
    reveal: (path: string) => Promise<void>;
    files: (path: string) => Promise<string[]>;
    details: (hash: string) => Promise<string>;
  };
}
