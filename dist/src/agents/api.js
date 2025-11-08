export async function apiAgent(bus, uiSpec) {
    return bus.ask("api", `以下のUI仕様に基づくGoのREST API実装を出力。コードのみ。
UI:
${uiSpec}`);
}
//# sourceMappingURL=api.js.map