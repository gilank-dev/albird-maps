import { describe, expect, it } from "vitest";
import type { AuditEntry } from "@/api/types";
import { formatElapsedMs, mapAuditEntry, mergeAuditEntries } from "@/plan/audit";

describe("audit-format", () => {
  it("formats elapsed MM:SS cleanly", () => {
    expect(formatElapsedMs(0)).toBe("00:00");
    expect(formatElapsedMs(65_000)).toBe("01:05");
  });

  it("maps all audit kinds and highlights OVER_BUDGET guard rejection", () => {
    const baseT = 1_000_000;
    const toolEntry: AuditEntry = {
      t: baseT + 1_200,
      kind: "tool_call",
      name: "get_base_route",
      text: "get_base_route({})",
    };
    const mappedTool = mapAuditEntry(toolEntry, baseT);
    expect(mappedTool.offsetLabel).toBe("00:01.2");
    expect(mappedTool.title).toBe("Menghitung rute dasar");
    expect(mappedTool.isGuardRejection).toBe(false);

    const guardReject: AuditEntry = {
      t: baseT + 4_500,
      kind: "guard",
      name: "propose_plan",
      ok: false,
      text: "OVER_BUDGET: Tambahan 29 mnt melebihi batas 20 mnt.",
    };
    const mappedGuard = mapAuditEntry(guardReject, baseT);
    expect(mappedGuard.title).toBe("Ditolak oleh guard");
    expect(mappedGuard.tone).toBe("danger");
    expect(mappedGuard.isGuardRejection).toBe(true);
  });

  it("merges both full-list polling and incremental ?since= responses", () => {
    const a: AuditEntry = { t: 100, kind: "intent", text: "A" };
    const b: AuditEntry = { t: 200, kind: "tool_call", text: "B" };
    const c: AuditEntry = { t: 300, kind: "gate", ok: true, text: "C" };

    expect(mergeAuditEntries([a], [a, b])).toEqual([a, b]);
    expect(mergeAuditEntries([a, b], [c], 3)).toEqual([a, b, c]);
    expect(mergeAuditEntries([a, b], [], 2)).toEqual([a, b]);
  });
});
