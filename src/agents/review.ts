// src/agents/review.ts
import { AgentBus } from "../lib/bus.js";
import { sys, tasks } from "../lib/prompts.js";

export interface ReviewArtifacts {
    ui: string;
    api: string;
    test: string;
    revisions: string[];
}

export async function reviewAgent(bus: AgentBus, artifacts: ReviewArtifacts) {
    const { ui, api, test, revisions } = artifacts;
    await bus.ask("review", sys.review);
    return bus.ask("review", tasks.review(ui, api, test, revisions));
}
