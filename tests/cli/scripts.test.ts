import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const packageJson = JSON.parse(
  readFileSync(new URL("../../package.json", import.meta.url), "utf8"),
) as { scripts?: Record<string, string> };

describe("CLI seam scripts", () => {
  it("defines the required npm scripts", () => {
    expect(packageJson.scripts).toMatchObject({
      dev: "vite",
      build: "npm run typecheck && vite build",
      preview: "vite preview",
      test: "vitest run",
      lint: "eslint .",
      format: "prettier --write .",
    });
  });
});
