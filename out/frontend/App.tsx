import { CSSProperties, FormEvent, useEffect, useMemo, useState } from "react";

type Filter = "all" | "active" | "done";

type Todo = {
  id: number;
  title: string;
  done: boolean;
  tags?: string[];
  dueDate?: string;
  priority?: string;
};

const API_BASE = (() => {
    if (typeof window !== "undefined" && (window as any).__API_BASE__) {
        return (window as any).__API_BASE__ as string;
    }
    const env = (globalThis as any)?.process?.env ?? {};
    return env.VITE_API_BASE ?? env.NEXT_PUBLIC_API_BASE ?? "http://localhost:8080";
})();

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: { "Content-Type": "application/json" },
    ...init,
  });
  if (!res.ok) {
    const body = await res.text();
    throw new Error(body || res.statusText);
  }
  return res.json();
}

export default function TodoApp() {
  const [todos, setTodos] = useState<Todo[]>([]);
  const [filter, setFilter] = useState<Filter>("all");
  const [title, setTitle] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    refresh();
  }, []);

  async function refresh(currentFilter: Filter = filter) {
    try {
      setLoading(true);
      const data = await request<Todo[]>(`/tasks?filter=${currentFilter}`);
      setTodos(data);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setLoading(false);
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!title.trim()) return;
    try {
      await request<Todo>("/tasks", {
        method: "POST",
        body: JSON.stringify({ title, tags: [], dueDate: "", priority: "normal" }),
      });
      setTitle("");
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    }
  }

  async function toggle(todo: Todo) {
    try {
      await request<Todo>(`/tasks/${todo.id}`, {
        method: "PATCH",
        body: JSON.stringify({ done: !todo.done }),
      });
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    }
  }

  async function clearDone() {
    try {
      await request("/tasks/clear-done", { method: "POST" });
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    }
  }

  const filtered = useMemo(() => {
    switch (filter) {
      case "active":
        return todos.filter(t => !t.done);
      case "done":
        return todos.filter(t => t.done);
      default:
        return todos;
    }
  }, [todos, filter]);

  return (
    <div style={styles.container}>
      <header style={styles.header}>
        <h1>Todo App</h1>
        <p>{loading ? "Loading…" : `${todos.length} items (${todos.filter(t => t.done).length} done)`}</p>
      </header>

      <form onSubmit={handleSubmit} style={styles.form}>
        <input
          value={title}
          onChange={e => setTitle(e.target.value)}
          placeholder="Add a task"
          style={styles.input}
        />
        <button type="submit" style={styles.button}>Add</button>
      </form>

      {error && <p style={styles.error}>{error}</p>}

      <div style={styles.filters}>
        {(["all", "active", "done"] as Filter[]).map(f => (
          <button
            key={f}
            style={{
              ...styles.filterButton,
              fontWeight: filter === f ? "bold" : "normal",
            }}
            onClick={() => {
              setFilter(f);
              refresh(f);
            }}
          >
            {f === "all" ? "All" : f === "active" ? "Active" : "Done"}
          </button>
        ))}
        <button onClick={clearDone} style={styles.clearButton}>
          Clear Done
        </button>
      </div>

      <ul style={styles.list}>
        {filtered.map(todo => (
          <li key={todo.id} style={styles.listItem}>
            <label style={styles.listLabel}>
              <input
                type="checkbox"
                checked={todo.done}
                onChange={() => toggle(todo)}
              />
              <span style={{ textDecoration: todo.done ? "line-through" : "none", marginLeft: 8 }}>
                {todo.title}
              </span>
            </label>
            {todo.tags?.length ? <small>{todo.tags.join(", ")}</small> : null}
          </li>
        ))}
        {!filtered.length && <li style={styles.empty}>No tasks yet.</li>}
      </ul>
    </div>
  );
}

const styles: Record<string, CSSProperties> = {
  container: {
    maxWidth: 560,
    margin: "40px auto",
    padding: 24,
    fontFamily: "Inter, system-ui, sans-serif",
    background: "#fff",
    borderRadius: 12,
    boxShadow: "0 10px 30px rgba(0,0,0,0.08)",
  },
  header: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "baseline",
    marginBottom: 16,
  },
  form: {
    display: "flex",
    gap: 8,
    marginBottom: 16,
  },
  input: {
    flex: 1,
    padding: "10px 12px",
    borderRadius: 6,
    border: "1px solid #ccc",
  },
  button: {
    padding: "10px 18px",
    borderRadius: 6,
    border: "none",
    background: "#2563eb",
    color: "white",
    cursor: "pointer",
  },
  filters: {
    display: "flex",
    gap: 8,
    marginBottom: 16,
    alignItems: "center",
  },
  filterButton: {
    padding: "6px 12px",
    borderRadius: 6,
    border: "1px solid #ddd",
    background: "white",
    cursor: "pointer",
  },
  clearButton: {
    marginLeft: "auto",
    padding: "6px 12px",
    borderRadius: 6,
    border: "none",
    background: "#ef4444",
    color: "white",
  },
  list: {
    listStyle: "none",
    margin: 0,
    padding: 0,
    display: "flex",
    flexDirection: "column",
    gap: 8,
  },
  listItem: {
    padding: 12,
    borderRadius: 8,
    border: "1px solid #eee",
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
  },
  listLabel: {
    display: "flex",
    alignItems: "center",
  },
  empty: {
    textAlign: "center",
    color: "#777",
    padding: 24,
  },
  error: {
    color: "#dc2626",
    marginBottom: 8,
  },
};
