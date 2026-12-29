import { lstat, open, realpath } from "node:fs/promises";
import { join, relative, isAbsolute } from "node:path";

const notice = (value: string) => ({ kind: "notice" as const, value });
export async function preview(root: string, name: string) {
  if (
    name
      .split("/")
      .some(
        (part) => !part || part === "." || part === ".." || /[\\:]/.test(part),
      )
  )
    return notice("Недоступний шлях");
  const path = join(root, name);
  try {
    const info = await lstat(path);
    if (!info.isFile())
      return notice("Посилання й підмодулі недоступні для перегляду");
    const local = relative(await realpath(root), await realpath(path));
    if (
      local.startsWith(".." + (process.platform === "win32" ? "\\" : "/")) ||
      local === ".." ||
      isAbsolute(local)
    )
      return notice("Файл за межами worktree");
    const format = /\.(png|jpe?g|webp|gif|bmp)$/i
      .exec(name)?.[1]
      .toLowerCase()
      .replace(/^jpg$/, "jpeg");
    const limit = format ? 8 : 1;
    if (info.size > limit * 1024 * 1024)
      return notice("Розмір файлу перевищує " + limit + " МіБ");
    const handle = await open(path, "r");
    try {
      const buffer = Buffer.alloc(info.size);
      const { bytesRead } = await handle.read(buffer);
      const bytes = buffer.subarray(0, bytesRead);
      if (format)
        return {
          kind: "image" as const,
          size: bytesRead,
          value: "data:image/" + format + ";base64," + bytes.toString("base64"),
        };
      if (bytes.includes(0))
        return notice("Двійковий файл. Перегляд недоступний");
      const value = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
      return { kind: "text" as const, value, size: bytesRead };
    } finally {
      await handle.close();
    }
  } catch (error) {
    return notice(
      (error as NodeJS.ErrnoException).code === "ENOENT"
        ? "Файлу немає на диску"
        : "Не вдалося прочитати файл у UTF-8",
    );
  }
}
