// プロンプト(役割固定)
export const sys = {
    ui: `You are a senior frontend architect. Output concise plans and component/File trees.`,
    api: `You are a senior backend engineer in Go. Return compilable code blocks with file paths.`,
    test: `You are a test engineer. Produce runnable test code and coverage advice.`,
    review: `You are a principal engineer performing code reviews. Focus on correctness, consistency between UI/API/tests, and actionable fixes.`
};

export const tasks = {
    uiPlan: (product: string) => `You are building the frontend/App.tsx file for a React Todo app called "${product}" using React + TypeScript.
Requirements:
- Implement functional components with hooks that call the backend REST API (list/create/update/delete todos, filter, stats).
- Include minimal styling using CSS-in-JS or inline styles; no Tailwind/Chakra imports.
- Export a default component that renders the full page.
Output:
- Return ONLY the code for frontend/App.tsx (no Markdown, no commentary, no fences).`,
    apiImpl: (uiSpec: string) => `You are writing backend/main.go for a Go REST API that serves the React UI described below:
${uiSpec}
Requirements:
- Single file only (backend/main.go) containing package main, router setup, handlers, and in-memory storage.
- Handlers must support listing, creating, updating, deleting todos plus filters and stats expected by the UI.
- Use net/http + standard library only.
Output:
- Return ONLY the Go code for backend/main.go (no Markdown, no commentary, no fences).`,
    testGen: (apiCode: string) => `Generate unit/integration tests for this Go API:\n${apiCode}\nReturn runnable tests.`,
    review: (uiSpec: string, apiCode: string, testCode: string, revisions: string[]) => `Review the following artifacts for a Todo app.
- UI plan:
${uiSpec}
- API implementation:
${apiCode}
- Tests:
${testCode}
- Recent revision notes:
${revisions.join("\n") || "(no revisions recorded)"}

Identify blocking bugs, mismatches between layers, missing tests, and provide prioritized recommendations. Summarize overall readiness as PASS or FAIL.`
};
