package main

import (
	"encoding/json"
	"errors"
	"log"
	"net/http"
	"strconv"
	"strings"
	"sync"
	"time"
)

type Task struct {
	ID        int       `json:"id"`
	Title     string    `json:"title"`
	Done      bool      `json:"done"`
	Tags      []string  `json:"tags,omitempty"`
	DueDate   string    `json:"dueDate,omitempty"`
	Priority  string    `json:"priority,omitempty"`
	CreatedAt time.Time `json:"createdAt"`
	UpdatedAt time.Time `json:"updatedAt"`
}

type TaskStore struct {
	mu     sync.RWMutex
	nextID int
	tasks  map[int]*Task
}

func NewTaskStore() *TaskStore {
	return &TaskStore{
		nextID: 1,
		tasks:  make(map[int]*Task),
	}
}

func (s *TaskStore) Add(task *Task) *Task {
	s.mu.Lock()
	defer s.mu.Unlock()
	task.ID = s.nextID
	s.nextID++
	now := time.Now().UTC()
	task.CreatedAt = now
	task.UpdatedAt = now
	s.tasks[task.ID] = task
	return task
}

func (s *TaskStore) Get(id int) (*Task, bool) {
	s.mu.RLock()
	defer s.mu.RUnlock()
	task, ok := s.tasks[id]
	return task, ok
}

func (s *TaskStore) Update(id int, update func(t *Task) error) (*Task, error) {
	s.mu.Lock()
	defer s.mu.Unlock()
	task, ok := s.tasks[id]
	if !ok {
		return nil, errors.New("task not found")
	}
	if err := update(task); err != nil {
		return nil, err
	}
	task.UpdatedAt = time.Now().UTC()
	return task, nil
}

func (s *TaskStore) Delete(id int) bool {
	s.mu.Lock()
	defer s.mu.Unlock()
	if _, ok := s.tasks[id]; !ok {
		return false
	}
	delete(s.tasks, id)
	return true
}

func (s *TaskStore) ClearDone() int {
	s.mu.Lock()
	defer s.mu.Unlock()
	removed := 0
	for id, task := range s.tasks {
		if task.Done {
			delete(s.tasks, id)
			removed++
		}
	}
	return removed
}

func (s *TaskStore) List(filter, search string) []*Task {
	s.mu.RLock()
	defer s.mu.RUnlock()
	var result []*Task
	for _, task := range s.tasks {
		if matchesFilter(task, filter) && matchesSearch(task, search) {
			clone := *task
			result = append(result, &clone)
		}
	}
	return result
}

func (s *TaskStore) Stats() (total, completed int) {
	s.mu.RLock()
	defer s.mu.RUnlock()
	total = len(s.tasks)
	for _, task := range s.tasks {
		if task.Done {
			completed++
		}
	}
	return
}

func matchesFilter(task *Task, filter string) bool {
	switch strings.ToLower(filter) {
	case "active":
		return !task.Done
	case "done":
		return task.Done
	default:
		return true
	}
}

func matchesSearch(task *Task, search string) bool {
	if search == "" {
		return true
	}
	search = strings.ToLower(search)
	if strings.Contains(strings.ToLower(task.Title), search) {
		return true
	}
	for _, tag := range task.Tags {
		if strings.Contains(strings.ToLower(tag), search) {
			return true
		}
	}
	return false
}

type API struct {
	store *TaskStore
	mux   *http.ServeMux
}

func NewAPI(store *TaskStore) *API {
	api := &API{
		store: store,
		mux:   http.NewServeMux(),
	}
	api.routes()
	return api
}

func (a *API) routes() {
	a.mux.HandleFunc("/tasks", a.handleTasks)
	a.mux.HandleFunc("/tasks/", a.handleTaskByID)
	a.mux.HandleFunc("/tasks/clear-done", a.handleClearDone)
	a.mux.HandleFunc("/stats", a.handleStats)
}

func (a *API) ServeHTTP(w http.ResponseWriter, r *http.Request) {
	enableCORS(w)
	if r.Method == http.MethodOptions {
		w.WriteHeader(http.StatusNoContent)
		return
	}
	a.mux.ServeHTTP(w, r)
}

func (a *API) handleTasks(w http.ResponseWriter, r *http.Request) {
	switch r.Method {
	case http.MethodGet:
		filter := r.URL.Query().Get("filter")
		search := r.URL.Query().Get("q")
		tasks := a.store.List(filter, search)
		respondJSON(w, http.StatusOK, tasks)
	case http.MethodPost:
		var payload struct {
			Title    string   `json:"title"`
			Tags     []string `json:"tags"`
			DueDate  string   `json:"dueDate"`
			Priority string   `json:"priority"`
		}
		if err := json.NewDecoder(r.Body).Decode(&payload); err != nil {
			httpError(w, http.StatusBadRequest, "invalid JSON payload")
			return
		}
		if strings.TrimSpace(payload.Title) == "" {
			httpError(w, http.StatusBadRequest, "title is required")
			return
		}
		task := &Task{
			Title:    payload.Title,
			Tags:     payload.Tags,
			DueDate:  payload.DueDate,
			Priority: payload.Priority,
		}
		created := a.store.Add(task)
		respondJSON(w, http.StatusCreated, created)
	default:
		http.Error(w, "method not allowed", http.StatusMethodNotAllowed)
	}
}

func (a *API) handleTaskByID(w http.ResponseWriter, r *http.Request) {
	path := strings.TrimPrefix(r.URL.Path, "/tasks/")
	if path == "" {
		http.NotFound(w, r)
		return
	}
	id, err := strconv.Atoi(path)
	if err != nil {
		httpError(w, http.StatusBadRequest, "invalid task id")
		return
	}
	switch r.Method {
	case http.MethodGet:
		task, ok := a.store.Get(id)
		if !ok {
			http.NotFound(w, r)
			return
		}
		respondJSON(w, http.StatusOK, task)
	case http.MethodPatch:
		var payload struct {
			Title    *string  `json:"title"`
			Done     *bool    `json:"done"`
			Tags     []string `json:"tags"`
			DueDate  *string  `json:"dueDate"`
			Priority *string  `json:"priority"`
		}
		if err := json.NewDecoder(r.Body).Decode(&payload); err != nil {
			httpError(w, http.StatusBadRequest, "invalid JSON payload")
			return
		}
		updated, err := a.store.Update(id, func(t *Task) error {
			if payload.Title != nil {
				if strings.TrimSpace(*payload.Title) == "" {
					return errors.New("title cannot be empty")
				}
				t.Title = *payload.Title
			}
			if payload.Done != nil {
				t.Done = *payload.Done
			}
			if payload.Tags != nil {
				t.Tags = payload.Tags
			}
			if payload.DueDate != nil {
				t.DueDate = *payload.DueDate
			}
			if payload.Priority != nil {
				t.Priority = *payload.Priority
			}
			return nil
		})
		if err != nil {
			httpError(w, http.StatusBadRequest, err.Error())
			return
		}
		respondJSON(w, http.StatusOK, updated)
	case http.MethodPost:
		if strings.HasSuffix(r.URL.Path, "/toggle") {
			updated, err := a.store.Update(id, func(t *Task) error {
				t.Done = !t.Done
				return nil
			})
			if err != nil {
				httpError(w, http.StatusNotFound, err.Error())
				return
			}
			respondJSON(w, http.StatusOK, updated)
			return
		}
		http.NotFound(w, r)
	case http.MethodDelete:
		if !a.store.Delete(id) {
			http.NotFound(w, r)
			return
		}
		w.WriteHeader(http.StatusNoContent)
	default:
		http.Error(w, "method not allowed", http.StatusMethodNotAllowed)
	}
}

func (a *API) handleClearDone(w http.ResponseWriter, r *http.Request) {
	if r.Method != http.MethodDelete {
		http.Error(w, "method not allowed", http.StatusMethodNotAllowed)
		return
	}
	count := a.store.ClearDone()
	respondJSON(w, http.StatusOK, map[string]int{"removed": count})
}

func (a *API) handleStats(w http.ResponseWriter, r *http.Request) {
	if r.Method != http.MethodGet {
		http.Error(w, "method not allowed", http.StatusMethodNotAllowed)
		return
	}
	total, completed := a.store.Stats()
	respondJSON(w, http.StatusOK, map[string]int{
		"total":     total,
		"completed": completed,
	})
}

func respondJSON(w http.ResponseWriter, status int, payload any) {
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(status)
	if payload != nil {
		_ = json.NewEncoder(w).Encode(payload)
	}
}

func httpError(w http.ResponseWriter, status int, message string) {
	respondJSON(w, status, map[string]string{"error": message})
}

func enableCORS(w http.ResponseWriter) {
	w.Header().Set("Access-Control-Allow-Origin", "*")
	w.Header().Set("Access-Control-Allow-Methods", "GET, POST, PATCH, DELETE, OPTIONS")
	w.Header().Set("Access-Control-Allow-Headers", "Content-Type")
}

func main() {
	store := NewTaskStore()
	api := NewAPI(store)
	log.Println("Todo API listening on :8080")
	log.Fatal(http.ListenAndServe(":8080", api))
}
