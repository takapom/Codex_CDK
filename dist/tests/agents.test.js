import test from "node:test";
import assert from "node:assert/strict";
import { uiAgent } from "../src/agents/ui.js";
import { apiAgent } from "../src/agents/api.js";
import { testAgent } from "../src/agents/test.js";
import { sys, tasks } from "../src/lib/prompts.js";
class BusDouble {
    responses;
    calls = [];
    constructor(responses) {
        this.responses = responses;
    }
    async ask(agent, message) {
        this.calls.push({ agent, message });
        return this.responses[this.calls.length - 1] ?? "";
    }
}
test("uiAgent primes the role then requests a UI plan", async () => {
    const bus = new BusDouble(["ok", "ui plan"]);
    const result = await uiAgent(bus, "Todo App");
    assert.equal(result, "ui plan");
    assert.deepEqual(bus.calls, [
        { agent: "ui", message: sys.ui },
        { agent: "ui", message: tasks.uiPlan("Todo App") }
    ]);
});
test("apiAgent shares the UI spec and returns the generated API code", async () => {
    const bus = new BusDouble(["primed", "api code"]);
    const uiSpec = "Component tree";
    const result = await apiAgent(bus, uiSpec);
    assert.equal(result, "api code");
    assert.deepEqual(bus.calls, [
        { agent: "api", message: sys.api },
        { agent: "api", message: tasks.apiImpl(uiSpec) }
    ]);
});
test("testAgent primes the test engineer and returns runnable tests", async () => {
    const bus = new BusDouble(["primed", "tests"]);
    const apiCode = "package main";
    const result = await testAgent(bus, apiCode);
    assert.equal(result, "tests");
    assert.deepEqual(bus.calls, [
        { agent: "test", message: sys.test },
        { agent: "test", message: tasks.testGen(apiCode) }
    ]);
});
//# sourceMappingURL=agents.test.js.map