import { useState, useEffect, useRef } from "react";
import { InstallBanner, OfflineBanner } from "./components/InstallPrompt";

type Priority = "low" | "medium" | "high";
type Filter = "all" | "active" | "completed";

interface Todo {
  id: string;
  text: string;
  completed: boolean;
  priority: Priority;
  dueDate: string;
  createdAt: number;
}

const PRIORITY_CONFIG: Record<
  Priority,
  { label: string; color: string; dot: string }
> = {
  high: {
    label: "High",
    color: "text-red-600 bg-red-50 border-red-200",
    dot: "bg-red-500",
  },
  medium: {
    label: "Medium",
    color: "text-amber-600 bg-amber-50 border-amber-200",
    dot: "bg-amber-500",
  },
  low: {
    label: "Low",
    color: "text-emerald-600 bg-emerald-50 border-emerald-200",
    dot: "bg-emerald-500",
  },
};

function genId() {
  return Math.random().toString(36).slice(2) + Date.now().toString(36);
}

function formatDue(dateStr: string): { label: string; overdue: boolean } {
  if (!dateStr) return { label: "", overdue: false };
  const due = new Date(dateStr + "T00:00:00");
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const diff = Math.round((due.getTime() - today.getTime()) / 86400000);
  if (diff < 0) return { label: `${Math.abs(diff)}d overdue`, overdue: true };
  if (diff === 0) return { label: "Due today", overdue: false };
  if (diff === 1) return { label: "Due tomorrow", overdue: false };
  return {
    label: due.toLocaleDateString("en-US", { month: "short", day: "numeric" }),
    overdue: false,
  };
}

export default function App() {
  const [todos, setTodos] = useState<Todo[]>(() => {
    try {
      const stored = localStorage.getItem("smart-todos");
      return stored ? JSON.parse(stored) : [];
    } catch {
      return [];
    }
  });

  const [text, setText] = useState("");
  const [priority, setPriority] = useState<Priority>("medium");
  const [dueDate, setDueDate] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const [priorityFilter, setPriorityFilter] = useState<Priority | "all">("all");
  const [editId, setEditId] = useState<string | null>(null);
  const [editText, setEditText] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    localStorage.setItem("smart-todos", JSON.stringify(todos));
  }, [todos]);

  const addTodo = () => {
    const trimmed = text.trim();
    if (!trimmed) return;
    setTodos((prev) => [
      {
        id: genId(),
        text: trimmed,
        completed: false,
        priority,
        dueDate,
        createdAt: Date.now(),
      },
      ...prev,
    ]);
    setText("");
    setDueDate("");
    setPriority("medium");
    if (Notification.permission === "granted") {
      new Notification("New Task Added!", {
        body: trimmed,
      });
    }
    inputRef.current?.focus();
  };
  const toggleTodo = (id: string) => {
    setTodos((prev) =>
      prev.map((t) => (t.id === id ? { ...t, completed: !t.completed } : t)),
    );
  };
  const deleteTodo = (id: string) => {
    setTodos((prev) => prev.filter((t) => t.id !== id));
  };

  const startEdit = (todo: Todo) => {
    setEditId(todo.id);
    setEditText(todo.text);
  };

  const saveEdit = (id: string) => {
    const trimmed = editText.trim();
    if (!trimmed) return;
    setTodos((prev) =>
      prev.map((t) => (t.id === id ? { ...t, text: trimmed } : t)),
    );
    setEditId(null);
  };

  const clearCompleted = () =>
    setTodos((prev) => prev.filter((t) => !t.completed));

  const filtered = todos
    .filter((t) => {
      if (filter === "active") return !t.completed;
      if (filter === "completed") return t.completed;
      return true;
    })
    .filter((t) => priorityFilter === "all" || t.priority === priorityFilter)
    .sort((a, b) => {
      const order: Record<Priority, number> = { high: 0, medium: 1, low: 2 };
      if (a.completed !== b.completed) return a.completed ? 1 : -1;
      return order[a.priority] - order[b.priority];
    });

  const activeCount = todos.filter((t) => !t.completed).length;
  const [darkMode, setDarkMode] = useState(false);
  const clearAllTasks = () => {
    setTodos([]);
  };
  const completedCount = todos.filter((t) => t.completed).length;
  const progress =
    todos.length === 0 ? 0 : Math.round((completedCount / todos.length) * 100);
  return (
    <div
      className={`min-h-screen flex flex-col items-center py-10 px-4 ${
        darkMode ? "bg-black text-white" : "bg-white text-black"
      }`}
    >
      <OfflineBanner />
      <InstallBanner />
      <div className="w-full max-w-xl">
        {/* Header */}
        <button
          onClick={() => setDarkMode(!darkMode)}
          className="bg-blue-500 text-white px-4 py-2 rounded-lg mb-4"
        >
          {darkMode ? "Light Mode ☀️" : "Dark Mode 🌙"}
        </button>
        <div className="mb-8 text-center">
          <h1 className="text-3xl font-bold text-foreground tracking-tight">
            Banothus smart Task App
          </h1>
          <p className="text-muted-foreground text-sm mt-1">
            Stay organized, get things done
          </p>
          <p>Welcome Banothu</p>
        </div>

        {/* Stats */}
        <button
          onClick={clearAllTasks}
          className="bg-red-500 text-white px-4 py-2 rounded-lg mb-4"
        >
          Clear All Tasks
        </button>
        <div className="mb-4">
          <p className="text-sm font-medium">Progress: {progress}% Completed</p>

          <div className="w-full bg-gray-300 rounded-full h-4 mt-2">
            <div
              className="bg-green-500 h-4 rounded-full"
              style={{ width: `${progress}%` }}
            ></div>
          </div>
        </div>
        <div className="flex gap-3 mb-6">
          {[
            {
              label: "Total",
              count: todos.length,
              accent: "bg-primary/10 text-primary",
            },
            {
              label: "Active",
              count: activeCount,
              accent: "bg-amber-50 text-amber-600",
            },
            {
              label: "Done",
              count: completedCount,
              accent: "bg-emerald-50 text-emerald-600",
            },
          ].map((s) => (
            <div
              key={s.label}
              className="flex-1 rounded-xl border border-border bg-card p-3 text-center"
            >
              <div className={`text-2xl font-bold ${s.accent.split(" ")[1]}`}>
                {s.count}
              </div>
              <div className="text-xs text-muted-foreground mt-0.5">
                {s.label}
              </div>
            </div>
          ))}
        </div>

        {/* Add Task */}
        <div className="bg-card border border-border rounded-2xl p-4 mb-4 shadow-sm">
          <div className="flex gap-2 mb-3">
            <input
              ref={inputRef}
              type="text"
              value={text}
              onChange={(e) => setText(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && addTodo()}
              placeholder="Add a new task..."
              className="flex-1 rounded-lg border border-input bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring transition"
            />
            <button
              onClick={addTodo}
              className="px-4 py-2 rounded-lg bg-green-500 text-primary-foreground text-sm font-medium hover:opacity-90 active:scale-95 transition"
            >
              Add
            </button>
          </div>
          <div className="flex gap-2 flex-wrap">
            {/* Priority selector */}
            <div className="flex gap-1">
              {(["high", "medium", "low"] as Priority[]).map((p) => (
                <button
                  key={p}
                  onClick={() => setPriority(p)}
                  className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-xs font-medium transition ${
                    priority === p
                      ? PRIORITY_CONFIG[p].color + " border-current"
                      : "border-border text-muted-foreground hover:border-current hover:text-foreground"
                  }`}
                >
                  <span
                    className={`w-1.5 h-1.5 rounded-full ${PRIORITY_CONFIG[p].dot}`}
                  />
                  {PRIORITY_CONFIG[p].label}
                </button>
              ))}
            </div>
            {/* Due date */}
            <input
              type="date"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
              className="rounded-lg border border-input bg-background px-2 py-1 text-xs outline-none focus:ring-2 focus:ring-ring text-muted-foreground"
            />
          </div>
        </div>

        {/* Filters */}
        <div className="flex gap-2 mb-4 flex-wrap">
          <div className="flex gap-1 bg-muted rounded-lg p-1">
            {(["all", "active", "completed"] as Filter[]).map((f) => (
              <button
                key={f}
                onClick={() => setFilter(f)}
                className={`px-3 py-1 rounded-md text-xs font-medium capitalize transition ${
                  filter === f
                    ? "bg-card text-foreground shadow-sm"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                {f}
              </button>
            ))}
          </div>
          <div className="flex gap-1 bg-muted rounded-lg p-1">
            {(["all", "high", "medium", "low"] as (Priority | "all")[]).map(
              (p) => (
                <button
                  key={p}
                  onClick={() => setPriorityFilter(p)}
                  className={`px-2.5 py-1 rounded-md text-xs font-medium capitalize transition flex items-center gap-1 ${
                    priorityFilter === p
                      ? "bg-card text-foreground shadow-sm"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {p !== "all" && (
                    <span
                      className={`w-1.5 h-1.5 rounded-full ${PRIORITY_CONFIG[p as Priority].dot}`}
                    />
                  )}
                  {p === "all"
                    ? "All priorities"
                    : PRIORITY_CONFIG[p as Priority].label}
                </button>
              ),
            )}
          </div>
        </div>

        {/* Todo list */}
        <div className="space-y-2">
          {filtered.length === 0 && (
            <div className="text-center py-12 text-muted-foreground">
              <div className="text-4xl mb-3">
                {filter === "completed"
                  ? "🎉"
                  : filter === "active"
                    ? "✅"
                    : "📝"}
              </div>
              <p className="text-sm font-medium">
                {filter === "completed"
                  ? "No completed tasks yet"
                  : filter === "active"
                    ? "No active tasks!"
                    : "No tasks yet — add one above"}
              </p>
            </div>
          )}

          {filtered.map((todo) => {
            const due = formatDue(todo.dueDate);
            const isEditing = editId === todo.id;
            return (
              <div
                key={todo.id}
                className={`group bg-card border rounded-xl px-4 py-3 flex items-start gap-3 transition-all ${
                  todo.completed
                    ? "opacity-60 border-border"
                    : "border-border hover:border-primary/40 hover:shadow-sm"
                }`}
              >
                {/* Checkbox */}
                <button
                  onClick={() => toggleTodo(todo.id)}
                  className={`mt-0.5 w-5 h-5 flex-shrink-0 rounded-full border-2 transition flex items-center justify-center ${
                    todo.completed
                      ? "bg-primary border-primary text-primary-foreground"
                      : "border-border hover:border-primary"
                  }`}
                >
                  {todo.completed && (
                    <svg className="w-3 h-3" viewBox="0 0 12 12" fill="none">
                      <path
                        d="M2 6l3 3 5-5"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  )}
                </button>

                {/* Content */}
                <div className="flex-1 min-w-0">
                  {isEditing ? (
                    <input
                      autoFocus
                      value={editText}
                      onChange={(e) => setEditText(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") saveEdit(todo.id);
                        if (e.key === "Escape") setEditId(null);
                      }}
                      onBlur={() => saveEdit(todo.id)}
                      className="w-full rounded-md border border-input bg-background px-2 py-0.5 text-sm outline-none focus:ring-2 focus:ring-ring"
                    />
                  ) : (
                    <p
                      className={`text-sm font-medium break-words cursor-pointer ${todo.completed ? "line-through text-muted-foreground" : "text-foreground"}`}
                      onDoubleClick={() => !todo.completed && startEdit(todo)}
                    >
                      {todo.text}
                    </p>
                  )}
                  <div className="flex items-center gap-2 mt-1 flex-wrap">
                    <span
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md border text-xs font-medium ${PRIORITY_CONFIG[todo.priority].color}`}
                    >
                      <span
                        className={`w-1.5 h-1.5 rounded-full ${PRIORITY_CONFIG[todo.priority].dot}`}
                      />
                      {PRIORITY_CONFIG[todo.priority].label}
                    </span>
                    {due.label && (
                      <span
                        className={`text-xs ${due.overdue ? "text-red-500 font-medium" : "text-muted-foreground"}`}
                      >
                        {due.overdue ? "⚠ " : ""}
                        {due.label}
                        {due.overdue && (
                          <p className="text-red-500 text-sm">
                            ⚠️ Overdue Task
                          </p>
                        )}
                      </span>
                    )}
                  </div>
                </div>

                {/* Actions */}
                <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition flex-shrink-0">
                  {!todo.completed && (
                    <button
                      onClick={() => startEdit(todo)}
                      className="p-1.5 rounded-lg hover:bg-muted text-muted-foreground hover:text-foreground transition"
                      title="Edit"
                    >
                      <svg
                        className="w-3.5 h-3.5"
                        viewBox="0 0 16 16"
                        fill="none"
                      >
                        <path
                          d="M11.5 2.5l2 2L5 13H3v-2L11.5 2.5z"
                          stroke="currentColor"
                          strokeWidth="1.5"
                          strokeLinejoin="round"
                        />
                      </svg>
                    </button>
                  )}
                  <button
                    onClick={() => deleteTodo(todo.id)}
                    className="p-1.5 rounded-lg hover:bg-red-50 text-muted-foreground hover:text-red-500 transition"
                    title="Delete"
                  >
                    <svg
                      className="w-3.5 h-3.5"
                      viewBox="0 0 16 16"
                      fill="none"
                    >
                      <path
                        d="M3 4h10M6 4V3h4v1M5 4l.5 8h5L11 4"
                        stroke="currentColor"
                        strokeWidth="1.5"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        {/* Footer */}
        {completedCount > 0 && (
          <div className="mt-4 text-center">
            <button
              onClick={clearCompleted}
              className="text-xs text-muted-foreground hover:text-destructive transition"
            >
              Clear {completedCount} completed task
              {completedCount !== 1 ? "s" : ""}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
