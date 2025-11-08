export async function uiAgent(bus, product) {
    return bus.ask("ui", `あなたはUI設計のエキスパートです。「${product}」のReact画面構成をMarkdownで短く。コード例も少し。`);
}
//# sourceMappingURL=ui.js.map