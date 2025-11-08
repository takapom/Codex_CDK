// src/main.ts
import { Codex } from "@openai/codex-sdk";
import * as fs from "fs";
import * as path from "path";
// ★ 追加：エージェントのインポート（NodeNext/ESM のため .js 拡張子を使用）
import { AgentBus } from "./lib/bus.js";
import { uiAgent } from "./agents/ui.js";
import { apiAgent } from "./agents/api.js";
import { testAgent } from "./agents/test.js";
const cwd = process.cwd();
const outDir = path.resolve("out");
const logFile = path.resolve("debug.log");
const log = (...args) => {
    const line = args.map(v => (typeof v === "string" ? v : JSON.stringify(v))).join(" ");
    console.log(line);
    try {
        fs.appendFileSync(logFile, line + "\n");
    }
    catch { }
};
// “必ず”テキスト化
const toText = (r) => {
    if (r == null)
        return "";
    if (typeof r === "string")
        return r;
    if (typeof r.finalResponse === "string" && r.finalResponse.trim())
        return r.finalResponse;
    if (Array.isArray(r.items)) {
        const last = r.items[r.items.length - 1];
        if (typeof last?.text === "string" && last.text.trim())
            return last.text;
        for (const it of r.items)
            if (typeof it?.text === "string" && it.text.trim())
                return it.text;
    }
    const c = r.text ?? r.output ?? r.content ?? r.message ?? r.result ?? r.response ??
        r.choices?.[0]?.message?.content ?? r.choices?.[0]?.text;
    if (typeof c === "string" && c.trim())
        return c;
    return String(r?.toString?.() ?? JSON.stringify(r));
};
async function withTimeout(p, ms = 30000) {
    return Promise.race([
        p,
        new Promise((_, rej) => setTimeout(() => rej(new Error(`Timeout after ${ms}ms`)), ms)),
    ]);
}
// 安全に書く（エラーも表示）
function safeWrite(file, data) {
    try {
        fs.writeFileSync(file, data);
        log("📝 wrote:", file, "(bytes:", Buffer.byteLength(data), ")");
    }
    catch (e) {
        log("❌ write failed:", file, e?.message || e);
    }
}
function listOutDir() {
    try {
        const files = fs.readdirSync(outDir);
        log("📂 out/ contents:", JSON.stringify(files));
    }
    catch (e) {
        log("❌ readdir out/ failed:", e?.message || e);
    }
}
async function main() {
    log("✅ start");
    log("📍 process.cwd():", cwd);
    log("📍 outDir(abs):", outDir);
    log("📍 debugLog(abs):", logFile);
    // out/ を先に確実に作る
    try {
        fs.mkdirSync(outDir, { recursive: true, mode: 0o755 });
        log("📁 ensured out/ dir");
    }
    catch (e) {
        log("❌ mkdir out/ failed:", e?.message || e);
    }
    // 書き込みテスト（Codex 関係なく）
    safeWrite(path.join(outDir, "fs_sanity.txt"), "hello");
    // Codex 疎通
    const codex = new Codex();
    const thread = codex.startThread();
    const bus = new AgentBus();
    const product = "Todo App";
    const ui = await uiAgent(bus, product);
    const api = await apiAgent(bus, ui);
    const test = await testAgent(bus, api);
    fs.writeFileSync(path.join(outDir, "ui.md"), ui);
    fs.writeFileSync(path.join(outDir, "api.go"), api);
    fs.writeFileSync(path.join(outDir, "test.md"), test);
    log("✅ multi-agent output generated: ui.md, api.go, test.md");
    log("📨 ping Codex…");
    const pongRes = await withTimeout(thread.run("Return exactly: PONG"));
    const pongText = toText(pongRes);
    log("✅ pong:", pongText);
    safeWrite(path.join(outDir, "pong.txt"), pongText);
    safeWrite(path.join(outDir, "pong.json"), JSON.stringify(pongRes, null, 2));
    // コード生成
    log("🛠️ code-gen…");
    const codeRes = await withTimeout(thread.run("Write a minimal Python function add(a,b) that returns a+b. Only code."));
    const codeText = toText(codeRes);
    safeWrite(path.join(outDir, "add.py"), codeText);
    safeWrite(path.join(outDir, "add.json"), JSON.stringify(codeRes, null, 2));
    listOutDir();
    log("🎉 done");
}
main().catch(e => {
    log("🔥 fatal:", e?.stack || e);
});
//# sourceMappingURL=main.js.map