export type IssueStatus = "backlog" | "todo" | "inprogress" | "review" | "done";
export type IssuePriority = "low" | "medium" | "high";

export const COLUMNS: { id: IssueStatus; title: string }[] = [
  { id: "backlog", title: "Backlog" },
  { id: "todo", title: "К выполнению" },
  { id: "inprogress", title: "В работе" },
  { id: "review", title: "Ревью" },
  { id: "done", title: "Готово" },
];

export const STATUS_LABELS: Record<IssueStatus, string> = {
  backlog: "Backlog",
  todo: "К выполнению",
  inprogress: "В работе",
  review: "Ревью",
  done: "Готово",
};

export const PRIORITY_LABELS: Record<IssuePriority, string> = {
  low: "Низкий",
  medium: "Средний",
  high: "Высокий",
};

export interface Group {
  id: number;
  name: string;
  color: string;
  sort_order: number;
  project_count?: number;
}

export interface Project {
  id: number;
  group_id: number | null;
  name: string;
  path: string;
  git_url: string | null;
  created_at: string;
}

export interface Issue {
  id: number;
  project_id: number;
  title: string;
  description: string;
  status: IssueStatus;
  priority: IssuePriority;
  due_date: string | null;
  created_at: string;
  updated_at: string;
}

export interface Note {
  id: number;
  project_id: number;
  title: string;
  content: string;
  created_at: string;
  updated_at: string;
}

export interface Card {
  id: number;
  project_id: number;
  issue_id: number | null;
  title: string;
  description: string;
  board_column: IssueStatus;
  sort_order: number;
  created_at: string;
  project_name?: string;
  group_color?: string | null;
}

export interface Launcher {
  id: string;
  name: string;
  command: string;
}

export const DEFAULT_LAUNCHERS: Launcher[] = [
  { id: "vscode", name: "VS Code", command: "code" },
  { id: "codium", name: "VSCodium", command: "codium" },
  { id: "cursor", name: "Cursor", command: "cursor" },
  { id: "webstorm", name: "WebStorm", command: "webstorm" },
  { id: "zed", name: "Zed", command: "zed" },
];