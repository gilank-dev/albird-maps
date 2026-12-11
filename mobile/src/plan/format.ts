import type { AuditEntry, Plan } from "@/api/types";

const CATEGORY_LABELS: Record<string, string> = {
  restaurant: "Restoran",
  cafe: "Kafe",
  fast_food: "Makanan Cepat Saji",
  fuel: "SPBU",
  atm: "ATM",
  pharmacy: "Apotek",
  convenience: "Minimarket",
  charging_station: "SPKLU",
  toilets: "Toilet Umum",
  place: "Lokasi",
};

export function formatCategoryLabel(category: string): string {
  return CATEGORY_LABELS[category] ?? category;
}

export function formatMinutes(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds <= 0) return "0 mnt";
  if (seconds < 30) return "< 1 mnt";
  return `${Math.round(seconds / 60)} mnt`;
}

export function formatDistance(meters: number): string {
  if (!Number.isFinite(meters) || meters <= 0) return "0 m";
  const roundedM = Math.round(meters);
  if (roundedM < 1000) return `${roundedM} m`;
  const km = (roundedM / 1000).toFixed(1).replace(".", ",");
  return `${km} km`;
}

export type BudgetMeterModel = {
  budgetMin: number;
  delayMin: number;
  routeDeltaMin: number;
  dwellMin: number;
  remainingMin: number;
  routePct: number;
  dwellPct: number;
  remainingPct: number;
  isOverBudget: boolean;
};

/**
 * Computes consistent segmented bar values for Meteran Budget (TASK 12 & DESIGN.md).
 * routeDeltaMin + dwellMin + remainingMin always reconcile cleanly with budgetMin.
 */
export function computeBudgetMeter(plan: Plan): BudgetMeterModel {
  const budgetMin = Math.max(1, Math.round(plan.detourBudgetS / 60));
  const dwellS = plan.stops.reduce((sum, s) => sum + s.dwellS, 0);
  const dwellMin = Math.round(dwellS / 60);
  const delayMin = Math.round(plan.delayS / 60);
  const routeDeltaMin = Math.max(0, delayMin - dwellMin);
  const remainingMin = Math.max(0, budgetMin - delayMin);
  const isOverBudget = plan.delayS > plan.detourBudgetS;

  const totalScale = Math.max(budgetMin, delayMin, 1);
  const routePct = Math.min(100, Math.round((routeDeltaMin / totalScale) * 100));
  const dwellPct = Math.min(100 - routePct, Math.round((dwellMin / totalScale) * 100));
  const remainingPct = Math.max(0, 100 - routePct - dwellPct);

  return {
    budgetMin,
    delayMin,
    routeDeltaMin,
    dwellMin,
    remainingMin,
    routePct,
    dwellPct,
    remainingPct,
    isOverBudget,
  };
}

/**
 * Extracts a feasible suggested budget (multiple of 5, max 60) from OVER_BUDGET guard entries
 * when the current server does not yet attach suggestedBudgetMin directly.
 */
export function extractSuggestedBudgetMin(
  audit: AuditEntry[],
  currentBudgetMin: number,
): number | null {
  let minRequired: number | null = null;
  for (const entry of audit) {
    if (entry.kind !== "guard" || entry.ok !== false) continue;
    if (!entry.text.includes("OVER_BUDGET") && !entry.text.includes("Tambahan")) continue;
    const match = /Tambahan\s+(\d+)\s+mnt/i.exec(entry.text);
    if (!match?.[1]) continue;
    const needed = Number(match[1]);
    if (Number.isFinite(needed) && (minRequired === null || needed < minRequired)) {
      minRequired = needed;
    }
  }
  if (minRequired === null) return null;
  const rounded = Math.ceil(minRequired / 5) * 5;
  if (rounded <= currentBudgetMin || rounded > 60) return null;
  return rounded;
}
