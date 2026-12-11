import { z } from "zod";
import { dwellSeconds } from "../domain/dwell.js";
import { projectOnPolyline } from "../domain/geo.js";
import { validatePlan, type GuardContext, type GuardResult } from "../domain/guard.js";
import type { LatLng, Place, Plan, RouteSummary } from "../domain/types.js";
import { POI_CATEGORIES, type Providers } from "../providers/types.js";
import type { ToolSpec } from "../agent/llm.js";
import type { Session } from "./session.js";

export const CORRIDOR_M = 400;
const GEOCODE_MAX = 5;

export type ToolEnv = { session: Session; providers: Providers };

export type ToolOutcome = {
  ok: boolean;
  /** JSON-serialisable payload returned to the LLM. */
  result: unknown;
  /** Short human-readable line for the audit log. */
  summary: string;
  /** Set when the deterministic guard ran. */
  guard?: GuardResult;
  /** Set only by a successful propose_plan: the run is complete. */
  plan?: Plan;
};

type ToolDef<S extends z.ZodType> = {
  name: string;
  description: string;
  schema: S;
  run(args: z.infer<S>, env: ToolEnv): Promise<ToolOutcome>;
};

const define = <S extends z.ZodType>(t: ToolDef<S>) => t;

const min = (s: number) => Math.round(s / 60);
const km = (m: number) => Math.round(m / 100) / 10;

async function ensureBaseRoute(env: ToolEnv): Promise<RouteSummary> {
  const s = env.session;
  if (!s.baseRoute) {
    s.baseRoute = await env.providers.routes.route([s.origin, s.destination.location], s.mode);
  }
  if (s.reroute && !s.reroute.budgetComputed) {
    s.detourBudgetS = Math.max(0, Math.round(s.reroute.deadlineS - s.reroute.elapsedS - s.baseRoute.durationS));
    s.reroute.budgetComputed = true;
  }
  return s.baseRoute;
}

function midpoint(route: RouteSummary, fallback: LatLng): LatLng {
  const p = route.geometry[Math.floor(route.geometry.length / 2)];
  return p ? { lat: p[0], lng: p[1] } : fallback;
}

/** Candidate view sent to the LLM. Place text is untrusted data. */
function candidateView(p: Place, base: RouteSummary) {
  const proj = base.geometry.length >= 2 ? projectOnPolyline(p.location, base.geometry) : undefined;
  return {
    id: p.id,
    name: p.name,
    category: p.category,
    distance_from_route_m: proj ? Math.round(proj.distanceM) : null,
    position_along_route_km: proj ? km(proj.alongM) : null,
    est_dwell_min: min(dwellSeconds(p.category)),
    opening_hours: p.openingHours ?? null,
  };
}

function guardContext(s: Session, base: RouteSummary): GuardContext {
  return {
    origin: s.origin,
    destination: s.destination,
    mode: s.mode,
    detourBudgetS: s.detourBudgetS,
    baseRoute: base,
    candidates: s.candidates,
  };
}

function guardPayload(g: GuardResult, budgetS: number) {
  if (!g.ok) return { ok: false, code: g.code, message: g.message, details: g.details ?? {} };
  return {
    ok: true,
    delay_min: min(g.delayS),
    budget_min: min(budgetS),
    extra_distance_m: Math.round(g.extraDistanceM),
    stops_in_route_order: g.stops.map((x) => ({ id: x.place.id, eta_min: min(x.etaS), dwell_min: min(x.dwellS) })),
    warnings: g.warnings,
  };
}

const StopIds = z.array(z.string().min(1).max(200)).max(10).describe("IDs of candidate places from search tools, max 3.");

export const TOOLS = [
  define({
    name: "get_base_route",
    description: "Compute the direct route from the user's origin to the locked destination, without stops.",
    schema: z.object({}),
    async run(_args, env) {
      const r = await ensureBaseRoute(env);
      const s = env.session;
      return {
        ok: true,
        result: {
          distance_km: km(r.distanceM),
          duration_min: min(r.durationS),
          ...(s.reroute ? { remaining_budget_min: min(s.detourBudgetS) } : {}),
        },
        summary: `Rute dasar ${km(r.distanceM)} km, ${min(r.durationS)} mnt (${r.source})`,
      };
    },
  }),
  define({
    name: "get_weather",
    description: "Current weather at the midpoint of the base route. When raining, prefer stops closest to the route.",
    schema: z.object({}),
    async run(_args, env) {
      const base = await ensureBaseRoute(env);
      const w = await env.providers.weather.current(midpoint(base, env.session.origin));
      env.session.weather = w;
      return {
        ok: true,
        result: { summary: w.summary, is_raining: w.isRaining, temperature_c: w.temperatureC, precipitation_mm: w.precipitationMm },
        summary: `Cuaca di tengah rute: ${w.summary}, ${Math.round(w.temperatureC)} C`,
      };
    },
  }),
  define({
    name: "search_places_along_route",
    description: `Find places of one OSM category within ${CORRIDOR_M} m of the base route. Returned ids are the only valid stop ids.`,
    schema: z.object({
      category: z.enum(POI_CATEGORIES),
      max_results: z.number().int().min(1).max(10).optional(),
    }),
    async run(args, env) {
      const base = await ensureBaseRoute(env);
      if (env.session.reroute) {
        return {
          ok: false,
          result: {
            error: "reroute_locked",
            message: "Saat rute ulang, tidak boleh menambah tempat baru. Gunakan hanya kandidat tersisa.",
            remaining_candidates: [...env.session.candidates.values()].map((p) => candidateView(p, base)),
          },
          summary: "Pencarian tempat baru dinonaktifkan saat rute ulang",
        };
      }
      const places = await env.providers.places.alongRoute(base.geometry, args.category, {
        corridorM: CORRIDOR_M,
        max: args.max_results ?? 5,
      });
      for (const p of places) env.session.candidates.set(p.id, p);
      return {
        ok: true,
        result: { places: places.map((p) => candidateView(p, base)) },
        summary: `${places.length} kandidat ${args.category} di koridor ${CORRIDOR_M} m`,
      };
    },
  }),
  define({
    name: "geocode_place",
    description: "Look up a specific named place the user mentioned (e.g. a shop name). Results become valid stop candidates.",
    schema: z.object({ query: z.string().trim().min(2).max(120) }),
    async run(args, env) {
      const base = await ensureBaseRoute(env);
      if (env.session.reroute) {
        return {
          ok: false,
          result: {
            error: "reroute_locked",
            message: "Saat rute ulang, tidak boleh menambah tempat baru. Gunakan hanya kandidat tersisa.",
            remaining_candidates: [...env.session.candidates.values()].map((p) => candidateView(p, base)),
          },
          summary: "Geocode tempat baru dinonaktifkan saat rute ulang",
        };
      }
      const places = (await env.providers.geocode.search(args.query, midpoint(base, env.session.origin))).slice(0, GEOCODE_MAX);
      for (const p of places) env.session.candidates.set(p.id, p);
      return {
        ok: true,
        result: { places: places.map((p) => candidateView(p, base)) },
        summary: `${places.length} hasil untuk "${args.query}"`,
      };
    },
  }),
  define({
    name: "evaluate_detour",
    description: "Dry-run the guard for a set of stop ids: returns recomputed delay vs budget without proposing.",
    schema: z.object({ stop_ids: StopIds }),
    async run(args, env) {
      const base = await ensureBaseRoute(env);
      const g = await validatePlan(guardContext(env.session, base), args.stop_ids, env.providers.routes);
      return {
        ok: true,
        result: guardPayload(g, env.session.detourBudgetS),
        guard: g,
        summary: g.ok ? `Evaluasi: +${min(g.delayS)} mnt dari batas ${min(env.session.detourBudgetS)} mnt` : `Evaluasi ditolak: ${g.code}`,
      };
    },
  }),
  define({
    name: "propose_plan",
    description:
      "Final step. Propose 0-3 stop ids with a short summary for the user. The server validates it; if rejected you get the reason and may try again.",
    schema: z.object({
      stop_ids: StopIds,
      summary: z.string().trim().min(1).max(600),
      reasons: z.array(z.string().trim().max(200)).max(10).optional().describe("One short reason per stop id, same order."),
    }),
    async run(args, env) {
      const s = env.session;
      const base = await ensureBaseRoute(env);
      const g = await validatePlan(guardContext(s, base), args.stop_ids, env.providers.routes);
      if (!g.ok) {
        return { ok: false, result: guardPayload(g, s.detourBudgetS), guard: g, summary: `Usulan ditolak guard: ${g.code}` };
      }
      const reasonById = new Map(args.stop_ids.map((id, i) => [id, args.reasons?.[i]]));
      const warnings = [...g.warnings];
      if (s.weather?.isRaining) warnings.push(`Cuaca di jalur: ${s.weather.summary}`);
      if (s.reroute && s.detourBudgetS === 0) {
        warnings.push("Sudah melewati batas tiba awal");
      }
      const plan: Plan = {
        id: s.id,
        mode: s.mode,
        origin: { ...s.origin },
        destination: { name: s.destination.name, location: { ...s.destination.location } },
        detourBudgetS: s.detourBudgetS,
        baseRoute: base,
        route: g.route,
        stops: g.stops.map((x) => ({
          place: x.place,
          etaS: x.etaS,
          dwellS: x.dwellS,
          reason: reasonById.get(x.place.id) || `Searah jalur (${x.place.category})`,
        })),
        delayS: g.delayS,
        extraDistanceM: g.extraDistanceM,
        summary: args.summary,
        warnings,
        ...(s.reroute ? { rerouteOf: s.reroute.fromPlanId } : {}),
      };
      return {
        ok: true,
        result: guardPayload(g, s.detourBudgetS),
        guard: g,
        plan,
        summary: `Usulan lolos guard: ${plan.stops.length} singgahan, +${min(g.delayS)} mnt`,
      };
    },
  }),
] as const;

const BY_NAME = new Map<string, ToolDef<z.ZodType>>(TOOLS.map((t) => [t.name, t as unknown as ToolDef<z.ZodType>]));

export function toolSpecs(): ToolSpec[] {
  return TOOLS.map((t) => {
    const { $schema: _drop, ...parameters } = z.toJSONSchema(t.schema) as Record<string, unknown>;
    return { name: t.name, description: t.description, parameters };
  });
}

/** Validate arguments and run a tool. Never throws: failures become ok=false outcomes for the LLM. */
export async function executeTool(name: string, rawArgs: unknown, env: ToolEnv): Promise<ToolOutcome> {
  const tool = BY_NAME.get(name);
  if (!tool) {
    const names = TOOLS.map((t) => t.name).join(", ");
    return { ok: false, result: { error: `Unknown tool "${name}". Available: ${names}` }, summary: `Tool tidak dikenal: ${name}` };
  }
  const parsed = tool.schema.safeParse(rawArgs ?? {});
  if (!parsed.success) {
    const issues = parsed.error.issues.map((i) => `${i.path.join(".") || "args"}: ${i.message}`);
    return { ok: false, result: { error: "invalid_arguments", issues }, summary: `Argumen tidak valid: ${issues.join("; ")}` };
  }
  try {
    return await tool.run(parsed.data, env);
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    return { ok: false, result: { error: "tool_failed", message: msg }, summary: `Tool gagal: ${msg}` };
  }
}
