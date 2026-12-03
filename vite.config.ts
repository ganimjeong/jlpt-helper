import { defineConfig, type Plugin } from "vitest/config";
import react from "@vitejs/plugin-react";
import { decks } from "./src/data/decks";

// 다른 앱(헬퍼 버전2 등)에서 단어장을 그대로 불러갈 수 있게
// 빌드 결과에 data/decks.json을 함께 내보낸다.
function exportDecksJson(): Plugin {
  const body = () =>
    JSON.stringify({ generatedAt: new Date().toISOString(), decks }, null, 2);
  return {
    name: "export-decks-json",
    configureServer(server) {
      server.middlewares.use("/data/decks.json", (_req, res) => {
        res.setHeader("Content-Type", "application/json; charset=utf-8");
        res.end(body());
      });
    },
    generateBundle() {
      this.emitFile({ type: "asset", fileName: "data/decks.json", source: body() });
    }
  };
}

export default defineConfig(({ mode }) => ({
  base: mode === "github-pages" ? "/jlpt-helper/" : "/",
  plugins: [react(), exportDecksJson()],
  test: {
    environment: "node",
    globals: true
  }
}));
