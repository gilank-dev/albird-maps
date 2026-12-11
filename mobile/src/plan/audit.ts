import type { AuditEntry, AuditKind } from "@/api/types";

const TOOL_TITLES: Record<string, string> = {
  get_base_route: "Menghitung rute dasar",
  get_weather: "Memeriksa cuaca koridor",
  search_places_along_route: "Mencari tempat di sepanjang jalur",
  geocode_place: "Mencari lokasi spesifik",
  evaluate_detour: "Menghitung tambahan waktu",
  propose_plan: "Memvalidasi usulan rencana",
};

const KIND_LABELS: Record<AuditKind, string> = {
  intent: "intent",
  tool_call: "tool_call",
  tool_result: "tool_result",
  guard: "guard",
  agent: "agent",
  gate: "gate",
};

export type MappedAuditEntry = {
  offsetLabel: string;
  kindLabel: string;
  title: string;
  detail: string;
  tone: "neutral" | "success" | "danger";
  isGuardRejection: boolean;
};

/** Formats elapsed planning milliseconds as MM:SS. */
export function formatElapsedMs(ms: number): string {
  const totalSec = Math.max(0, Math.floor(ms / 1000));
  const m = Math.floor(totalSec / 60);
  const s = totalSec % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

/** Formats an audit entry offset relative to the first entry as MM:SS.d. */
export function formatAuditOffset(entryT: number, baseT: number): string {
  const deltaMs = Math.max(0, entryT - baseT);
  const totalTenths = Math.floor(deltaMs / 100);
  const tenths = totalTenths % 10;
  const totalSec = Math.floor(totalTenths / 10);
  const m = Math.floor(totalSec / 60);
  const s = totalSec % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}.${tenths}`;
}

export function mapAuditEntry(entry: AuditEntry, baseT: number): MappedAuditEntry {
  const offsetLabel = formatAuditOffset(entry.t, baseT);
  const kindLabel = KIND_LABELS[entry.kind];
  const isGuardRejection = entry.kind === "guard" && entry.ok === false;

  let title = "Langkah agen";
  if (entry.kind === "intent") {
    title = "Niat perjalanan diterima";
  } else if (entry.kind === "tool_call") {
    title = entry.name ? (TOOL_TITLES[entry.name] ?? entry.name) : "Memanggil tool";
  } else if (entry.kind === "tool_result") {
    title = entry.name ? `Hasil ${entry.name}` : "Hasil tool";
  } else if (entry.kind === "guard") {
    title = entry.ok === false ? "Ditolak oleh guard" : "Lolos validasi guard";
  } else if (entry.kind === "agent") {
    title = "Catatan agen";
  } else if (entry.kind === "gate") {
    title = entry.ok === false ? "Proses berhenti" : "Menunggu persetujuan kamu";
  }

  const tone: MappedAuditEntry["tone"] =
    entry.ok === false ? "danger" : entry.ok === true ? "success" : "neutral";

  return {
    offsetLabel,
    kindLabel,
    title,
    detail: entry.text,
    tone,
    isGuardRejection,
  };
}

/**
 * Merges incoming audit entries from either incremental (?since=) or full-list polling.
 */
export function mergeAuditEntries(
  prev: AuditEntry[],
  incoming: AuditEntry[],
  auditTotal?: number,
): AuditEntry[] {
  if (typeof auditTotal === "number") {
    if (incoming.length === 0) return prev;
    // If server returned only the delta (incoming.length < auditTotal), append to prev.
    if (prev.length > 0 && incoming.length <= auditTotal - prev.length) {
      return [...prev, ...incoming];
    }
    return incoming;
  }
  if (incoming.length >= prev.length) {
    return incoming;
  }
  return prev;
}
