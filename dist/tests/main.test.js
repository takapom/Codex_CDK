import test from "node:test";
import assert from "node:assert/strict";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { isMainEntry, orchestrate } from "../src/main.js";
import { sys, tasks } from "../src/lib/prompts.js";
class ScriptedBus {
    responses;
    calls = [];
    constructor(responses) {
        this.responses = responses;
    }
    async ask(agent, message) {
        this.calls.push({ agent, message });
        const next = this.responses.shift();
        if (typeof next === "undefined") {
            throw new Error("No scripted response available");
        }
        return next;
    }
}
test("orchestrate sequences the agent pipeline and review rounds", async () => {
    const responses = [
        "primed-ui",
        "UI SPEC",
        "primed-api",
        "API CODE",
        "primed-test",
        "TESTS",
        "API REVIEW 1",
        "UI REV 1",
        "API REVIEW 2",
        "UI REV 2"
    ];
    const bus = new ScriptedBus(responses);
    const log = () => { };
    const result = await orchestrate(bus, "Todo App", 2, log);
    assert.deepEqual(result, {
        ui: "UI SPEC",
        api: "API CODE",
        test: "TESTS",
        revisions: ["UI REV 1", "UI REV 2"]
    });
    assert.deepEqual(bus.calls, [
        { agent: "ui", message: sys.ui },
        { agent: "ui", message: tasks.uiPlan("Todo App") },
        { agent: "api", message: sys.api },
        { agent: "api", message: tasks.apiImpl("UI SPEC") },
        { agent: "test", message: sys.test },
        { agent: "test", message: tasks.testGen("API CODE") },
        { agent: "api", message: "Review this UI and suggest API changes:\nUI SPEC" },
        { agent: "ui", message: "Backend suggested:\nAPI REVIEW 1\nRevise UI if needed." },
        { agent: "api", message: "Review this UI and suggest API changes:\nUI SPEC" },
        { agent: "ui", message: "Backend suggested:\nAPI REVIEW 2\nRevise UI if needed." }
    ]);
});
test("orchestrate logs each artifact section and revision via the supplied logger", async () => {
    const responses = [
        "primed-ui",
        "UI SPEC",
        "primed-api",
        "API CODE",
        "primed-test",
        "TESTS",
        "API REVIEW",
        "UI REV"
    ];
    const bus = new ScriptedBus(responses);
    const logCalls = [];
    const log = (...args) => logCalls.push(args);
    await orchestrate(bus, "Todo App", 1, log);
    assert.deepEqual(logCalls, [
        ["\n=== UI PLAN ===\n", "UI SPEC"],
        ["\n=== API CODE ===\n", "API CODE"],
        ["\n=== TESTS ===\n", "TESTS"],
        ["\n--- Round 1 UI Revision ---\n", "UI REV"]
    ]);
});
test("orchestrate skips review rounds when rounds is zero", async () => {
    const responses = [
        "primed-ui",
        "UI SPEC",
        "primed-api",
        "API CODE",
        "primed-test",
        "TESTS"
    ];
    const bus = new ScriptedBus(responses);
    const result = await orchestrate(bus, "Todo App", 0, () => { });
    assert.deepEqual(result, {
        ui: "UI SPEC",
        api: "API CODE",
        test: "TESTS",
        revisions: []
    });
    assert.equal(bus.calls.filter((call) => call.message.startsWith("Review this UI")).length, 0);
    assert.equal(bus.calls.filter((call) => call.message.startsWith("Backend suggested")).length, 0);
});
test("isMainEntry returns true when the ImportMeta url matches process argv entry", () => {
    const originalArgv = [...process.argv];
    const entryPath = join(process.cwd(), "bin", "entry.js");
    process.argv[1] = entryPath;
    try {
        const fakeMeta = { url: pathToFileURL(entryPath).href };
        assert.equal(isMainEntry(fakeMeta), true);
    }
    finally {
        process.argv.splice(0, process.argv.length, ...originalArgv);
    }
});
test("isMainEntry returns false when argv path differs from ImportMeta url", () => {
    const originalArgv = [...process.argv];
    process.argv[1] = join(process.cwd(), "bin", "entry.js");
    try {
        const mismatchPath = join(process.cwd(), "scripts", "alt-entry.js");
        const fakeMeta = { url: pathToFileURL(mismatchPath).href };
        assert.equal(isMainEntry(fakeMeta), false);
    }
    finally {
        process.argv.splice(0, process.argv.length, ...originalArgv);
    }
});
test("isMainEntry returns false when process argv entry is missing", () => {
    const originalArgv = [...process.argv];
    process.argv[1] = "";
    try {
        const fakeMeta = {
            url: pathToFileURL(join(process.cwd(), "bin", "entry.js")).href
        };
        assert.equal(isMainEntry(fakeMeta), false);
    }
    finally {
        process.argv.splice(0, process.argv.length, ...originalArgv);
    }
});
//# sourceMappingURL=main.test.js.map