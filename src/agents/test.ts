import type { AgentBus } from "../lib/bus.ts";
export async function testAgent(bus: AgentBus, apiCode: string) {
    return bus.ask("test",
        `次のGoコードの単体テストを出力。コードのみ。
${apiCode}`);
}
