/**
 * Keyword-based stand-in for a real LLM. Used only in development and mock demos
 * when no LLM is configured, so the app can be built and tested end to end.
 * It talks to the server through the exact same tool interface as a real model.
 */
import type { PoiCategory } from "../providers/types.js";
import type { LlmClient, LlmMessage, LlmReply, ToolCall } from "./llm.js";

const KEYWORDS: [RegExp, PoiCategory][] = [
  [/sarapan|bubur|roti|breakfast|fast ?food/i, "fast_food"],
  [/makan|lunch|dinner|restoran|restaurant|nasi|lapar/i, "restaurant"],
  [/kopi|kafe|cafe|coffee/i, "cafe"],
  [/bensin|bbm|spbu|pertamax|pertalite|fuel|\bgas\b/i, "fuel"],
  [/\batm\b|tunai|uang|cash/i, "atm"],
  [/apotek|obat|pharmacy|medicine/i, "pharmacy"],
  [/minimarket|indomaret|alfamart|kelontong|snack|convenience/i, "convenience"],
  [/charging|spklu|\bcas\b|ev\b/i, "charging_station"],
  [/toilet|\bwc\b|kamar kecil/i, "toilets"],
];

type Candidate = { id: string; name: string; category: string; distance_from_route_m: number | null; est_dwell_min: number };

function intentOf(messages: LlmMessage[]): string {
  const u = messages.find((m) => m.role === "user");
  const raw = u && "content" in u ? u.content : "";
  const m = /"intent":\s*"((?:[^"\\]|\\.)*)"/.exec(raw);
  return m ? JSON.parse(`"${m[1]}"`) : raw;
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

    const intent = intentOf(messages);
    const wanted = [...new Set(KEYWORDS.filter(([re]) => re.test(intent)).map(([, c]) => c))].slice(0, 3);

    const searched = new Set<string>();
    const best = new Map<string, Candidate>();
    for (const m of toolMsgs) {
      if (m.name !== "search_places_along_route") continue;
      const body = JSON.parse(m.content) as { places?: Candidate[] };
      for (const p of body.places ?? []) {
        searched.add(p.category);
        const cur = best.get(p.category);
        if (!cur || (p.distance_from_route_m ?? 1e9) < (cur.distance_from_route_m ?? 1e9)) best.set(p.category, p);
      }
    }
    const searchedCalls = messages.flatMap((m) =>
      m.role === "assistant" ? (m.toolCalls ?? []).filter((t) => t.name === "search_places_along_route") : [],
    );
    for (const c of wanted) {
      const asked = searchedCalls.some((t) => t.arguments.category === c);
      if (!asked && !searched.has(c)) return tc("search_places_along_route", { category: c, max_results: 3 });
    }

    // Each rejected proposal drops the stop with the longest dwell.
    const proposals = toolMsgs.filter((m) => m.name === "propose_plan").length;
    const picks = [...best.values()].sort((a, b) => a.est_dwell_min - b.est_dwell_min);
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
