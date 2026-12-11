import { describe, expect, it } from "vitest";
import {
  hasIntentChip,
  sanitizeRevisionNote,
  toggleIntentChip,
  validatePlanForm,
} from "@/plan/form";

describe("plan-form", () => {
  it("toggles quick intent chips cleanly without duplicating words", () => {
    const step1 = toggleIntentChip("", "Sarapan");
    expect(step1).toBe("Sarapan");
    expect(hasIntentChip(step1, "Sarapan")).toBe(true);

    const step2 = toggleIntentChip(step1, "Isi bensin");
    expect(step2).toBe("Sarapan, Isi bensin");

    const step3 = toggleIntentChip(step2, "Sarapan");
    expect(step3).toBe("Isi bensin");
  });

  it("validates required origin, locked destination, budget 1..60, and non-empty intent", () => {
    const base = {
      origin: { lat: -6.5971, lng: 106.806 },
      destination: { name: "Kampus IPB Dramaga", location: { lat: -6.554, lng: 106.726 } },
      detourBudgetMin: 20,
      intent: "Sarapan bubur",
    };
    expect(validatePlanForm(base).valid).toBe(true);
    expect(validatePlanForm({ ...base, destination: null }).valid).toBe(false);
    expect(validatePlanForm({ ...base, origin: null }).valid).toBe(false);
    expect(validatePlanForm({ ...base, detourBudgetMin: 0 }).valid).toBe(false);
    expect(validatePlanForm({ ...base, detourBudgetMin: 61 }).valid).toBe(false);
    expect(validatePlanForm({ ...base, intent: "   " }).valid).toBe(false);
  });

  it("trims and caps revision notes at 300 chars", () => {
    expect(sanitizeRevisionNote("   ")).toBeUndefined();
    expect(sanitizeRevisionNote("  ganti minimarket  ")).toBe("ganti minimarket");
    expect(sanitizeRevisionNote("x".repeat(350))?.length).toBe(300);
  });
});
