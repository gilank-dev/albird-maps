import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import type { AuditEntry, Plan, PlanRequest, PlanStatus } from "../domain/types.js";

export type PlanRecord = {
  id: string;
  clientId: string;
  status: PlanStatus;
  request: PlanRequest;
  audit: AuditEntry[];
  plan?: Plan;
  error?: string;
  rerouteOf?: string;
  createdAt: number;
  updatedAt: number;
  controller: AbortController;
};

type SerializedRecord = Omit<PlanRecord, "controller">;

export type PlanStoreOptions = {
  dataDir?: string;
  snapshotDebounceMs?: number;
};

/**
 * In-memory plan store with TTL and optional atomic JSON snapshot persistence.
 * Interrupted `planning` runs found on startup are cleanly marked `failed`.
 */
export class PlanStore {
  private readonly plans = new Map<string, PlanRecord>();
  private readonly running = new Map<string, string>(); // clientId -> planId
  private readonly snapshotPath: string | undefined;
  private readonly debounceMs: number;
  private writeTimer: ReturnType<typeof setTimeout> | undefined;

  constructor(
    private readonly ttlMs = 6 * 60 * 60 * 1000,
    private readonly now: () => number = Date.now,
    opts: PlanStoreOptions = {},
  ) {
    this.snapshotPath = opts.dataDir ? join(opts.dataDir, "plans-snapshot.json") : undefined;
    this.debounceMs = opts.snapshotDebounceMs ?? 500;
    if (this.snapshotPath) {
      this.loadSnapshot();
    }
  }

  create(rec: Omit<PlanRecord, "createdAt" | "updatedAt">): PlanRecord {
    this.sweep();
    const t = this.now();
    const full: PlanRecord = { ...rec, createdAt: t, updatedAt: t };
    this.plans.set(full.id, full);
    if (full.status === "planning") this.running.set(full.clientId, full.id);
    this.scheduleSave();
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
    this.scheduleSave();
  }

  pushAudit(rec: PlanRecord, entry: AuditEntry): void {
    rec.audit.push(entry);
    rec.updatedAt = this.now();
    this.scheduleSave();
  }

  /** Synchronously flush the atomic JSON snapshot to disk. */
  flushSnapshot(): void {
    if (this.writeTimer) {
      clearTimeout(this.writeTimer);
      this.writeTimer = undefined;
    }
    if (!this.snapshotPath) return;
    this.sweep(false);
    const dir = join(this.snapshotPath, "..");
    mkdirSync(dir, { recursive: true });
    const records: SerializedRecord[] = [];
    for (const rec of this.plans.values()) {
      const { controller: _drop, ...serializable } = rec;
      records.push(serializable);
    }
    const tmpPath = `${this.snapshotPath}.tmp.${process.pid}`;
    writeFileSync(tmpPath, JSON.stringify({ version: 1, savedAt: this.now(), records }), "utf8");
    renameSync(tmpPath, this.snapshotPath);
  }

  private loadSnapshot(): void {
    if (!this.snapshotPath || !existsSync(this.snapshotPath)) return;
    try {
      const raw = readFileSync(this.snapshotPath, "utf8");
      const parsed = JSON.parse(raw) as { records?: SerializedRecord[] };
      if (!Array.isArray(parsed.records)) return;
      const t = this.now();
      let dirty = false;
      for (const item of parsed.records) {
        if (!item?.id || t - item.updatedAt > this.ttlMs) {
          dirty = true;
          continue;
        }
        const rec: PlanRecord = { ...item, controller: new AbortController() };
        if (rec.status === "planning") {
          rec.status = "failed";
          rec.error = "Server dimulai ulang. Coba lagi.";
          rec.updatedAt = t;
          rec.audit.push({ t, kind: "gate", ok: false, text: "Server dimulai ulang. Coba lagi." });
          dirty = true;
        }
        this.plans.set(rec.id, rec);
      }
      if (dirty) this.flushSnapshot();
    } catch (err) {
      console.warn("Failed to load plans snapshot:", err);
    }
  }

  private scheduleSave(): void {
    if (!this.snapshotPath) return;
    if (this.writeTimer) return;
    this.writeTimer = setTimeout(() => {
      this.writeTimer = undefined;
      try {
        this.flushSnapshot();
      } catch (err) {
        console.warn("Failed to save plans snapshot:", err);
      }
    }, this.debounceMs);
    this.writeTimer.unref?.();
  }

  private delete(rec: PlanRecord, save = true): void {
    rec.controller.abort();
    this.plans.delete(rec.id);
    if (this.running.get(rec.clientId) === rec.id) this.running.delete(rec.clientId);
    if (save) this.scheduleSave();
  }

  private sweep(save = true): void {
    const t = this.now();
    for (const rec of this.plans.values()) {
      if (t - rec.updatedAt > this.ttlMs) this.delete(rec, save);
    }
  }
}
