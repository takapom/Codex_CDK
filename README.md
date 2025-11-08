# Orkestretion REST API

This Go service backs the todo UI described in the product spec. It exposes a small JSON API that mirrors the UI responsibilities:

- capture task input
- surface list filtering + counts
- enable bulk actions (toggle all, clear completed)
- keep persistence pluggable (current impl: in-memory store protected by a mutex)

## Project layout

- `cmd/server/main.go` – CLI entrypoint that wires the HTTP server and reads the `PORT` env (default `8080`).
- `internal/todo` – todo model, filter helpers, and the concurrent-safe in-memory store.
- `internal/httpapi` – REST handlers, request validation, and JSON helpers.

## Running locally

```bash
# optional: keep compilation cache inside the repo for sandboxed environments
mkdir -p .cache/go-build
GOCACHE=$PWD/.cache/go-build go run ./cmd/server
```

The server listens on `:8080` (override with `PORT`).

## Key endpoints

| Method & Path | Description |
| --- | --- |
| `GET /healthz` | Probe endpoint used by uptime monitors. |
| `GET /api/todos?filter=all|active|completed` | Lists todos for the requested filter and returns `{todos, counts, filter, allSelected}`. |
| `POST /api/todos` | Creates a todo. Body: `{ "text": "Ship filters" }`. |
| `GET /api/todos/{id}` | Fetches a single todo. |
| `PATCH /api/todos/{id}` | Partial update. Accepts `{ "text": "..." }`, `{ "completed": true }`, or both. |
| `DELETE /api/todos/{id}` | Removes one todo. |
| `POST /api/todos/toggle-all` | Bulk toggle body: `{ "completed": true }`. Returns the refreshed list payload. |
| `DELETE /api/todos/completed` | Clears all completed todos and returns the refreshed list payload. |

All timestamps are ISO-8601 (RFC3339) in UTC. Plug in a real database by swapping `internal/todo.Store`.

## Next steps

1. Persist data (Postgres or SQLite) so the UI survives restarts.
2. Add auth once UX supports user accounts and multi-tenant data partitions.
3. Extend the API surface with pagination/search when the UI introduces large lists.
