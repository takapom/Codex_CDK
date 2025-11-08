// src/agents/api.ts
import { AgentBus } from "../lib/bus.js";
import { sys, tasks } from "../lib/prompts.js";
export async function apiAgent(bus, uiSpec) {
    await bus.ask("api", sys.api);
    return bus.ask("api", tasks.apiImpl(uiSpec));
}
//# sourceMappingURL=api.js.map