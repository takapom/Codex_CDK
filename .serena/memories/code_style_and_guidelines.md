# Code Style & Guidelines
- Use modern TypeScript with `module`/`moduleResolution` set to `nodenext`, `target` `esnext`, and `strict` options (no implicit anys, prefer explicit async/await flows).
- Keep files as ES modules with explicit `.js` extensions in import paths; maintain double-quoted strings to match existing style and keep comments succinct (Japanese comments already present for context).
- When adding agents or utilities, follow the pattern of exporting `async` functions that: (1) call `bus.ask(<channel>, sys.<role>)` once to remind the role, then (2) immediately run the actual task prompt from `tasks`.
- Centralize prompt text in `src/lib/prompts.ts` to keep role definitions consistent; avoid hard-coding prompts elsewhere.
- `AgentBus` should remain the single integration point with `@openai/codex-sdk`; reuse `bus.thread(id)` per agent to preserve conversational history instead of creating new Codex instances.