import { execFile } from "child_process";
import { promisify } from "util";

const execFileAsync = promisify(execFile);

/** Преобразует любой git-remote (https/ssh/scp-syntax) в HTTPS-URL для браузера. */
export function remoteToBrowserUrl(remote: string): string | null {
  const url = remote.trim();
  let m = /^git@([^:]+):(.+)$/.exec(url); // scp-подобный: git@github.com:user/repo.git
  if (m) return `https://${m[1]}/${m[2].replace(/\.git$/, "")}`;
  m = /^ssh:\/\/git@([^/]+)\/(.+)$/.exec(url);
  if (m) return `https://${m[1]}/${m[2].replace(/\.git$/, "")}`;
  if (/^https?:\/\//.test(url)) return url.replace(/\.git$/, "");
  return null;
}

/** Возвращает HTTPS-URL удалённого репозитория origin или null, если git/remote нет. */
export async function getRemoteUrl(projectPath: string): Promise<string | null> {
  try {
    const { stdout } = await execFileAsync("git", ["-C", projectPath, "remote", "get-url", "origin"], {
      timeout: 3000,
    });
    return remoteToBrowserUrl(stdout);
  } catch {
    return null;
  }
}