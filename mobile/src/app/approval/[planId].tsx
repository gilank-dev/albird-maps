import { router, useLocalSearchParams } from "expo-router";
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { apiClient, ApiError } from "@/api/client";
import type { AuditEntry, Plan } from "@/api/types";
import { AlbirdMascot } from "@/components/AlbirdMascot";
import { AlbirdPinIcon } from "@/components/AlbirdPinIcon";
import { AlertTriangleIcon, ClockIcon, LockIcon, ShieldCheckIcon } from "@/components/Icons";
import { AlbirdMap, type AlbirdMapHandle } from "@/map/AlbirdMap";
import { mapAuditEntry } from "@/plan/audit";
import {
  computeBudgetMeter,
  extractSuggestedBudgetMin,
  formatCategoryLabel,
  formatDistance,
  formatMinutes,
} from "@/plan/format";
import { QUICK_REVISION_CHIPS, sanitizeRevisionNote } from "@/plan/form";
import {
  savePlanSession,
  setApprovedPlan,
  updateDraft,
  usePlanStore,
} from "@/plan/session-store";
import { colors, fonts, radii, spacing, touchTarget } from "@/theme/tokens";

export default function ApprovalScreen() {
  const { planId } = useLocalSearchParams<{ planId: string }>();
  const { plansById, draft } = usePlanStore();
  const mapRef = useRef<AlbirdMapHandle>(null);

  const cached = planId ? plansById[planId] : undefined;
  const [plan, setPlan] = useState<Plan | null>(cached?.plan ?? null);
  const [audit, setAudit] = useState<AuditEntry[]>(cached?.audit ?? []);
  const [loading, setLoading] = useState(!cached?.plan);
  const [actionBusy, setActionBusy] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  const [showAuditModal, setShowAuditModal] = useState(false);
  const [showRejectModal, setShowRejectModal] = useState(false);
  const [revisionText, setRevisionText] = useState("");

  useEffect(() => {
    if (!planId || plan) return;
    let active = true;
    void apiClient
      .getPlan(planId)
      .then((res) => {
        if (!active) return;
        setAudit(res.audit);
        if (res.plan) {
          setPlan(res.plan);
          savePlanSession({ id: res.id, status: res.status, audit: res.audit, plan: res.plan });
        }
        setLoading(false);
      })
      .catch((err) => {
        if (!active) return;
        setActionError(err instanceof ApiError ? err.userMessage : "Gagal memuat rincian rencana.");
        setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [planId, plan]);

  const syncComparisonMap = useCallback(() => {
    if (!plan) return;
    mapRef.current?.setRoutes({
      baseGeometry: plan.baseRoute.geometry,
      proposedGeometry: plan.stops.length > 0 ? plan.route.geometry : undefined,
      fitBounds: true,
    });
    mapRef.current?.setPins({
      origin: plan.origin,
      destination: plan.destination,
      stops: plan.stops.map((s, idx) => ({
        index: idx + 1,
        name: s.place.name,
        location: s.place.location,
      })),
    });
  }, [plan]);

  useEffect(() => {
    syncComparisonMap();
  }, [syncComparisonMap]);

  const meter = useMemo(() => (plan ? computeBudgetMeter(plan) : null), [plan]);
  const suggestedBudgetMin = useMemo(
    () => (meter ? extractSuggestedBudgetMin(audit, meter.budgetMin) : null),
    [audit, meter],
  );

  const handleApprove = useCallback(async () => {
    if (!planId || !plan || actionBusy) return;
    setActionBusy(true);
    setActionError(null);
    try {
      const res = await apiClient.approvePlan(planId);
      setApprovedPlan(res.plan);
      router.replace({
        pathname: "/navigate/[planId]",
        params: { planId: res.id },
      });
    } catch (err) {
      setActionError(err instanceof ApiError ? err.userMessage : "Gagal menyetujui rencana.");
    } finally {
      setActionBusy(false);
    }
  }, [planId, plan, actionBusy]);

  const handleRejectSubmit = useCallback(async () => {
    if (!planId || actionBusy) return;
    setActionBusy(true);
    setActionError(null);
    const cleaned = sanitizeRevisionNote(revisionText);
    try {
      await apiClient.rejectPlan(planId, cleaned);
      updateDraft(cleaned ? { revisionNote: cleaned } : {});
      setShowRejectModal(false);
      router.replace("/");
    } catch (err) {
      setActionError(err instanceof ApiError ? err.userMessage : "Gagal mengirim revisi.");
    } finally {
      setActionBusy(false);
    }
  }, [planId, revisionText, actionBusy]);

  const handleRaiseBudgetAndRetry = useCallback(async () => {
    if (!plan || !suggestedBudgetMin || actionBusy) return;
    setActionBusy(true);
    setActionError(null);
    try {
      // Reject current 0-stop proposal cleanly before starting the expanded search.
      if (planId) {
        try {
          await apiClient.rejectPlan(planId, `Naikkan batas ke ${suggestedBudgetMin} mnt`);
        } catch {
          // Proceed even if already transitioned.
        }
      }
      updateDraft({ detourBudgetMin: suggestedBudgetMin });
      const created = await apiClient.createPlan({
        origin: plan.origin,
        destination: plan.destination,
        mode: plan.mode,
        detourBudgetMin: suggestedBudgetMin,
        intent: draft.intent.trim() || plan.summary,
        locale: "id",
      });
      router.replace({
        pathname: "/planning/[planId]",
        params: { planId: created.planId },
      });
    } catch (err) {
      setActionError(err instanceof ApiError ? err.userMessage : "Gagal menyusun ulang rute.");
    } finally {
      setActionBusy(false);
    }
  }, [plan, planId, suggestedBudgetMin, draft.intent, actionBusy]);

  if (loading || !plan || !meter) {
    return (
      <SafeAreaView style={styles.root} edges={["top", "bottom"]}>
        <View style={styles.centerState}>
          <AlbirdMascot pose="searching" size={64} />
          <Text style={styles.heading}>
            {actionError ? "Rencana tidak tersedia" : "Memuat rincian rencana..."}
          </Text>
          {actionError ? <Text style={styles.subtext}>{actionError}</Text> : null}
          {actionError ? (
            <Pressable
              onPress={() => router.replace("/")}
              accessibilityRole="button"
              style={styles.secondaryCta}
            >
              <Text style={styles.secondaryCtaText}>Kembali ke Rencana</Text>
            </Pressable>
          ) : null}
        </View>
      </SafeAreaView>
    );
  }

  const hasStops = plan.stops.length > 0;
  const baseT = audit[0]?.t ?? 0;
  const extraNonHourWarnings = plan.warnings.filter(
    (w) => !w.toLowerCase().includes("jam buka belum terverifikasi"),
  );
  const routeSourceLabel =
    plan.route.source === "ors"
      ? "OpenRouteService"
      : plan.route.source === "osrm"
        ? "Jalan OSM (OSRM)"
        : plan.route.source === "fallback"
          ? "Estimasi Cadangan"
          : "Simulasi Mock";

  return (
    <SafeAreaView style={styles.root} edges={["top", "bottom"]}>
      {/* Top 38% Comparison Map */}
      <View style={styles.mapSection}>
        <AlbirdMap ref={mapRef} initialCenter={plan.origin} onReady={syncComparisonMap} />

        <View style={styles.brandPill}>
          <AlbirdPinIcon size={22} />
          <Text style={styles.brandText}>Albird Maps</Text>
        </View>

        <View style={styles.legendPill}>
          <View style={styles.legendItem}>
            <View style={styles.legendDashed} />
            <Text style={styles.legendText}>Rute dasar ({formatMinutes(plan.baseRoute.durationS)})</Text>
          </View>
          {hasStops ? (
            <View style={styles.legendItem}>
              <View style={styles.legendSolid} />
              <Text style={styles.legendText}>Rute usulan ({formatMinutes(plan.route.durationS)})</Text>
            </View>
          ) : null}
        </View>
      </View>

      {/* Bottom Sheet */}
      <View style={styles.sheet}>
        <View style={styles.dragHandle} />

        <ScrollView
          contentContainerStyle={styles.sheetContent}
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.sheetHeader}>
            <AlbirdMascot pose={hasStops ? "presenting" : "alert"} size={50} />
            <View style={styles.flex}>
              <Text style={styles.heading}>
                {hasStops
                  ? "Setuju sama rutenya?"
                  : `Belum ada singgahan di batas ${meter.budgetMin} mnt`}
              </Text>
              <Text style={styles.subtext}>
                {hasStops
                  ? `${plan.stops.length} singgahan searah menuju ${plan.destination.name}`
                  : `Tujuan tetap terkunci di ${plan.destination.name}`}
              </Text>
            </View>
          </View>

          <View style={styles.badgeRow}>
            <View style={styles.lockedBadge}>
              <LockIcon size={13} color={colors.charcoalPlum} />
              <Text style={styles.lockedBadgeText}>Tujuan Terkunci: {plan.destination.name}</Text>
            </View>
            {plan.rerouteOf ? (
              <View style={styles.sourceBadge}>
                <Text style={styles.sourceBadgeText}>Rute Ulang</Text>
              </View>
            ) : null}
            {hasStops && !meter.isOverBudget ? (
              <View style={styles.greenBadge}>
                <ShieldCheckIcon size={13} color={colors.wingForestText} />
                <Text style={styles.greenBadgeText}>Sesuai batas waktu</Text>
              </View>
            ) : null}
            <View style={styles.sourceBadge}>
              <Text style={styles.sourceBadgeText}>{routeSourceLabel}</Text>
            </View>
          </View>

          {extraNonHourWarnings.length > 0 ? (
            <View style={styles.amberNotice}>
              {extraNonHourWarnings.map((w, i) => (
                <View key={i} style={styles.inlineIconRow}>
                  <AlertTriangleIcon size={15} color={colors.warningAmberText} />
                  <Text style={[styles.amberNoticeText, styles.flex]}>{w}</Text>
                </View>
              ))}
            </View>
          ) : null}

          {hasStops ? (
            <>
              {/* Meteran Budget */}
              <View style={styles.card}>
                <View style={styles.meterHeaderRow}>
                  <Text style={styles.cardTitle}>Tambahan Waktu</Text>
                  <View style={styles.meterRight}>
                    <Text style={styles.monoBold}>
                      +{meter.delayMin} mnt / {meter.budgetMin} mnt
                    </Text>
                    <Text style={styles.monoMuted}>+{formatDistance(plan.extraDistanceM)} jarak</Text>
                  </View>
                </View>

                <View style={styles.meterTrack}>
                  {meter.routePct > 0 ? (
                    <View style={[styles.meterRoute, { width: `${meter.routePct}%` }]} />
                  ) : null}
                  {meter.dwellPct > 0 ? (
                    <View style={[styles.meterDwell, { width: `${meter.dwellPct}%` }]} />
                  ) : null}
                  {meter.remainingPct > 0 ? (
                    <View style={[styles.meterRemain, { width: `${meter.remainingPct}%` }]} />
                  ) : null}
                </View>

                <Text style={styles.meterBreakdown}>
                  +{meter.routeDeltaMin} mnt rute + ~{meter.dwellMin} mnt perkiraan mampir (sisa{" "}
                  {meter.remainingMin} mnt dari batas)
                </Text>
              </View>

              {/* Stop Cards */}
              {plan.stops.map((stop, idx) => (
                <View key={stop.place.id} style={styles.card}>
                  <View style={styles.stopHeaderRow}>
                    <View style={styles.stopNumBadge}>
                      <Text style={styles.stopNumText}>{idx + 1}</Text>
                    </View>
                    <View style={styles.flex}>
                      <Text style={styles.stopName}>{stop.place.name}</Text>
                      <Text style={styles.stopCat}>{formatCategoryLabel(stop.place.category)}</Text>
                    </View>
                  </View>

                  <Text style={styles.stopTiming}>
                    Tiba {formatMinutes(stop.etaS)} · Perkiraan mampir ~{formatMinutes(stop.dwellS)}
                  </Text>

                  {stop.place.openingHours ? (
                    <View style={styles.inlineIconRow}>
                      <ClockIcon size={14} color={colors.wingForestText} />
                      <Text style={styles.openHoursText}>Buka: {stop.place.openingHours}</Text>
                    </View>
                  ) : (
                    <View style={styles.unverifiedPill}>
                      <Text style={styles.unverifiedText}>Jam buka belum terverifikasi</Text>
                    </View>
                  )}

                  <Text style={styles.stopReason}>{stop.reason}</Text>
                </View>
              ))}
            </>
          ) : (
            <View style={styles.zeroStopWrap}>
              <View style={styles.amberNotice}>
                <Text style={styles.amberNoticeText}>{plan.summary}</Text>
              </View>

              {suggestedBudgetMin ? (
                <View style={styles.card}>
                  <Text style={styles.helperLabel}>Saran batas waktu dari validator</Text>
                  <Text style={styles.suggestedBig}>{suggestedBudgetMin} menit</Text>
                </View>
              ) : null}
            </View>
          )}

          <Pressable
            onPress={() => setShowAuditModal(true)}
            accessibilityRole="button"
            style={styles.auditLinkBtn}
          >
            <Text style={styles.auditLinkText}>
              {hasStops
                ? `Lihat ${audit.length} langkah audit agen`
                : "Lihat alasan penolakan guard"}
            </Text>
          </Pressable>

          {actionError ? (
            <View style={styles.errorBox}>
              <Text style={styles.errorText}>{actionError}</Text>
            </View>
          ) : null}
        </ScrollView>

        <View style={styles.stickyFooter}>
          {hasStops ? (
            <>
              <Pressable
                disabled={actionBusy}
                onPress={() => void handleApprove()}
                accessibilityRole="button"
                style={({ pressed }) => [styles.primaryCta, pressed && styles.pressed]}
              >
                <Text style={styles.primaryCtaText}>
                  {actionBusy ? "Mengaktifkan..." : "Setujui & Mulai Navigasi"}
                </Text>
              </Pressable>
              <Pressable
                disabled={actionBusy}
                onPress={() => setShowRejectModal(true)}
                accessibilityRole="button"
                style={({ pressed }) => [styles.secondaryCta, pressed && styles.pressed]}
              >
                <Text style={styles.secondaryCtaText}>Tolak & Revisi</Text>
              </Pressable>
            </>
          ) : (
            <>
              {suggestedBudgetMin ? (
                <Pressable
                  disabled={actionBusy}
                  onPress={() => void handleRaiseBudgetAndRetry()}
                  accessibilityRole="button"
                  style={({ pressed }) => [styles.primaryCta, pressed && styles.pressed]}
                >
                  <Text style={styles.primaryCtaText}>
                    {actionBusy
                      ? "Menyusun Ulang..."
                      : `Naikkan Batas ke ${suggestedBudgetMin} mnt & Cari Lagi`}
                  </Text>
                </Pressable>
              ) : null}
              <Pressable
                disabled={actionBusy}
                onPress={() => void handleApprove()}
                accessibilityRole="button"
                style={({ pressed }) => [
                  suggestedBudgetMin ? styles.secondaryCta : styles.primaryCta,
                  pressed && styles.pressed,
                ]}
              >
                <Text
                  style={suggestedBudgetMin ? styles.secondaryCtaText : styles.primaryCtaText}
                >
                  Lanjut Rute Langsung Tanpa Singgah ({formatMinutes(plan.baseRoute.durationS)})
                </Text>
              </Pressable>
            </>
          )}
        </View>
      </View>

      {/* Audit Log Modal */}
      <Modal
        visible={showAuditModal}
        animationType="slide"
        transparent
        onRequestClose={() => setShowAuditModal(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalSheet}>
            <View style={styles.modalHeader}>
              <Text style={styles.heading}>Jejak Audit Agen ({audit.length})</Text>
              <Pressable
                onPress={() => setShowAuditModal(false)}
                accessibilityRole="button"
                style={styles.closeBtn}
              >
                <Text style={styles.closeBtnText}>Tutup</Text>
              </Pressable>
            </View>
            <ScrollView contentContainerStyle={styles.modalScroll}>
              {audit.map((entry, idx) => {
                const mapped = mapAuditEntry(entry, baseT);
                return (
                  <View key={`${entry.t}-${idx}`} style={styles.auditItem}>
                    <Text style={styles.monoMuted}>
                      {mapped.offsetLabel} · {mapped.kindLabel}
                    </Text>
                    <Text style={styles.stopName}>{mapped.title}</Text>
                    <Text style={styles.stopReason}>{mapped.detail}</Text>
                  </View>
                );
              })}
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* Reject & Revise Modal (Screen 05) */}
      <Modal
        visible={showRejectModal}
        animationType="slide"
        transparent
        onRequestClose={() => setShowRejectModal(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalSheet}>
            <View style={styles.dragHandle} />
            <Text style={styles.heading}>Tolak & Revisi Rencana</Text>
            <Text style={styles.subtext}>
              Rute navigasi belum berubah. Beri tahu Albird apa yang ingin disesuaikan.
            </Text>

            <View style={styles.lockedBadge}>
              <Text style={styles.lockedBadgeText}>Tujuan Terkunci: {plan.destination.name}</Text>
            </View>

            <Text style={styles.cardTitle}>Saran cepat</Text>
            <View style={styles.wrapRow}>
              {QUICK_REVISION_CHIPS.map((chip) => (
                <Pressable
                  key={chip}
                  onPress={() =>
                    setRevisionText((prev) =>
                      prev.trim() ? `${prev.trim()}, ${chip}` : chip,
                    )
                  }
                  accessibilityRole="button"
                  style={styles.chip}
                >
                  <Text style={styles.chipText}>{chip}</Text>
                </Pressable>
              ))}
            </View>

            <Text style={styles.cardTitle}>Catatan revisi (opsional)</Text>
            <TextInput
              value={revisionText}
              onChangeText={setRevisionText}
              placeholder="Contoh: ganti bubur dengan minimarket saja"
              placeholderTextColor={colors.mutedPlumSlate}
              multiline
              maxLength={300}
              style={styles.revisionInput}
            />
            <Text style={styles.charCounter}>{revisionText.length}/300</Text>

            <Pressable
              disabled={actionBusy}
              onPress={() => void handleRejectSubmit()}
              accessibilityRole="button"
              style={({ pressed }) => [styles.primaryCta, pressed && styles.pressed]}
            >
              <Text style={styles.primaryCtaText}>
                {actionBusy ? "Mengirim..." : "Susun Ulang dengan Catatan"}
              </Text>
            </Pressable>
            <Pressable
              disabled={actionBusy}
              onPress={() => setShowRejectModal(false)}
              accessibilityRole="button"
              style={({ pressed }) => [styles.secondaryCta, pressed && styles.pressed]}
            >
              <Text style={styles.secondaryCtaText}>Kembali ke Usulan</Text>
            </Pressable>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.ivoryPaper,
  },
  flex: {
    flex: 1,
  },
  centerState: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: spacing.xl,
    gap: spacing.md,
  },
  mapSection: {
    height: "36%",
    position: "relative",
  },
  brandPill: {
    position: "absolute",
    top: spacing.sm,
    left: spacing.md,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    backgroundColor: colors.cleanWhite,
    borderColor: colors.sandBorder,
    borderWidth: 1,
    borderRadius: radii.pill,
    paddingHorizontal: spacing.md,
    minHeight: 38,
  },
  brandText: {
    fontFamily: fonts.sansBold,
    fontSize: 14,
    color: colors.charcoalPlum,
  },
  legendPill: {
    position: "absolute",
    bottom: spacing.sm,
    left: spacing.md,
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.md,
    backgroundColor: "rgba(255, 255, 255, 0.94)",
    borderColor: colors.sandBorder,
    borderWidth: 1,
    borderRadius: radii.input,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
  },
  legendItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  legendDashed: {
    width: 16,
    height: 3,
    borderRadius: 2,
    backgroundColor: colors.baseRouteSlate,
  },
  legendSolid: {
    width: 16,
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.albirdCrimson,
  },
  legendText: {
    fontFamily: fonts.sansMedium,
    fontSize: 12,
    color: colors.charcoalPlum,
  },
  sheet: {
    flex: 1,
    backgroundColor: colors.ivoryPaper,
    borderTopLeftRadius: radii.sheet,
    borderTopRightRadius: radii.sheet,
    borderTopWidth: 1,
    borderColor: colors.sandBorder,
    paddingTop: spacing.sm,
  },
  dragHandle: {
    alignSelf: "center",
    width: 36,
    height: 4,
    borderRadius: radii.pill,
    backgroundColor: colors.sandBorder,
    marginBottom: spacing.xs,
  },
  sheetContent: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.md,
    gap: spacing.md,
  },
  sheetHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
  },
  heading: {
    fontFamily: fonts.sansBold,
    fontSize: 20,
    color: colors.charcoalPlum,
  },
  subtext: {
    fontFamily: fonts.sansRegular,
    fontSize: 13,
    color: colors.mutedPlumSlate,
  },
  badgeRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.sm,
  },
  lockedBadge: {
    backgroundColor: colors.cleanWhite,
    borderColor: colors.sandBorder,
    borderWidth: 1,
    borderRadius: radii.pill,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
  },
  lockedBadgeText: {
    fontFamily: fonts.sansSemiBold,
    fontSize: 12,
    color: colors.charcoalPlum,
  },
  greenBadge: {
    backgroundColor: colors.wingForestBg,
    borderRadius: radii.pill,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
  },
  greenBadgeText: {
    fontFamily: fonts.sansSemiBold,
    fontSize: 12,
    color: colors.wingForestText,
  },
  sourceBadge: {
    backgroundColor: colors.warmStone,
    borderColor: colors.sandBorder,
    borderWidth: 1,
    borderRadius: radii.pill,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
  },
  sourceBadgeText: {
    fontFamily: fonts.monoMedium,
    fontSize: 12,
    color: colors.charcoalPlum,
  },
  inlineIconRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  card: {
    backgroundColor: colors.cleanWhite,
    borderColor: colors.sandBorder,
    borderWidth: 1,
    borderRadius: radii.card,
    padding: spacing.md,
    gap: spacing.sm,
  },
  meterHeaderRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    gap: spacing.sm,
  },
  cardTitle: {
    fontFamily: fonts.sansBold,
    fontSize: 14,
    color: colors.charcoalPlum,
  },
  meterRight: {
    alignItems: "flex-end",
  },
  monoBold: {
    fontFamily: fonts.monoBold,
    fontSize: 14,
    color: colors.charcoalPlum,
  },
  monoMuted: {
    fontFamily: fonts.monoMedium,
    fontSize: 12,
    color: colors.mutedPlumSlate,
  },
  meterTrack: {
    height: 12,
    borderRadius: radii.meter,
    backgroundColor: colors.warmStone,
    flexDirection: "row",
    overflow: "hidden",
  },
  meterRoute: {
    height: "100%",
    backgroundColor: colors.albirdCrimson,
  },
  meterDwell: {
    height: "100%",
    backgroundColor: colors.beakGold,
  },
  meterRemain: {
    height: "100%",
    backgroundColor: colors.warmStone,
  },
  meterBreakdown: {
    fontFamily: fonts.sansMedium,
    fontSize: 13,
    color: colors.charcoalPlum,
  },
  stopHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
  },
  stopNumBadge: {
    width: 28,
    height: 28,
    borderRadius: radii.pill,
    backgroundColor: colors.albirdCrimson,
    alignItems: "center",
    justifyContent: "center",
  },
  stopNumText: {
    fontFamily: fonts.monoBold,
    fontSize: 13,
    color: colors.cleanWhite,
  },
  stopName: {
    fontFamily: fonts.sansBold,
    fontSize: 15,
    color: colors.charcoalPlum,
  },
  stopCat: {
    fontFamily: fonts.sansMedium,
    fontSize: 12,
    color: colors.mutedPlumSlate,
  },
  stopTiming: {
    fontFamily: fonts.monoMedium,
    fontSize: 13,
    color: colors.charcoalPlum,
  },
  openHoursText: {
    fontFamily: fonts.sansMedium,
    fontSize: 13,
    color: colors.wingForestText,
  },
  unverifiedPill: {
    alignSelf: "flex-start",
    backgroundColor: colors.warningAmberBg,
    borderRadius: radii.chip,
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
  },
  unverifiedText: {
    fontFamily: fonts.sansSemiBold,
    fontSize: 12,
    color: colors.warningAmberText,
  },
  stopReason: {
    fontFamily: fonts.sansRegular,
    fontSize: 13,
    color: colors.mutedPlumSlate,
    lineHeight: 19,
  },
  zeroStopWrap: {
    gap: spacing.md,
  },
  helperLabel: {
    fontFamily: fonts.sansMedium,
    fontSize: 13,
    color: colors.mutedPlumSlate,
  },
  suggestedBig: {
    fontFamily: fonts.monoBold,
    fontSize: 20,
    color: colors.charcoalPlum,
  },
  amberNotice: {
    backgroundColor: colors.warningAmberBg,
    borderColor: colors.beakGold,
    borderWidth: 1,
    borderRadius: radii.input,
    padding: spacing.md,
    gap: spacing.xs,
  },
  amberNoticeText: {
    fontFamily: fonts.sansMedium,
    fontSize: 13,
    color: colors.warningAmberText,
    lineHeight: 19,
  },
  auditLinkBtn: {
    minHeight: touchTarget.min,
    alignItems: "center",
    justifyContent: "center",
  },
  auditLinkText: {
    fontFamily: fonts.sansSemiBold,
    fontSize: 14,
    color: colors.charcoalPlum,
    textDecorationLine: "underline",
  },
  errorBox: {
    backgroundColor: colors.guardRejectBg,
    borderColor: colors.guardRejectText,
    borderWidth: 1,
    borderRadius: radii.input,
    padding: spacing.md,
  },
  errorText: {
    fontFamily: fonts.sansMedium,
    fontSize: 13,
    color: colors.guardRejectText,
  },
  stickyFooter: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.sandBorder,
    backgroundColor: colors.ivoryPaper,
    gap: spacing.sm,
  },
  primaryCta: {
    minHeight: touchTarget.primaryCta,
    borderRadius: radii.input,
    backgroundColor: colors.albirdCrimson,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: spacing.md,
  },
  primaryCtaText: {
    fontFamily: fonts.sansBold,
    fontSize: 15,
    color: colors.cleanWhite,
    textAlign: "center",
  },
  secondaryCta: {
    minHeight: touchTarget.min,
    borderRadius: radii.input,
    backgroundColor: colors.cleanWhite,
    borderColor: colors.charcoalPlum,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: spacing.md,
  },
  secondaryCtaText: {
    fontFamily: fonts.sansBold,
    fontSize: 15,
    color: colors.charcoalPlum,
    textAlign: "center",
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: "rgba(58, 47, 58, 0.45)",
    justifyContent: "flex-end",
  },
  modalSheet: {
    maxHeight: "82%",
    backgroundColor: colors.ivoryPaper,
    borderTopLeftRadius: radii.sheet,
    borderTopRightRadius: radii.sheet,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    paddingBottom: spacing.xl,
    gap: spacing.sm,
  },
  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  closeBtn: {
    minHeight: touchTarget.min,
    paddingHorizontal: spacing.sm,
    justifyContent: "center",
  },
  closeBtnText: {
    fontFamily: fonts.sansBold,
    fontSize: 14,
    color: colors.albirdCrimson,
  },
  modalScroll: {
    gap: spacing.sm,
    paddingBottom: spacing.lg,
  },
  auditItem: {
    backgroundColor: colors.cleanWhite,
    borderColor: colors.sandBorder,
    borderWidth: 1,
    borderRadius: radii.input,
    padding: spacing.md,
    gap: 3,
  },
  wrapRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.sm,
  },
  chip: {
    minHeight: touchTarget.min,
    paddingHorizontal: spacing.md,
    backgroundColor: colors.cleanWhite,
    borderColor: colors.sandBorder,
    borderWidth: 1,
    borderRadius: radii.chip,
    justifyContent: "center",
  },
  chipText: {
    fontFamily: fonts.sansMedium,
    fontSize: 13,
    color: colors.charcoalPlum,
  },
  revisionInput: {
    backgroundColor: colors.cleanWhite,
    borderColor: colors.albirdCrimson,
    borderWidth: 1,
    borderRadius: radii.input,
    minHeight: 88,
    padding: spacing.md,
    fontFamily: fonts.sansRegular,
    fontSize: 14,
    color: colors.charcoalPlum,
    textAlignVertical: "top",
  },
  charCounter: {
    alignSelf: "flex-end",
    fontFamily: fonts.monoMedium,
    fontSize: 12,
    color: colors.mutedPlumSlate,
  },
  pressed: {
    opacity: 0.9,
    transform: [{ translateY: -1 }],
  },
});
