import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

describe("sync-types", () => {
  it("keeps mobile/src/api/types.ts identical to server/src/domain/types.ts", () => {
    const mobileTypesPath = path.resolve(__dirname, "..", "src", "api", "types.ts");
    const serverTypesPath = path.resolve(__dirname, "..", "..", "server", "src", "domain", "types.ts");

    const mobileRaw = fs.readFileSync(mobileTypesPath, "utf8").replace(/\r\n/g, "\n");
    const serverRaw = fs.readFileSync(serverTypesPath, "utf8").replace(/\r\n/g, "\n");

    const firstNewline = mobileRaw.indexOf("\n");
    expect(firstNewline).toBeGreaterThan(0);
    const mobileBody = mobileRaw.slice(firstNewline + 1);

    expect(mobileBody).toBe(serverRaw);
  });
});
