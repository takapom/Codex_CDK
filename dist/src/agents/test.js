export async function testAgent(bus, apiCode) {
    return bus.ask("test", `次のGoコードの単体テストを出力。コードのみ。
${apiCode}`);
}
//# sourceMappingURL=test.js.map