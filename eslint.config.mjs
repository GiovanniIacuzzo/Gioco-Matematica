import { defineConfig } from "eslint/config";
import tseslint from "typescript-eslint";

export default defineConfig({ ignores: ["src/ui/vendor/**"] }, {
  files: ["src/**/*.ts", "vite.config.ts"],
  extends: tseslint.configs.recommended
});
