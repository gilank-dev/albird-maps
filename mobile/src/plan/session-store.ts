import { useSyncExternalStore } from "react";
import type { AuditEntry, LatLng, Mode, Plan } from "@/api/types";
import { DEFAULT_MAP_CENTER } from "@/map/html";
import { DEFAULT_BUDGET_MIN } from "@/plan/form";

export type DraftOriginSource = "default" | "gps" | "manual";

export type PlanDraft = {
  origin: LatLng;
  originLabel: string;
  originSource: DraftOriginSource;
  destination: { name: string; location: LatLng } | null;
  mode: Mode;
  detourBudgetMin: number;
  intent: string;
  revisionNote?: string;
};

export type StoredPlanSession = {
  id: string;
  status: string;
  audit: AuditEntry[];
  plan?: Plan;
};

export type CompletedTrip = {
  plan: Plan;
  elapsedS: number;
  visitedStopIds: string[];
  arrivedAtMs: number;
};

export type AppSessionState = {
  draft: PlanDraft;
  plansById: Record<string, StoredPlanSession>;
  approvedPlan: Plan | null;
  completedTrip: CompletedTrip | null;
  rerouteNotice: string | null;
};

const INITIAL_STATE: AppSessionState = {
  draft: {
    origin: DEFAULT_MAP_CENTER,
    originLabel: "Koridor Bogor (default)",
    originSource: "default",
    destination: null,
    mode: "driving-car",
    detourBudgetMin: DEFAULT_BUDGET_MIN,
    intent: "",
  },
  plansById: {},
  approvedPlan: null,
  completedTrip: null,
  rerouteNotice: null,
};

let state: AppSessionState = INITIAL_STATE;
const listeners = new Set<() => void>();

function emit() {
  for (const listener of listeners) {
    listener();
  }
}

export function getPlanStoreState(): AppSessionState {
  return state;
}

export function updateDraft(patch: Partial<PlanDraft>): void {
  state = {
    ...state,
    draft: { ...state.draft, ...patch },
  };
  emit();
}

export function clearRevisionNote(): void {
  const { revisionNote: _removed, ...rest } = state.draft;
  state = {
    ...state,
    draft: rest,
  };
  emit();
}

export function savePlanSession(session: StoredPlanSession): void {
  state = {
    ...state,
    plansById: {
      ...state.plansById,
      [session.id]: session,
    },
  };
  emit();
}

export function setApprovedPlan(plan: Plan | null): void {
  state = {
    ...state,
    approvedPlan: plan,
  };
  emit();
}

export function setCompletedTrip(trip: CompletedTrip | null): void {
  state = {
    ...state,
    completedTrip: trip,
  };
  emit();
}

export function setRerouteNotice(notice: string | null): void {
  state = {
    ...state,
    rerouteNotice: notice,
  };
  emit();
}

export function resetDraftForNewPlan(): void {
  state = {
    ...state,
    draft: {
      ...state.draft,
      destination: null,
      intent: "",
      detourBudgetMin: DEFAULT_BUDGET_MIN,
    },
    approvedPlan: null,
    completedTrip: null,
    rerouteNotice: null,
  };
  clearRevisionNote();
}

export function usePlanStore(): AppSessionState {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    getPlanStoreState,
  );
}
