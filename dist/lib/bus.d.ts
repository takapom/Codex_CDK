import { Codex, Thread } from "@openai/codex-sdk";
type CodexLike = Pick<Codex, "startThread">;
export declare class AgentBus {
    private codex;
    private threads;
    constructor(codex?: CodexLike);
    thread(id: string): Thread;
    ask(agentId: string, message: string): Promise<string>;
}
export {};
//# sourceMappingURL=bus.d.ts.map