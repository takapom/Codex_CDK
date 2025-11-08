import test from "node:test";
import assert from "node:assert/strict";
import { AgentBus } from "../src/lib/bus.js";
class MockThread {
    label;
    constructor(label) {
        this.label = label;
    }
    runs = [];
    responses = [];
    async run(message) {
        this.runs.push(message);
        if (this.responses.length > 0) {
            return this.responses.shift();
        }
        return `response:${message}`;
    }
}
class MockCodex {
    startThreadCalls = 0;
    threads = [];
    startThread() {
        this.startThreadCalls += 1;
        const thread = new MockThread(`thread-${this.startThreadCalls}`);
        this.threads.push(thread);
        return thread;
    }
}
test("thread caches Codex threads per agent id", () => {
    const codex = new MockCodex();
    const bus = new AgentBus(codex);
    const first = bus.thread("ui");
    const second = bus.thread("ui");
    const third = bus.thread("api");
    assert.strictEqual(first, second);
    assert.notStrictEqual(second, third);
    assert.equal(codex.startThreadCalls, 2);
});
test("ask runs the cached thread and JSON-encodes string output", async () => {
    const codex = new MockCodex();
    const bus = new AgentBus(codex);
    const thread = bus.thread("ui");
    const result = await bus.ask("ui", "Plan UI");
    assert.deepEqual(thread.runs, ["Plan UI"]);
    assert.equal(result, JSON.stringify("response:Plan UI"));
});
test("ask falls back to String() when no toString override is present", async () => {
    const codex = new MockCodex();
    const bus = new AgentBus(codex);
    const thread = bus.thread("api");
    const circular = {};
    circular.self = circular;
    thread.responses.push(circular);
    const result = await bus.ask("api", "Ping");
    assert.equal(result, "[object Object]");
});
test("ask prefers Codex finalResponse when available", async () => {
    const codex = new MockCodex();
    const bus = new AgentBus(codex);
    const thread = bus.thread("ui");
    thread.responses.push({ finalResponse: "LLM summary", tokens: 128 });
    const result = await bus.ask("ui", "Plan UI");
    assert.equal(result, "LLM summary");
});
test("ask JSON stringifies structured turn output when no finalResponse exists", async () => {
    const codex = new MockCodex();
    const bus = new AgentBus(codex);
    const thread = bus.thread("test");
    const structured = { data: ["a", { nested: true }] };
    thread.responses.push(structured);
    const result = await bus.ask("test", "Generate tests");
    assert.equal(result, JSON.stringify(structured, null, 2));
});
test("ask prefers the latest agent_message item over any fallbacks", async () => {
    const codex = new MockCodex();
    const bus = new AgentBus(codex);
    const thread = bus.thread("ui");
    thread.responses.push({
        items: [
            { type: "tool_output", text: "intermediate" },
            { type: "agent_message", text: "Final say" }
        ],
        finalResponse: "Should not use this"
    });
    const result = await bus.ask("ui", "Plan UI");
    assert.equal(result, "Final say");
});
//# sourceMappingURL=agentBus.test.js.map