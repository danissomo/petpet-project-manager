import fs from "fs";
import path from "path";

/** Ищет первую доступную команду из списка в PATH. */
export function findCommand(candidates: string[]): string | null {
  const paths = (process.env.PATH ?? "").split(":");
  for (const cmd of candidates) {
    for (const dir of paths) {
      const full = path.join(dir, cmd);
      try {
        fs.accessSync(full, fs.constants.X_OK);
        return cmd;
      } catch {
        /* continue */
      }
    }
  }
  return null;
}

export const TERMINAL_CANDIDATES = [
  "x-terminal-emulator",
  "konsole",
  "gnome-terminal",
  "xterm",
  "alacritty",
  "kitty",
  "xfce4-terminal",
];

export const FILE_MANAGER_CANDIDATES = [
  "nautilus",
  "dolphin",
  "thunar",
  "nemo",
  "pcmanfm",
];