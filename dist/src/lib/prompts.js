// プロンプト(役割固定)
export const sys = {
    ui: `You are a senior frontend architect. Output concise plans and component/File trees.`,
    api: `You are a senior backend engineer in Go. Return compilable code blocks with file paths.`,
    test: `You are a test engineer. Produce runnable test code and coverage advice.`
};
export const tasks = {
    uiPlan: (product) => `Design a React UI for "${product}". Include component tree, props, and state.`,
    apiImpl: (uiSpec) => `Implement REST API in Go based on this UI spec:\n${uiSpec}\nReturn files with paths.`,
    testGen: (apiCode) => `Generate unit/integration tests for this Go API:\n${apiCode}\nReturn runnable tests.`
};
//# sourceMappingURL=prompts.js.map