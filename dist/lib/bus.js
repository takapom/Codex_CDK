// メッセージ中継
import { Codex, Thread } from "@openai/codex-sdk";
export class AgentBus {
    codex;
    threads = new Map();
    constructor(codex) {
        this.codex = codex ?? new Codex();
    }
    thread(id) {
        if (!this.threads.has(id))
            this.threads.set(id, this.codex.startThread());
        return this.threads.get(id);
    }
    async ask(agentId, message) {
        const turn = await this.thread(agentId).run(message);
        // Prefer the last agent_message item if present.
        const lastAgentMessage = [...(turn?.items ?? [])].reverse().find((item) => item?.type === "agent_message");
        if (lastAgentMessage?.text) {
            return lastAgentMessage.text;
        }
        if (typeof turn?.finalResponse === "string")
            return turn.finalResponse;
        if (turn?.finalResponse) {
            try {
                return JSON.stringify(turn.finalResponse, null, 2);
            }
            catch {
                return String(turn.finalResponse);
            }
        }
        try {
            return JSON.stringify(turn, null, 2);
        }
        catch {
            return String(turn);
        }
    }
}
//# sourceMappingURL=bus.js.map