// src/main.ts
import { pathToFileURL } from "node:url";
import { AgentBus } from "./lib/bus.js";
import { uiAgent } from "./agents/ui.js";
import { apiAgent } from "./agents/api.js";
import { testAgent } from "./agents/test.js";
export async function orchestrate(bus, product, rounds = 2, log = console.log) {
    const ui = await uiAgent(bus, product);
    const api = await apiAgent(bus, ui);
    const test = await testAgent(bus, api);
    log("\n=== UI PLAN ===\n", ui);
    log("\n=== API CODE ===\n", api);
    log("\n=== TESTS ===\n", test);
    const revisions = [];
    for (let i = 1; i <= rounds; i++) {
        const apiReview = await bus.ask("api", `Review this UI and suggest API changes:\n${ui}`);
        const uiRevision = await bus.ask("ui", `Backend suggested:\n${apiReview}\nRevise UI if needed.`);
        log(`\n--- Round ${i} UI Revision ---\n`, uiRevision);
        revisions.push(uiRevision);
    }
    return { ui, api, test, revisions };
}
async function main() {
    const bus = new AgentBus();
    const product = "Todo App";
    await orchestrate(bus, product);
}
export function isMainEntry(meta) {
    const entry = process.argv[1];
    if (!entry)
        return false;
    return meta.url === pathToFileURL(entry).href;
}
if (isMainEntry(import.meta)) {
    main().catch(console.error);
    console.log("✅ Codex Orchestration started successfully");
}
//# sourceMappingURL=main.js.map