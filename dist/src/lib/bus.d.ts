export declare class AgentBus {
    private codex;
    private threads;
    thread(id: string): import("@openai/codex-sdk").Thread;
    ask(agentId: string, prompt: string): Promise<any>;
}
//# sourceMappingURL=bus.d.ts.map