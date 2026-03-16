import { defineConfig } from "vitest/config";
import path from "path";

/**
 * Configuração do Vitest
 * Opcional - para executar testes em __tests__/ com suporte completo
 * 
 * Use: npm run test:unit
 * 
 * Se vitest não estiver instalado, use: npm test (test-runner.mjs)
 */
export default defineConfig({
  test: {
    globals: true,
    environment: "node",
    include: ["__tests__/**/*.test.{ts,tsx}"],
    exclude: ["node_modules", "dist", ".next"],
  },
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
});
