/**
 * Keyword-based stand-in for a real LLM. Used in development and mock demos when
 * no LLM API key is configured, driving the exact same tool pipeline as a real model.
 */
import type { PoiCategory } from "../providers/types.js";
import type { LlmClient, LlmMessage, LlmReply, ToolCall } from "./llm.js";

const KEYWORDS: [RegExp, PoiCategory][] = [
  [/sarapan|bubur|roti|breakfast|fast ?food|cepat saji/i, "fast_food"],
  [/makan|lunch|dinner|restoran|restaurant|nasi|lapar/i, "restaurant"],
  [/kopi|kafe|cafe|coffee|ngopi/i, "cafe"],
  [/bensin|bbm|spbu|pertamax|pertalite|fuel|\bgas\b/i, "fuel"],
  [/\batm\b|tunai|uang|cash/i, "atm"],
  [/apotek|obat|pharmacy|medicine/i, "pharmacy"],
  [/minimarket|indomaret|alfamart|kelontong|snack|convenience/i, "convenience"],
  [/charging|spklu|\bcas\b|ev\b/i, "charging_station"],
  [/toilet|\bwc\b|kamar kecil/i, "toilets"],
];

type Candidate = { id: string; name: string; category: string; distance_from_route_m: number | null; est_dwell_min: number };

type ParsedRequest = {
  intent: string;
  delayBudgetMin: number;
  revisionFeedback?: string;
  isReroute: boolean;
  remainingStops: { id: string; name: string; category: string }[];
};

function parseRequest(messages: LlmMessage[]): ParsedRequest {
  const u = messages.find((m) => m.role === "user");
  const raw = u && "content" in u ? u.content : "";
  const idx = raw.indexOf("{");
  if (idx >= 0) {
    try {
      const parsed = JSON.parse(raw.slice(idx)) as Record<string, unknown>;
      return {
        intent: typeof parsed.intent === "string" ? parsed.intent : "",
        delayBudgetMin: typeof parsed.delay_budget_min === "number" ? parsed.delay_budget_min : 20,
        revisionFeedback: typeof parsed.revision_feedback_from_user === "string" ? parsed.revision_feedback_from_user : undefined,
        isReroute: Boolean(parsed.is_reroute),
        remainingStops: Array.isArray(parsed.remaining_stops)
          ? (parsed.remaining_stops as { id: string; name: string; category: string }[])
          : [],
      };
    } catch {
      // Fallback below
    }
  }
  return { intent: raw, delayBudgetMin: 20, isReroute: false, remainingStops: [] };
}

function cleanNamedQuery(intent: string): string {
  return intent
    .replace(/\b(mampir|singgah|beli|ambil|cari|ke|di|untuk|lalu|dan|tolong|cariin)\b/gi, " ")
    .replace(/\s+/g, " ")
    .trim();
}

let seq = 0;
const tc = (name: string, args: Record<string, unknown>): LlmReply => {
  seq += 1;
  const call: ToolCall = { id: `h-${seq}`, name, arguments: args };
  return { toolCalls: [call] };
};

export class HeuristicLlm implements LlmClient {
  async complete(messages: LlmMessage[]): Promise<LlmReply> {
    const toolMsgs = messages.filter((m): m is Extract<LlmMessage, { role: "tool" }> => m.role === "tool");
    const called = (name: string) => toolMsgs.some((m) => m.name === name);

    if (!called("get_base_route")) return tc("get_base_route", {});
    if (!called("get_weather")) return tc("get_weather", {});

    const req = parseRequest(messages);
    const proposals = toolMsgs.filter((m) => m.name === "propose_plan").length;

    if (req.isReroute) {
      const chosen = req.remainingStops.slice(0, Math.max(0, req.remainingStops.length - proposals));
      const summary =
        chosen.length > 0
          ? `Rute ulang menuju tujuan terkunci via ${chosen.map((p) => p.name).join(", ")}.`
          : "Langsung menuju tujuan terkunci sesuai sisa batas waktu.";
      return tc("propose_plan", {
        stop_ids: chosen.map((p) => p.id),
        reasons: chosen.map((p) => `Singgahan tersisa (${p.category})`),
        summary,
      });
    }

    const combinedIntent = req.revisionFeedback ? `${req.intent} ${req.revisionFeedback}` : req.intent;
    let wanted = [...new Set(KEYWORDS.filter(([re]) => re.test(combinedIntent)).map(([, c]) => c))];

    // Audit Finding #10: when budget < 30 min, prefer fast_food (12 min) over restaurant (25 min).
    if (req.delayBudgetMin < 30 && wanted.includes("restaurant") && !wanted.includes("fast_food")) {
      wanted = wanted.map((c) => (c === "restaurant" ? "fast_food" : c));
    }
    wanted = wanted.slice(0, 3);

    const searched = new Set<string>();
    const byCategory = new Map<string, Candidate[]>();
    const allCandidates: Candidate[] = [];

    for (const m of toolMsgs) {
      if (m.name !== "search_places_along_route" && m.name !== "geocode_place") continue;
      const body = JSON.parse(m.content) as { places?: Candidate[] };
      for (const p of body.places ?? []) {
        searched.add(p.category);
        const list = byCategory.get(p.category) ?? [];
        list.push(p);
        byCategory.set(p.category, list);
        allCandidates.push(p);
      }
    }

    const searchedCalls = messages.flatMap((m) =>
      m.role === "assistant" ? (m.toolCalls ?? []).filter((t) => t.name === "search_places_along_route") : [],
    );

    if (wanted.length > 0) {
      for (const c of wanted) {
        const asked = searchedCalls.some((t) => t.arguments.category === c);
        if (!asked && !searched.has(c)) {
          return tc("search_places_along_route", { category: c, max_results: 5 });
        }
      }
    } else if (!called("geocode_place")) {
      const named = cleanNamedQuery(req.intent);
      if (named.length >= 2) {
        return tc("geocode_place", { query: named.slice(0, 80) });
      }
    }

    const preferSecond = Boolean(req.revisionFeedback && /ganti|lain/i.test(req.revisionFeedback));
    const maxDistM = req.revisionFeedback && /dekat|jauh/i.test(req.revisionFeedback) ? 250 : Infinity;

    const picks: Candidate[] = [];
    if (wanted.length > 0) {
      for (const list of byCategory.values()) {
        const filtered = list
          .filter((p) => (p.distance_from_route_m ?? 0) <= maxDistM)
          .sort((a, b) => (a.distance_from_route_m ?? 1e9) - (b.distance_from_route_m ?? 1e9));
        const pool = filtered.length > 0 ? filtered : list.sort((a, b) => (a.distance_from_route_m ?? 1e9) - (b.distance_from_route_m ?? 1e9));
        const pick = preferSecond && pool.length > 1 ? pool[1]! : pool[0];
        if (pick) picks.push(pick);
      }
    } else if (allCandidates.length > 0) {
      const sorted = [...allCandidates].sort((a, b) => (a.distance_from_route_m ?? 1e9) - (b.distance_from_route_m ?? 1e9));
      picks.push(preferSecond && sorted.length > 1 ? sorted[1]! : sorted[0]!);
    }

    picks.sort((a, b) => a.est_dwell_min - b.est_dwell_min);
    const chosen = picks.slice(0, Math.max(0, picks.length - proposals));
    const summary =
      chosen.length > 0
        ? `Mampir ${chosen.map((p) => p.name).join(", ")}, lalu lanjut ke tujuan.`
        : "Tidak ada singgahan yang muat dalam batas waktu. Langsung ke tujuan.";
    return tc("propose_plan", {
      stop_ids: chosen.map((p) => p.id),
      reasons: chosen.map((p) => `Paling dekat jalur (${p.distance_from_route_m ?? "?"} m)`),
      summary,
    });
  }
}
