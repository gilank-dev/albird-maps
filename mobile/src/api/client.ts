import { getOrCreateDeviceId } from "@/api/device-id";
import type {
  AuditEntry,
  LatLng,
  Place,
  Plan,
  PlanRequest,
  PlanStatus,
  RerouteRequest,
} from "@/api/types";

export type HealthResponse = {
  ok: boolean;
  mock: boolean;
  llm?: string;
  providers?: string;
};

export type GeocodeResponse = {
  places: Place[];
};

export type CreatePlanBody = PlanRequest & {
  revisionNote?: string;
};

export type CreateRerouteBody = RerouteRequest & {
  visitedStopIds?: string[];
  elapsedS?: number;
};

export type PlanPollResponse = {
  id: string;
  status: PlanStatus | "superseded";
  audit: AuditEntry[];
  auditTotal?: number;
  plan?: Plan & { rerouteOf?: string };
  error?: string;
  rerouteOf?: string;
};

export type ApprovePlanResponse = {
  id: string;
  status: "approved";
  plan: Plan & { rerouteOf?: string };
};

export type RejectPlanResponse = {
  id: string;
  status: "rejected";
};

export type CancelPlanResponse = {
  id: string;
  status: "failed";
};

export class ApiError extends Error {
  readonly status: number;
  readonly code: string;
  readonly issues: string[] | undefined;
  readonly userMessage: string;

  constructor(opts: { status: number; code: string; message: string; issues?: string[]; userMessage: string }) {
    super(opts.message);
    this.name = "ApiError";
    this.status = opts.status;
    this.code = opts.code;
    this.issues = opts.issues;
    this.userMessage = opts.userMessage;
  }
}

export function resolveDefaultApiBaseUrl(): string {
  const configured = process.env.EXPO_PUBLIC_API_URL?.trim();
  if (configured) return configured.replace(/\/+$/, "");
  return "http://10.0.2.2:8787";
}

function mapErrorToUserMessage(status: number, code: string): string {
  if (status === 0) return "Tidak dapat terhubung ke server Albird. Periksa koneksi internet atau alamat server.";
  switch (code) {
    case "plan_in_progress":
      return "Masih ada rencana perjalanan yang sedang diproses di perangkat ini. Tunggu sebentar atau batalkan dulu.";
    case "rate_limited":
      return "Permintaan terlalu sering dalam waktu singkat. Tunggu beberapa saat lalu coba lagi.";
    case "not_found":
      return "Data rencana perjalanan tidak ditemukan di server.";
    case "invalid_state":
      return "Status rencana sudah berubah sehingga tindakan ini tidak berlaku lagi.";
    case "invalid_request":
      return "Data perjalanan belum lengkap atau tidak sesuai format. Periksa tujuan dan anggaran waktu.";
    case "payload_too_large":
      return "Catatan terlalu panjang untuk dikirim ke server.";
    default:
      return status >= 500
        ? "Server Albird sedang mengalami gangguan. Coba lagi sebentar."
        : "Permintaan gagal diproses oleh server.";
  }
}

export type FetchLike = (input: string, init?: RequestInit) => Promise<Response>;

export type ApiClientDeps = {
  baseUrl?: string;
  fetchImpl?: FetchLike;
  getDeviceId?: () => Promise<string>;
  timeoutMs?: number;
};

export function createApiClient(deps: ApiClientDeps = {}) {
  const baseUrl = (deps.baseUrl ?? resolveDefaultApiBaseUrl()).replace(/\/+$/, "");
  const fetchFn = deps.fetchImpl ?? fetch;
  const resolveDeviceId = deps.getDeviceId ?? (() => getOrCreateDeviceId());
  const timeoutMs = deps.timeoutMs ?? 12_000;

  async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
    const deviceId = await resolveDeviceId();
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);

    const headers: Record<string, string> = {
      "X-Device-Id": deviceId,
      ...(init.body !== undefined ? { "Content-Type": "application/json" } : {}),
    };
    if (init.headers && !(init.headers instanceof Headers) && !Array.isArray(init.headers)) {
      Object.assign(headers, init.headers);
    }

    let response: Response;
    try {
      response = await fetchFn(`${baseUrl}${path}`, {
        ...init,
        headers,
        signal: init.signal ?? controller.signal,
      });
    } catch (err) {
      clearTimeout(timer);
      throw new ApiError({
        status: 0,
        code: "network_error",
        message: err instanceof Error ? err.message : "Network request failed",
        userMessage: mapErrorToUserMessage(0, "network_error"),
      });
    }
    clearTimeout(timer);

    const rawText = await response.text();
    let payload: Record<string, unknown> = {};
    if (rawText) {
      try {
        payload = JSON.parse(rawText) as Record<string, unknown>;
      } catch {
        payload = {};
      }
    }

    if (!response.ok) {
      const code = typeof payload.error === "string" ? payload.error : `http_${response.status}`;
      const issues = Array.isArray(payload.issues)
        ? payload.issues.filter((item): item is string => typeof item === "string")
        : undefined;
      throw new ApiError({
        status: response.status,
        code,
        ...(issues ? { issues } : {}),
        message: `API ${response.status} (${code})`,
        userMessage: mapErrorToUserMessage(response.status, code),
      });
    }

    return payload as unknown as T;
  }

  return {
    baseUrl,

    getHealth(): Promise<HealthResponse> {
      return request<HealthResponse>("/api/health");
    },

    geocode(query: string, near?: LatLng): Promise<GeocodeResponse> {
      const params = new URLSearchParams({ q: query });
      if (near) {
        params.set("lat", String(near.lat));
        params.set("lng", String(near.lng));
      }
      return request<GeocodeResponse>(`/api/geocode?${params.toString()}`);
    },

    createPlan(body: CreatePlanBody): Promise<{ planId: string }> {
      return request<{ planId: string }>("/api/plans", {
        method: "POST",
        body: JSON.stringify(body),
      });
    },

    createReroute(body: CreateRerouteBody): Promise<{ planId: string }> {
      return request<{ planId: string }>("/api/plans", {
        method: "POST",
        body: JSON.stringify(body),
      });
    },

    getPlan(planId: string, since?: number): Promise<PlanPollResponse> {
      const suffix = typeof since === "number" && since >= 0 ? `?since=${since}` : "";
      return request<PlanPollResponse>(`/api/plans/${encodeURIComponent(planId)}${suffix}`);
    },

    approvePlan(planId: string): Promise<ApprovePlanResponse> {
      return request<ApprovePlanResponse>(`/api/plans/${encodeURIComponent(planId)}/approve`, {
        method: "POST",
      });
    },

    rejectPlan(planId: string, feedback?: string): Promise<RejectPlanResponse> {
      return request<RejectPlanResponse>(`/api/plans/${encodeURIComponent(planId)}/reject`, {
        method: "POST",
        body: JSON.stringify(feedback ? { feedback } : {}),
      });
    },

    cancelPlan(planId: string): Promise<CancelPlanResponse> {
      return request<CancelPlanResponse>(`/api/plans/${encodeURIComponent(planId)}/cancel`, {
        method: "POST",
      });
    },
  };
}

export const apiClient = createApiClient();
