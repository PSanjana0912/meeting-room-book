import { test, expect } from "@playwright/test";
import fs from "node:fs";
import path from "node:path";

const dir = path.resolve("e2e-tests");

test("every test title names the acceptance criterion it checks [R10.2]", async () => {
  const specs = fs
    .readdirSync(dir)
    .filter((f) => f.endsWith(".spec.ts") && f !== "criteria-tags.spec.ts");
  const titles: string[] = [];
  for (const file of specs) {
    const source = fs.readFileSync(path.join(dir, file), "utf8");
    for (const match of source.matchAll(/test\(\s*"([^"]+)"/g)) {
      titles.push(match[1]);
    }
  }
  expect(titles.length).toBeGreaterThan(0);
  const untagged = titles.filter((t) => !/\[R\d+\.\d+\]/.test(t));
  expect(untagged).toEqual([]);
});
