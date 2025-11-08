import type { AgentBus } from "../lib/bus.ts";
export async function uiAgent(bus: AgentBus, product: string) {
    return bus.ask("ui",
        `あなたはUI設計のエキスパートです。「${product}」のReact画面構成をMarkdownで短く。コード例も少し。`);
}
