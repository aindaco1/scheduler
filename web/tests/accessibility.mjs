import { createRequire } from "node:module";
import { axeViolations } from "@dustwave/test-core/rendering";

const scriptPath = createRequire(import.meta.url).resolve(
  "axe-core/axe.min.js",
);
const tags = ["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"];

export function auditPage(page, { allRules = false } = {}) {
  return axeViolations(page, { scriptPath, tags: allRules ? undefined : tags });
}
