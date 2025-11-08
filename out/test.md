```go
package main

import (
	"bytes"
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"
	"time"
)

func TestTaskStoreAddGetUpdateDelete(t *testing.T) {
	store := NewTaskStore()

	added := store.Add(&Task{Title: "first"})
	if added.ID != 1 {
		t.Fatalf("expected ID 1, got %d", added.ID)
	}
	if added.CreatedAt.IsZero() || added.UpdatedAt.IsZero() {
		t.Fatal("timestamps should be set")
	}
	if !added.CreatedAt.Equal(added.UpdatedAt) {
		t.Fatal("CreatedAt and UpdatedAt should match on add")
	}

	got, ok := store.Get(1)
	if !ok || got.Title != "first" {
		t.Fatalf("expected to get task 'first', got %+v", got)
	}

	updated, err := store.Update(1, func(t *Task) error {
		t.Title = "updated"
		t.Done = true
		return nil
	})
	if err != nil {
		t.Fatalf("unexpected update error: %v", err)
	}
	if updated.Title != "updated" || !updated.Done {
		t.Fatalf("update did not apply: %+v", updated)
	}
	if !updated.UpdatedAt.After(updated.CreatedAt) {
		t.Fatal("UpdatedAt should be > CreatedAt after update")
	}

	if deleted := store.Delete(1); !deleted {
		t.Fatal("expected delete to succeed")
	}
	if _, ok := store.Get(1); ok {
		t.Fatal("task should be removed after delete")
	}
}

func TestTaskStoreListFilterSearchStats(t *testing.T) {
	store := NewTaskStore()
	store.Add(&Task{Title: "Buy milk", Tags: []string{"home"}, Done: false})
	store.Add(&Task{Title: "Read book", Tags: []string{"leisure"}, Done: true})
	store.Add(&Task{Title: "Buy bread", Tags: []string{"home"}, Done: false})

	active := store.List("active", "")
	if len(active) != 2 {
		t.Fatalf("expected 2 active tasks, got %d", len(active))
	}

	done := store.List("done", "")
	if len(done) != 1 || done[0].Title != "Read book" {
		t.Fatalf("expected 1 done task, got %+v", done)
	}

	search := store.List("", "buy")
	if len(search) != 2 {
		t.Fatalf("expected 2 tasks matching 'buy', got %d", len(search))
	}
	if !strings.Contains(strings.ToLower(search[0].Title), "buy") {
		t.Fatalf("search results should match query: %+v", search[0])
	}

	total, completed := store.Stats()
	if total != 3 || completed != 1 {
		t.Fatalf("stats mismatch, total=%d completed=%d", total, completed)
	}

	removed := store.ClearDone()
	if removed != 1 {
		t.Fatalf("expected to remove 1 done task, got %d", removed)
	}
	total, completed = store.Stats()
	if total != 2 || completed != 0 {
		t.Fatalf("stats after clear mismatch, total=%d completed=%d", total, completed)
	}
}

func TestAPICreateAndGetTask(t *testing.T) {
	store := NewTaskStore()
	api := NewAPI(store)

	payload := `{"title":"Test task","tags":["dev"],"dueDate":"2024-10-10","priority":"high"}`
	req := httptest.NewRequest(http.MethodPost, "/tasks", strings.NewReader(payload))
	rec := httptest.NewRecorder()
	api.ServeHTTP(rec, req)

	if rec.Code != http.StatusCreated {
		t.Fatalf("expected 201, got %d", rec.Code)
	}

	var created Task
	if err := json.Unmarshal(rec.Body.Bytes(), &created); err != nil {
		t.Fatalf("invalid JSON: %v", err)
	}
	if created.ID != 1 || created.Title != "Test task" || created.Priority != "high" {
		t.Fatalf("unexpected created task: %+v", created)
	}

	getReq := httptest.NewRequest(http.MethodGet, "/tasks/1", nil)
	getRec := httptest.NewRecorder()
	api.ServeHTTP(getRec, getReq)

	if getRec.Code != http.StatusOK {
		t.Fatalf("expected 200, got %d", getRec.Code)
	}
	var fetched Task
	if err := json.Unmarshal(getRec.Body.Bytes(), &fetched); err != nil {
		t.Fatalf("invalid JSON: %v", err)
	}
	if fetched.ID != created.ID || fetched.Title != created.Title {
		t.Fatalf("fetched task mismatch: %+v", fetched)
	}
}

func TestAPIUpdateToggleDelete(t *testing.T) {
	store := NewTaskStore()
	store.Add(&Task{Title: "Initial"})
	api := NewAPI(store)

	patchPayload := `{"title":"Updated title","done":true}`
	req := httptest.NewRequest(http.MethodPatch, "/tasks/1", strings.NewReader(patchPayload))
	rec := httptest.NewRecorder()
	api.ServeHTTP(rec, req)

	if rec.Code != http.StatusOK {
		t.Fatalf("expected 200 on patch, got %d", rec.Code)
	}
	var patched Task
	_ = json.Unmarshal(rec.Body.Bytes(), &patched)
	if patched.Title != "Updated title" || !patched.Done {
		t.Fatalf("patch not applied: %+v", patched)
	}

	toggleReq := httptest.NewRequest(http.MethodPost, "/tasks/1/toggle", nil)
	toggleRec := httptest.NewRecorder()
	api.ServeHTTP(toggleRec, toggleReq)
	if toggleRec.Code != http.StatusOK {
		t.Fatalf("expected 200 on toggle, got %d", toggleRec.Code)
	}
	var toggled Task
	_ = json.Unmarshal(toggleRec.Body.Bytes(), &toggled)
	if toggled.Done {
		t.Fatal("toggle should flip Done to false")
	}

	delReq := httptest.NewRequest(http.MethodDelete, "/tasks/1", nil)
	delRec := httptest.NewRecorder()
	api.ServeHTTP(delRec, delReq)
	if delRec.Code != http.StatusNoContent {
		t.Fatalf("expected 204 on delete, got %d", delRec.Code)
	}

	getReq := httptest.NewRequest(http.MethodGet, "/tasks/1", nil)
	getRec := httptest.NewRecorder()
	api.ServeHTTP(getRec, getReq)
	if getRec.Code != http.StatusNotFound {
		t.Fatalf("expected 404 for deleted task, got %d", getRec.Code)
	}
}

func TestAPIFilterSearchStatsAndClearDone(t *testing.T) {
	store := NewTaskStore()
	store.Add(&Task{Title: "First", Done: false})
	store.Add(&Task{Title: "Second Done", Done: true})
	store.Add(&Task{Title: "Third search", Tags: []string{"foo"}})
	api := NewAPI(store)

	listReq := httptest.NewRequest(http.MethodGet, "/tasks?filter=done", nil)
	listRec := httptest.NewRecorder()
	api.ServeHTTP(listRec, listReq)
	if listRec.Code != http.StatusOK {
		t.Fatalf("expected 200 on list, got %d", listRec.Code)
	}
	var doneTasks []Task
	_ = json.Unmarshal(listRec.Body.Bytes(), &doneTasks)
	if len(doneTasks) != 1 || !doneTasks[0].Done {
		t.Fatalf("expected single done task, got %+v", doneTasks)
	}

	searchReq := httptest.NewRequest(http.MethodGet, "/tasks?q=third", nil)
	searchRec := httptest.NewRecorder()
	api.ServeHTTP(searchRec, searchReq)
	if searchRec.Code != http.StatusOK {
		t.Fatalf("expected 200 on search, got %d", searchRec.Code)
	}
	var searchTasks []Task
	_ = json.Unmarshal(searchRec.Body.Bytes(), &searchTasks)
	if len(searchTasks) != 1 || !strings.Contains(strings.ToLower(searchTasks[0].Title), "third") {
		t.Fatalf("expected search match, got %+v", searchTasks)
	}

	statsReq := httptest.NewRequest(http.MethodGet, "/stats", nil)
	statsRec := httptest.NewRecorder()
	api.ServeHTTP(statsRec, statsReq)
	if statsRec.Code != http.StatusOK {
		t.Fatalf("expected 200 on stats, got %d", statsRec.Code)
	}
	var stats map[string]int
	_ = json.Unmarshal(statsRec.Body.Bytes(), &stats)
	if stats["total"] != 3 || stats["completed"] != 1 {
		t.Fatalf("unexpected stats: %+v", stats)
	}

	clearReq := httptest.NewRequest(http.MethodDelete, "/tasks/clear-done", nil)
	clearRec := httptest.NewRecorder()
	api.ServeHTTP(clearRec, clearReq)
	if clearRec.Code != http.StatusOK {
		t.Fatalf("expected 200 on clear-done, got %d", clearRec.Code)
	}
	var clearResp map[string]int
	_ = json.Unmarshal(clearRec.Body.Bytes(), &clearResp)
	if clearResp["removed"] != 1 {
		t.Fatalf("expected 1 task removed, got %+v", clearResp)
	}

	statsRec = httptest.NewRecorder()
	api.ServeHTTP(statsRec, statsReq)
	_ = json.Unmarshal(statsRec.Body.Bytes(), &stats)
	if stats["total"] != 2 || stats["completed"] != 0 {
		t.Fatalf("unexpected stats after clear: %+v", stats)
	}
}

func TestAPIBadRequests(t *testing.T) {
	store := NewTaskStore()
	api := NewAPI(store)

	badPost := httptest.NewRequest(http.MethodPost, "/tasks", strings.NewReader(`{`))
	badPostRec := httptest.NewRecorder()
	api.ServeHTTP(badPostRec, badPost)
	if badPostRec.Code != http.StatusBadRequest {
		t.Fatalf("expected 400 for invalid JSON, got %d", badPostRec.Code)
	}

	emptyTitle := httptest.NewRequest(http.MethodPost, "/tasks", strings.NewReader(`{"title":"   "}`))
	emptyTitleRec := httptest.NewRecorder()
	api.ServeHTTP(emptyTitleRec, emptyTitle)
	if emptyTitleRec.Code != http.StatusBadRequest {
		t.Fatalf("expected 400 for empty title, got %d", emptyTitleRec.Code)
	}

	store.Add(&Task{Title: "task"})
	badPatch := httptest.NewRequest(http.MethodPatch, "/tasks/1", strings.NewReader(`{"title":""}`))
	badPatchRec := httptest.NewRecorder()
	api.ServeHTTP(badPatchRec, badPatch)
	if badPatchRec.Code != http.StatusBadRequest {
		t.Fatalf("expected 400 for empty title on patch, got %d", badPatchRec.Code)
	}

	invalidIDReq := httptest.NewRequest(http.MethodGet, "/tasks/abc", nil)
	invalidIDRec := httptest.NewRecorder()
	api.ServeHTTP(invalidIDRec, invalidIDReq)
	if invalidIDRec.Code != http.StatusBadRequest {
		t.Fatalf("expected 400 for invalid ID, got %d", invalidIDRec.Code)
	}
}

func TestEnableCORSOptions(t *testing.T) {
	store := NewTaskStore()
	api := NewAPI(store)

	optReq := httptest.NewRequest(http.MethodOptions, "/tasks", nil)
	rec := httptest.NewRecorder()
	api.ServeHTTP(rec, optReq)

	if rec.Code != http.StatusNoContent {
		t.Fatalf("expected 204 for OPTIONS, got %d", rec.Code)
	}
	if allow := rec.Header().Get("Access-Control-Allow-Methods"); allow == "" {
		t.Fatal("expected CORS headers to be set")
	}
}

// ensure respondJSON sets headers and encodes payload even for nil fields
func TestRespondJSON(t *testing.T) {
	rec := httptest.NewRecorder()
	respondJSON(rec, http.StatusAccepted, map[string]string{"ok": "true"})

	if rec.Code != http.StatusAccepted {
		t.Fatalf("expected status 202, got %d", rec.Code)
	}
	if ct := rec.Header().Get("Content-Type"); ct != "application/json" {
		t.Fatalf("expected content-type application/json, got %s", ct)
	}
	var body map[string]string
	if err := json.Unmarshal(rec.Body.Bytes(), &body); err != nil {
		t.Fatalf("invalid JSON: %v", err)
	}
	if body["ok"] != "true" {
		t.Fatalf("unexpected body: %+v", body)
	}
}

func TestHTTPError(t *testing.T) {
	rec := httptest.NewRecorder()
	httpError(rec, http.StatusTeapot, "bad")

	if rec.Code != http.StatusTeapot {
		t.Fatalf("expected status 418, got %d", rec.Code)
	}
	var body map[string]string
	if err := json.Unmarshal(rec.Body.Bytes(), &body); err != nil {
		t.Fatalf("invalid JSON: %v", err)
	}
	if body["error"] != "bad" {
		t.Fatalf("unexpected error body: %+v", body)
	}
}

func TestEnableCORSHeaders(t *testing.T) {
	rec := httptest.NewRecorder()
	enableCORS(rec)
	if rec.Header().Get("Access-Control-Allow-Origin") != "*" {
		t.Fatalf("expected Access-Control-Allow-Origin *, got %q", rec.Header().Get("Access-Control-Allow-Origin"))
	}
	if !strings.Contains(rec.Header().Get("Access-Control-Allow-Methods"), "GET") {
		t.Fatalf("expected methods header to contain GET, got %q", rec.Header().Get("Access-Control-Allow-Methods"))
	}
	if !strings.Contains(rec.Header().Get("Access-Control-Allow-Headers"), "Content-Type") {
		t.Fatalf("expected headers header to contain Content-Type, got %q", rec.Header().Get("Access-Control-Allow-Headers"))
	}
}

func TestTaskStoreListReturnsCopies(t *testing.T) {
	store := NewTaskStore()
	task := store.Add(&Task{Title: "original"})
	list := store.List("", "")
	if len(list) != 1 {
		t.Fatalf("expected 1 task, got %d", len(list))
	}
	list[0].Title = "modified"
	stored, _ := store.Get(task.ID)
	if stored.Title != "original" {
		t.Fatal("List should return copies; modifying result should not change store")
	}
}

func TestTaskStoreUpdateError(t *testing.T) {
	store := NewTaskStore()
	store.Add(&Task{Title: "keep"})
	_, err := store.Update(1, func(t *Task) error {
		return errors.New("fail")
	})
	if err == nil || err.Error() != "fail" {
		t.Fatalf("expected injected error, got %v", err)
	}
	task, _ := store.Get(1)
	if task.Title != "keep" {
		t.Fatalf("task should remain unchanged on update error: %+v", task)
	}
}

// ensures time comparison doesn't flake due to quick updates
func TestTaskTimestampsMonotonic(t *testing.T) {
	store := NewTaskStore()
	task := store.Add(&Task{Title: "timestamp"})
	time.Sleep(10 * time.Millisecond)
	updated, err := store.Update(task.ID, func(t *Task) error { return nil })
	if err != nil {
		t.Fatalf("unexpected error: %v", err)
	}
	if !updated.UpdatedAt.After(updated.CreatedAt) {
		t.Fatalf("UpdatedAt should be after CreatedAt, got %v vs %v", updated.UpdatedAt, updated.CreatedAt)
	}
}

func TestHandleTasksInvalidMethod(t *testing.T) {
	store := NewTaskStore()
	api := NewAPI(store)

	req := httptest.NewRequest(http.MethodPut, "/tasks", nil)
	rec := httptest.NewRecorder()
	api.ServeHTTP(rec, req)

	if rec.Code != http.StatusMethodNotAllowed {
		t.Fatalf("expected 405, got %d", rec.Code)
	}
}

func TestHandleTaskByIDInvalidMethod(t *testing.T) {
	store := NewTaskStore()
	store.Add(&Task{Title: "task"})
	api := NewAPI(store)

	req := httptest.NewRequest(http.MethodPut, "/tasks/1", nil)
	rec := httptest.NewRecorder()
	api.ServeHTTP(rec, req)

	if rec.Code != http.StatusMethodNotAllowed {
		t.Fatalf("expected 405, got %d", rec.Code)
	}
}

func TestHandleClearDoneInvalidMethod(t *testing.T) {
	store := NewTaskStore()
	api := NewAPI(store)

	req := httptest.NewRequest(http.MethodGet, "/tasks/clear-done", nil)
	rec := httptest.NewRecorder()
	api.ServeHTTP(rec, req)

	if rec.Code != http.StatusMethodNotAllowed {
		t.Fatalf("expected 405, got %d", rec.Code)
	}
}

func TestHandleStatsInvalidMethod(t *testing.T) {
	store := NewTaskStore()
	api := NewAPI(store)

	req := httptest.NewRequest(http.MethodPost, "/stats", bytes.NewBufferString("{}"))
	rec := httptest.NewRecorder()
	api.ServeHTTP(rec, req)

	if rec.Code != http.StatusMethodNotAllowed {
		t.Fatalf("expected 405, got %d", rec.Code)
	}
}

func TestServeHTTPOptionsShortCircuit(t *testing.T) {
	store := NewTaskStore()
	api := NewAPI(store)

	req := httptest.NewRequest(http.MethodOptions, "/stats", nil)
	rec := httptest.NewRecorder()
	api.ServeHTTP(rec, req)

	if rec.Code != http.StatusNoContent {
		t.Fatalf("expected 204, got %d", rec.Code)
	}
	if rec.Body.Len() != 0 {
		t.Fatalf("expected empty body, got %q", rec.Body.String())
	}
}
```