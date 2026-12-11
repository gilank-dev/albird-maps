import type { AuditEntry, Plan, PlanRequest, PlanStatus } from "../domain/types.js";

export type PlanRecord = {
  id: string;
  clientId: string;
  status: PlanStatus;
  request: PlanRequest;
  audit: AuditEntry[];
  plan?: Plan;
  error?: string;
  createdAt: number;
  updatedAt: number;
  controller: AbortController;
};

/** In-memory plan store with TTL. Restarting the server clears it (documented limitation). */
export class PlanStore {
  private readonly plans = new Map<string, PlanRecord>();
  private readonly running = new Map<string, string>(); // clientId -> planId

  constructor(
    private readonly ttlMs = 6 * 60 * 60 * 1000,
    private readonly now: () => number = Date.now,
  ) {}

  create(rec: Omit<PlanRecord, "createdAt" | "updatedAt">): PlanRecord {
    this.sweep();
    const t = this.now();
    const full: PlanRecord = { ...rec, createdAt: t, updatedAt: t };
    this.plans.set(full.id, full);
    if (full.status === "planning") this.running.set(full.clientId, full.id);
    return full;
  }

  get(id: string): PlanRecord | undefined {
    const rec = this.plans.get(id);
    if (rec && this.now() - rec.updatedAt > this.ttlMs) {
      this.delete(rec);
      return undefined;
    }
    return rec;
  }

  runningFor(clientId: string): PlanRecord | undefined {
    const id = this.running.get(clientId);
    const rec = id ? this.plans.get(id) : undefined;
    return rec?.status === "planning" ? rec : undefined;
  }

  /** Transition a record. Leaving `planning` frees the client's running slot. */
  update(rec: PlanRecord, patch: Partial<Pick<PlanRecord, "status" | "plan" | "error">>): void {
    Object.assign(rec, patch, { updatedAt: this.now() });
    if (rec.status !== "planning" && this.running.get(rec.clientId) === rec.id) this.running.delete(rec.clientId);
  }

  private delete(rec: PlanRecord): void {
    rec.controller.abort();
    this.plans.delete(rec.id);
    if (this.running.get(rec.clientId) === rec.id) this.running.delete(rec.clientId);
  }

  private sweep(): void {
    const t = this.now();
    for (const rec of this.plans.values()) if (t - rec.updatedAt > this.ttlMs) this.delete(rec);
  }
}
