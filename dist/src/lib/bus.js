import { Codex } from "@openai/codex-sdk";
export class AgentBus {
    codex = new Codex();
    threads = new Map();
    thread(id) {
        if (!this.threads.has(id))
            this.threads.set(id, this.codex.startThread());
        return this.threads.get(id);
    }
    async ask(agentId, prompt) {
        const res = await this.thread(agentId).run(prompt);
        return res.finalResponse ?? res.text ?? String(res);
    }
}
//# sourceMappingURL=bus.js.map