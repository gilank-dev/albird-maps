import { randomUUID } from "node:crypto";
import { getConnInfo } from "@hono/node-server/conninfo";
import { Hono, type Context } from "hono";
import { bodyLimit } from "hono/body-limit";
import { z } from "zod";
import { runAgent } from "./agent/loop.js";
import type { LlmClient } from "./agent/llm.js";
import { MODES, type AuditEntry, type PlanRequest } from "./domain/types.js";
import type { Providers } from "./providers/types.js";
import { PlanStore, type PlanRecord } from "./store/plans.js";
import { RateLimiter } from "./store/rate-limit.js";
import { createSession, type RerouteSessionState } from "./tools/session.js";

export type AppDeps = {
  /** True when synthetic providers are used instead of live APIs. */
  mock: boolean;
  providers: Providers;
  /** Creates the LLM client for one planning run. */
  createLlm: () => LlmClient;
  /** Shown in /api/health, e.g. "gemini:gemini-2.5-flash" or "heuristic". */
  llmLabel?: string;
  /** Shown in /api/health, e.g. "ors", "open-dev", or "mock". */
  providersLabel?: string;
  store?: PlanStore;
  rateLimit?: { plansPerWindow: number; ipPlansPerWindow?: number; windowMs: number };
  trustedProxyHops?: number;
  planTimeoutMs?: number;
  maxIterations?: number;
};

const UUID_V4_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

const LatLngSchema = z.object({
  lat: z.number().finite().min(-90).max(90),
  lng: z.number().finite().min(-180).max(180),
});

const NewPlanSchema = z.object({
  origin: LatLngSchema,
  destination: z.object({ name: z.string().trim().min(1).max(120), location: LatLngSchema }),
  mode: z.enum(MODES),
  detourBudgetMin: z.number().finite().min(1).max(60),
  intent: z.string().trim().min(1).max(500),
  locale: z.enum(["id", "en"]).optional(),
  revisionNote: z.string().trim().max(300).optional(),
});

const RerouteSchema = z.object({
  origin: LatLngSchema,
  rerouteFromPlanId: z.string().min(1).max(64),
  visitedStopIds: z.array(z.string().min(1).max(200)).max(10).optional(),
  elapsedS: z.number().finite().min(0).optional(),
  locale: z.enum(["id", "en"]).optional(),
});

const RejectSchema = z.object({ feedback: z.string().trim().max(300).optional() });

const GeocodeQuery = z
  .object({
    q: z.string().trim().min(2).max(120),
    lat: z.coerce.number().min(-90).max(90).optional(),
    lng: z.coerce.number().min(-180).max(180).optional(),
  })
  .refine((v) => (v.lat === undefined) === (v.lng === undefined), {
    message: "lat and lng must be provided together",
    path: ["lat"],
  });

const SinceQuery = z.object({
  since: z.coerce.number().int().min(0).default(0),
});

const REROUTE_NOTE =
  "Ini rute ulang setelah pengguna keluar jalur, dimulai dari posisi sekarang. Prioritaskan kembali ke tujuan dengan sisa budget dan singgahan tersisa saja.";

/** Extract client IP by walking `trustedProxyHops` from the right-most X-Forwarded-For entry, falling back to socket address. */
function ipOf(c: Context, trustedProxyHops: number): string {
  const xff = c.req.header("x-forwarded-for");
  if (xff && trustedProxyHops > 0) {
    const parts = xff
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    if (parts.length >= trustedProxyHops) {
      const candidate = parts[parts.length - trustedProxyHops];
      if (candidate) return candidate;
    } else if (parts.length > 0) {
      return parts[0]!;
    }
  }
  try {
    const addr = getConnInfo(c).remote.address;
    if (addr) return addr;
  } catch {
    // Unit tests run via app.request() without a Node socket.
  }
  return c.req.header("x-real-ip")?.trim() || "local";
}

function deviceIdOf(c: Context): string | undefined {
  const raw = c.req.header("x-device-id")?.trim();
  if (!raw || !UUID_V4_RE.test(raw)) return undefined;
  return raw.toLowerCase();
}

const invalid = (c: Context, issues: string[]) => c.json({ error: "invalid_request", issues }, 400);
const issuesOf = (e: z.ZodError) => e.issues.map((i) => `${i.path.join(".") || "body"}: ${i.message}`);

async function readJson(c: Context): Promise<{ ok: true; value: unknown } | { ok: false }> {
  try {
    return { ok: true, value: await c.req.json() };
  } catch {
    return { ok: false };
  }
}

function view(rec: PlanRecord, since = 0) {
  const auditTotal = rec.audit.length;
  const slicedAudit = since > 0 ? rec.audit.slice(since) : rec.audit;
  return {
    id: rec.id,
    status: rec.status,
    audit: slicedAudit,
    auditTotal,
    ...(rec.plan ? { plan: rec.plan } : {}),
    ...(rec.error ? { error: rec.error } : {}),
    ...(rec.rerouteOf ? { rerouteOf: rec.rerouteOf } : {}),
  };
}

export function createApp(deps: AppDeps) {
  const app = new Hono();
  const store = deps.store ?? new PlanStore();
  const windowMs = deps.rateLimit?.windowMs ?? 10 * 60_000;
  const deviceLimiter = new RateLimiter(deps.rateLimit?.plansPerWindow ?? 10, windowMs);
  const ipLimiter = new RateLimiter(deps.rateLimit?.ipPlansPerWindow ?? 60, windowMs);
  const trustedProxyHops = deps.trustedProxyHops ?? 1;
  const planTimeoutMs = deps.planTimeoutMs ?? 60_000;

  const gate = (rec: PlanRecord, ok: boolean, text: string) => {
    const e: AuditEntry = { t: Date.now(), kind: "gate", ok, text };
    store.pushAudit(rec, e);
  };

  /** Ends a running plan as failed (cancel/timeout). Later agent output is ignored. */
  const abortRun = (rec: PlanRecord, error: string) => {
    if (rec.status !== "planning") return;
    store.update(rec, { status: "failed", error });
    gate(rec, false, error);
    rec.controller.abort();
  };

  function startRun(rec: PlanRecord, revisionNote?: string, reroute?: RerouteSessionState) {
    const session = createSession(rec.id, rec.request, revisionNote, reroute);
    const timer = setTimeout(
      () => abortRun(rec, `Agen melebihi batas waktu ${Math.round(planTimeoutMs / 1000)} detik. Coba lagi.`),
      planTimeoutMs,
    );
    timer.unref?.();
    void runAgent({
      session,
      llm: deps.createLlm(),
      providers: deps.providers,
      signal: rec.controller.signal,
      ...(deps.maxIterations ? { maxIterations: deps.maxIterations } : {}),
      onAudit: (e) => {
        if (rec.status === "planning") store.pushAudit(rec, e);
      },
    })
      .then((r) => {
        if (rec.status !== "planning") return;
        if (r.ok) store.update(rec, { status: "awaiting_approval", plan: r.plan });
        else store.update(rec, { status: "failed", error: r.error });
      })
      .catch((err) => {
        console.error("agent crashed", err);
        if (rec.status === "planning") {
          store.update(rec, { status: "failed", error: "Terjadi kesalahan di server. Coba lagi." });
          gate(rec, false, "Terjadi kesalahan di server.");
        }
      })
      .finally(() => clearTimeout(timer));
  }

  app.get("/api/health", (c) =>
    c.json({
      ok: true,
      mock: deps.mock,
      ...(deps.llmLabel ? { llm: deps.llmLabel } : {}),
      ...(deps.providersLabel ? { providers: deps.providersLabel } : {}),
    }),
  );

  app.get("/api/geocode", async (c) => {
    const parsed = GeocodeQuery.safeParse(c.req.query());
    if (!parsed.success) return invalid(c, parsed.error.issues.map((i) => i.message));
    const { q, lat, lng } = parsed.data;
    const near = lat !== undefined && lng !== undefined ? { lat, lng } : undefined;
    const places = await deps.providers.geocode.search(q, near);
    return c.json({ places });
  });

  app.post(
    "/api/plans",
    bodyLimit({ maxSize: 16 * 1024, onError: (c) => c.json({ error: "payload_too_large" }, 413) }),
    async (c) => {
      const json = await readJson(c);
      if (!json.ok || typeof json.value !== "object" || json.value === null) return invalid(c, ["body: invalid JSON"]);

      let request: PlanRequest;
      let revisionNote: string | undefined;
      let rerouteState: RerouteSessionState | undefined;

      if ("rerouteFromPlanId" in json.value) {
        const parsed = RerouteSchema.safeParse(json.value);
        if (!parsed.success) return invalid(c, issuesOf(parsed.error));
        const src = store.get(parsed.data.rerouteFromPlanId);
        if (!src?.plan) return c.json({ error: "not_found" }, 404);
        if (src.status !== "approved") return c.json({ error: "invalid_state", status: src.status }, 409);

        const visitedSet = new Set(parsed.data.visitedStopIds ?? []);
        const remainingStops = src.plan.stops.map((s) => s.place).filter((p) => !visitedSet.has(p.id));
        const maxElapsedS = Math.max(0, src.plan.route.durationS * 3);
        const elapsedS = Math.min(maxElapsedS, Math.max(0, parsed.data.elapsedS ?? 0));
        const deadlineS = src.plan.baseRoute.durationS + src.plan.detourBudgetS;

        // Destination, mode and original deadline always come from the approved plan, never from the body.
        request = {
          origin: parsed.data.origin,
          destination: src.plan.destination,
          mode: src.plan.mode,
          detourBudgetMin: Math.max(0, Math.round((deadlineS - elapsedS) / 60)),
          intent: src.request.intent,
          locale: parsed.data.locale ?? src.request.locale ?? "id",
        };
        revisionNote = REROUTE_NOTE;
        rerouteState = {
          fromPlanId: src.id,
          deadlineS,
          elapsedS,
          remainingStops,
        };
      } else {
        const parsed = NewPlanSchema.safeParse(json.value);
        if (!parsed.success) return invalid(c, issuesOf(parsed.error));
        const { revisionNote: note, ...rest } = parsed.data;
        request = rest;
        revisionNote = note || undefined;
      }

      const ip = ipOf(c, trustedProxyHops);
      const clientKey = deviceIdOf(c) ?? ip;
      if (store.runningFor(clientKey)) return c.json({ error: "plan_in_progress" }, 429);
      if (!ipLimiter.hit(ip)) return c.json({ error: "rate_limited" }, 429);
      if (!deviceLimiter.hit(clientKey)) return c.json({ error: "rate_limited" }, 429);

      const rec = store.create({
        id: randomUUID(),
        clientId: clientKey,
        status: "planning",
        request,
        audit: [],
        controller: new AbortController(),
        ...(rerouteState ? { rerouteOf: rerouteState.fromPlanId } : {}),
      });
      startRun(rec, revisionNote, rerouteState);
      return c.json({ planId: rec.id }, 202);
    },
  );

  app.get("/api/plans/:id", (c) => {
    const rec = store.get(c.req.param("id"));
    if (!rec) return c.json({ error: "not_found" }, 404);
    const parsedQuery = SinceQuery.safeParse(c.req.query());
    if (!parsedQuery.success) return invalid(c, parsedQuery.error.issues.map((i) => i.message));
    return c.json(view(rec, parsedQuery.data.since));
  });

  app.post("/api/plans/:id/approve", (c) => {
    const rec = store.get(c.req.param("id"));
    if (!rec) return c.json({ error: "not_found" }, 404);
    if (rec.status !== "awaiting_approval" || !rec.plan) return c.json({ error: "invalid_state", status: rec.status }, 409);

    if (rec.rerouteOf) {
      const orig = store.get(rec.rerouteOf);
      if (orig && orig.status === "approved") {
        store.update(orig, { status: "superseded" });
        gate(orig, false, "Digantikan oleh rute ulang yang disetujui.");
      }
    }

    store.update(rec, { status: "approved" });
    gate(rec, true, "Rencana disetujui pengguna. Navigasi aktif.");
    return c.json({ id: rec.id, status: rec.status, plan: rec.plan });
  });

  app.post("/api/plans/:id/reject", async (c) => {
    const rec = store.get(c.req.param("id"));
    if (!rec) return c.json({ error: "not_found" }, 404);
    if (rec.status !== "awaiting_approval") return c.json({ error: "invalid_state", status: rec.status }, 409);
    const json = await readJson(c);
    const parsed = RejectSchema.safeParse(json.ok && json.value !== null ? json.value : {});
    if (!parsed.success) return invalid(c, issuesOf(parsed.error));
    store.update(rec, { status: "rejected" });
    const fb = parsed.data.feedback;
    gate(rec, false, fb ? `Rencana ditolak pengguna. Catatan: "${fb}"` : "Rencana ditolak pengguna.");
    return c.json({ id: rec.id, status: rec.status });
  });

  app.post("/api/plans/:id/cancel", (c) => {
    const rec = store.get(c.req.param("id"));
    if (!rec) return c.json({ error: "not_found" }, 404);
    if (rec.status !== "planning") return c.json({ error: "invalid_state", status: rec.status }, 409);
    abortRun(rec, "Perencanaan dibatalkan pengguna.");
    return c.json({ id: rec.id, status: rec.status });
  });

  app.notFound((c) => c.json({ error: "not_found" }, 404));

  app.onError((err, c) => {
    console.error(err);
    return c.json({ error: "internal_error" }, 500);
  });

  return app;
}
