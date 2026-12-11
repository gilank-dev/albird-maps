import type { LatLng, Mode } from "@/api/types";

export const BUDGET_OPTIONS = [10, 15, 20, 30, 45] as const;
export const DEFAULT_BUDGET_MIN = 20;

export const MODE_OPTIONS: readonly { value: Mode; label: string; note?: string }[] = [
  {
    value: "driving-car",
    label: "Motor / Mobil",
    note: "Motor memakai profil jalan kendaraan bermotor standar.",
  },
  { value: "cycling-regular", label: "Sepeda" },
  { value: "foot-walking", label: "Jalan Kaki" },
];

export const INTENT_CHIPS = ["Sarapan", "Isi bensin", "ATM", "Apotek", "Ngopi"] as const;

export const QUICK_DESTINATIONS = [
  "Kampus IPB Dramaga",
  "Stasiun Bogor",
  "Kebun Raya Bogor",
] as const;

export const QUICK_REVISION_CHIPS = [
  "Ganti tempat makan",
  "Kurangi jadi 1 singgahan",
  "Cari yang lebih dekat jalur",
  "Ganti kafe ke minimarket",
] as const;

export function hasIntentChip(intent: string, chip: string): boolean {
  const escaped = chip.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return new RegExp(`(?:^|[,;\\s])${escaped}(?:$|[,;\\s])`, "i").test(intent);
}

/** Adds or removes a quick chip phrase cleanly inside the free-text intent input. */
export function toggleIntentChip(currentIntent: string, chip: string): string {
  const trimmed = currentIntent.trim();
  if (!trimmed) return chip;

  if (hasIntentChip(trimmed, chip)) {
    const escaped = chip.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const cleaned = trimmed
      .replace(new RegExp(`(^|,\\s*)${escaped}(?=\\s*,|$)`, "ig"), "")
      .replace(/\s*,\s*,\s*/g, ", ")
      .replace(/^[,\s]+|[,\s]+$/g, "");
    return cleaned;
  }

  return `${trimmed}, ${chip}`;
}

export type PlanFormValidation = {
  valid: boolean;
  reason?: string;
};

export function validatePlanForm(input: {
  origin: LatLng | null;
  destination: { name: string; location: LatLng } | null;
  detourBudgetMin: number;
  intent: string;
}): PlanFormValidation {
  if (!input.origin) {
    return { valid: false, reason: "Pilih titik asal terlebih dahulu." };
  }
  if (!input.destination || !input.destination.name.trim()) {
    return { valid: false, reason: "Pilih dan kunci tujuan akhir terlebih dahulu." };
  }
  if (!Number.isFinite(input.detourBudgetMin) || input.detourBudgetMin < 1 || input.detourBudgetMin > 60) {
    return { valid: false, reason: "Anggaran keterlambatan harus antara 1 sampai 60 menit." };
  }
  const intent = input.intent.trim();
  if (intent.length === 0) {
    return { valid: false, reason: "Tuliskan kebutuhan singgah atau ketuk salah satu contoh." };
  }
  if (intent.length > 500) {
    return { valid: false, reason: "Teks niat singgah maksimal 500 karakter." };
  }
  return { valid: true };
}

export function sanitizeRevisionNote(note: string): string | undefined {
  const trimmed = note.trim();
  if (!trimmed) return undefined;
  return trimmed.slice(0, 300);
}
