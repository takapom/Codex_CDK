import { Codex } from "@openai/codex-sdk";
export class AgentBus {
    private codex = new Codex();
    private threads = new Map<string, ReturnType<Codex["startThread"]>>();
    thread(id: string) {
        if (!this.threads.has(id)) this.threads.set(id, this.codex.startThread());
        return this.threads.get(id)!;
    }
    async ask(agentId: string, prompt: string) {
        const res = await this.thread(agentId).run(prompt);
        return (res as any).finalResponse ?? (res as any).text ?? String(res);
    }
}
