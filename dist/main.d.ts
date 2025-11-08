import { AgentBus } from "./lib/bus.js";
export interface OrchestrationResult {
    ui: string;
    api: string;
    test: string;
    revisions: string[];
}
export declare function orchestrate(bus: AgentBus, product: string, rounds?: number, log?: (...args: unknown[]) => void): Promise<OrchestrationResult>;
export declare function isMainEntry(meta: ImportMeta): boolean;
//# sourceMappingURL=main.d.ts.map