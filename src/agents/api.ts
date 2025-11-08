import type { AgentBus } from "../lib/bus.ts";
export async function apiAgent(bus: AgentBus, uiSpec: string) {
    return bus.ask("api",
        `以下のUI仕様に基づくGoのREST API実装を出力。コードのみ。
UI:
${uiSpec}`);
}
