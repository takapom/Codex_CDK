# Orkestretion Overview
- Purpose: Orchestrates multiple Codex-powered agents (UI, API, Test) to co-design a Todo app workflow; main script seeds role prompts, chains outputs, and iterates to refine specs.
- Tech stack: Node.js + TypeScript (ESM, strict mode) running on macOS; relies on `@openai/codex-sdk` for thread-based LLM calls and `ts-node` for development.
- Structure: `src/main.ts` wires agents, prints artifacts, and runs a short refinement loop. `src/lib/` holds shared utilities—`bus.ts` (AgentBus wrapper around Codex threads) and `prompts.ts` (system/task prompt templates). `src/agents/` defines `ui.ts`, `api.ts`, `test.ts`, each priming its role and delegating to the shared bus.
- Current gaps: `src/lib/store.ts` is empty, there are no explicit tests or linting scripts, and everything runs via direct CLI execution.
- External context: Comments mix English and Japanese; conversation-style iteration is core to the orchestration design.