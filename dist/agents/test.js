// src/agents/test.ts
import { AgentBus } from "../lib/bus.js";
import { sys, tasks } from "../lib/prompts.js";
export async function testAgent(bus, apiCode) {
    await bus.ask("test", sys.test);
    return bus.ask("test", tasks.testGen(apiCode));
}
//# sourceMappingURL=test.js.map