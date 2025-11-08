// 各エージェント(役割と一言目の固定)
import { AgentBus } from "../lib/bus.js";
import { sys, tasks } from "../lib/prompts.js";
export async function uiAgent(bus, product) {
    await bus.ask("ui", sys.ui); // 役割を最初に“思い出させる”
    return bus.ask("ui", tasks.uiPlan(product)); // 実タスク
}
//# sourceMappingURL=ui.js.map