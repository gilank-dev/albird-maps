import { router, useLocalSearchParams } from "expo-router";
import React, { useCallback, useEffect, useRef, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { apiClient, ApiError } from "@/api/client";
import type { AuditEntry } from "@/api/types";
import { AlbirdMascot } from "@/components/AlbirdMascot";
import { AlbirdPinIcon } from "@/components/AlbirdPinIcon";
import { AlertTriangleIcon, LockIcon, ShieldAlertIcon, ShieldCheckIcon } from "@/components/Icons";
import { AlbirdMap, type AlbirdMapHandle } from "@/map/AlbirdMap";
import { formatElapsedMs, mapAuditEntry, mergeAuditEntries } from "@/plan/audit";
import { savePlanSession, setRerouteNotice, usePlanStore } from "@/plan/session-store";
import { colors, fonts, radii, spacing, touchTarget } from "@/theme/tokens";

export default function PlanningScreen() {
  const { planId } = useLocalSearchParams<{ planId: string }>();
  const { draft, rerouteNotice } = usePlanStore();
  const mapRef = useRef<AlbirdMapHandle>(null);

  const [audit, setAudit] = useState<AuditEntry[]>([]);
  const [elapsedMs, setElapsedMs] = useState(0);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [retrying, setRetrying] = useState(false);

  const auditLenRef = useRef(0);
  const startedAtRef = useRef(0);

  const syncPins = useCallback(() => {
    mapRef.current?.setPins({
      origin: draft.origin,
      destination: draft.destination,
    });
    if (draft.destination) {
      mapRef.current?.setRoutes({
        baseGeometry: [
          [draft.origin.lat, draft.origin.lng],
          [draft.destination.location.lat, draft.destination.location.lng],
        ],
        fitBounds: true,
      });
    }
  }, [draft.origin, draft.destination]);

  // Reset elapsed timer whenever a new planId mounts.
  useEffect(() => {
    startedAtRef.current = Date.now();
    const timer = setInterval(() => {
      setElapsedMs(Date.now() - startedAtRef.current);
    }, 500);
    return () => clearInterval(timer);
  }, [planId]);

  // Poll GET /api/plans/:id every 700 ms until awaiting_approval or failed.
  useEffect(() => {
    if (!planId) return;
    let cancelled = false;
    let consecutiveNetErrors = 0;
    auditLenRef.current = 0;

    async function pollOnce(): Promise<boolean> {
      if (cancelled) return true;
      try {
        const res = await apiClient.getPlan(planId, auditLenRef.current);
        if (cancelled) return true;
        consecutiveNetErrors = 0;

        setAudit((prev) => {
          const next = mergeAuditEntries(prev, res.audit, res.auditTotal);
          auditLenRef.current = next.length;
          return next;
        });

        if (res.status === "awaiting_approval" && res.plan) {
          const finalAudit = mergeAuditEntries(audit, res.audit, res.auditTotal);
          savePlanSession({
            id: res.id,
            status: res.status,
            audit: finalAudit,
            plan: res.plan,
          });
          setRerouteNotice(null);
          router.replace({
            pathname: "/approval/[planId]",
            params: { planId: res.id },
          });
          return true;
        }

        if (res.status === "failed" || res.status === "rejected" || res.status === "superseded") {
          setErrorMessage(res.error ?? "Agen tidak berhasil menyusun rencana. Coba lagi.");
          return true;
        }
        return false;
      } catch (err) {
        if (cancelled) return true;
        consecutiveNetErrors += 1;
        if (err instanceof ApiError && err.status >= 400) {
          setErrorMessage(err.userMessage);
          return true;
        }
        if (consecutiveNetErrors >= 4) {
          setErrorMessage(
            err instanceof ApiError
              ? err.userMessage
              : "Koneksi ke server terputus saat agen memproses rute.",
          );
          return true;
        }
        return false;
      }
    }

    let timeoutId: ReturnType<typeof setTimeout> | null = null;
    async function loop() {
      const done = await pollOnce();
      if (!done && !cancelled) {
        timeoutId = setTimeout(() => {
          void loop();
        }, 700);
      }
    }

    void loop();
    return () => {
      cancelled = true;
      if (timeoutId) clearTimeout(timeoutId);
    };
    // Intentionally omit `audit` from deps so polling doesn't restart on each audit tick.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [planId]);

  const handleCancel = useCallback(async () => {
    if (planId) {
      try {
        await apiClient.cancelPlan(planId);
      } catch {
        // Ignore if plan already transitioned before cancel arrived.
      }
    }
    router.replace("/");
  }, [planId]);

  const handleRetry = useCallback(async () => {
    if (!draft.destination || retrying) return;
    setRetrying(true);
    setErrorMessage(null);
    setAudit([]);
    try {
      const created = await apiClient.createPlan({
        origin: draft.origin,
        destination: draft.destination,
        mode: draft.mode,
        detourBudgetMin: draft.detourBudgetMin,
        intent: draft.intent.trim() || "Cari singgahan terdekat",
        locale: "id",
        ...(draft.revisionNote ? { revisionNote: draft.revisionNote } : {}),
      });
      router.replace({
        pathname: "/planning/[planId]",
        params: { planId: created.planId },
      });
    } catch (err) {
      setErrorMessage(
        err instanceof ApiError
          ? err.userMessage
          : "Gagal menghubungi server Albird. Periksa koneksi internet.",
      );
    } finally {
      setRetrying(false);
    }
  }, [draft, retrying]);

  const baseT = audit[0]?.t ?? 0;
  const slowWarning = elapsedMs >= 30_000;

  if (errorMessage) {
    return (
      <SafeAreaView style={styles.root} edges={["top", "bottom"]}>
        <View style={styles.errorHeader}>
          <View style={styles.brandInline}>
            <AlbirdPinIcon size={24} />
            <Text style={styles.brandText}>Albird Maps</Text>
          </View>
          <View style={styles.offlineBadge}>
            <Text style={styles.offlineBadgeText}>Gagal</Text>
          </View>
        </View>

        <ScrollView contentContainerStyle={styles.errorContainer}>
          <AlbirdMascot pose="alert" size={76} />
          <Text style={styles.errorHeading}>Gagal menyusun rute</Text>
          <Text style={styles.errorSubtext}>{errorMessage}</Text>

          {draft.destination ? (
            <View style={styles.savedCard}>
              <Text style={styles.lockedLabel}>Tujuan Terkunci: {draft.destination.name}</Text>
              <Text style={styles.savedMeta}>
                Niat: {draft.intent.trim() || "-"} · Batas {draft.detourBudgetMin} mnt
              </Text>
            </View>
          ) : null}

          <View style={styles.amberNotice}>
            <Text style={styles.amberNoticeText}>
              Jika izin GPS belum aktif, kamu dapat kembali dan memilih titik asal manual di peta.
            </Text>
          </View>
        </ScrollView>

        <View style={styles.stickyFooter}>
          <Pressable
            disabled={!draft.destination || retrying}
            onPress={() => void handleRetry()}
            accessibilityRole="button"
            style={({ pressed }) => [styles.primaryCta, pressed && styles.pressed]}
          >
            <Text style={styles.primaryCtaText}>{retrying ? "Mencoba Ulang..." : "Coba Lagi"}</Text>
          </Pressable>
          <Pressable
            onPress={() => router.replace("/")}
            accessibilityRole="button"
            style={({ pressed }) => [styles.secondaryCta, pressed && styles.pressed]}
          >
            <Text style={styles.secondaryCtaText}>Ubah Rencana</Text>
          </Pressable>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.root} edges={["top", "bottom"]}>
      {/* Top 30% Map */}
      <View style={styles.mapSection}>
        <AlbirdMap ref={mapRef} initialCenter={draft.origin} onReady={syncPins} />
        <View style={styles.brandPill}>
          <AlbirdPinIcon size={22} />
          <Text style={styles.brandText}>Albird Maps</Text>
        </View>
      </View>

      {/* Bottom 70% Live Audit Log Sheet */}
      <View style={styles.sheet}>
        <View style={styles.dragHandle} />

        <View style={styles.sheetHeader}>
          <AlbirdMascot pose="searching" size={50} />
          <View style={styles.flex}>
            <Text style={styles.heading}>Albird lagi nyari...</Text>
            <Text style={styles.tagline}>Menyaring tempat searah tanpa bikin telat</Text>
          </View>
          <View style={styles.timerPill}>
            <Text style={styles.timerText}>{formatElapsedMs(elapsedMs)}</Text>
          </View>
        </View>

        {draft.destination ? (
          <View style={styles.lockedPill}>
            <View style={styles.lockedInline}>
              <LockIcon size={15} color={colors.charcoalPlum} />
              <Text style={styles.lockedLabel} numberOfLines={1}>
                Tujuan Terkunci: {draft.destination.name} · Batas {draft.detourBudgetMin} mnt
              </Text>
            </View>
          </View>
        ) : null}

        {rerouteNotice ? (
          <View style={styles.amberNotice}>
            <View style={styles.lockedInline}>
              <AlertTriangleIcon size={16} color={colors.warningAmberText} />
              <Text style={[styles.amberNoticeText, styles.flex]}>{rerouteNotice}</Text>
            </View>
          </View>
        ) : null}

        {slowWarning ? (
          <View style={styles.amberNotice}>
            <Text style={styles.amberNoticeText}>
              Pencarian berjalan lebih dari 30 detik. Kamu bisa menunggu atau membatalkan lalu coba lagi.
            </Text>
          </View>
        ) : null}

        <ScrollView
          style={styles.logScroll}
          contentContainerStyle={styles.logContent}
          showsVerticalScrollIndicator={false}
        >
          {audit.length === 0 ? (
            <View style={styles.logCard}>
              <Text style={styles.logDetail}>Menghubungkan permintaan ke agen Albird...</Text>
            </View>
          ) : (
            <View style={styles.logCard}>
              {audit.map((entry, idx) => {
                const mapped = mapAuditEntry(entry, baseT);
                return (
                  <View
                    key={`${entry.t}-${idx}`}
                    style={[
                      styles.logRow,
                      idx > 0 && styles.logDivider,
                      mapped.isGuardRejection && styles.logRowDanger,
                    ]}
                  >
                    <View style={styles.logMetaRow}>
                      <Text
                        style={[
                          styles.logOffset,
                          mapped.isGuardRejection && styles.dangerText,
                        ]}
                      >
                        {mapped.offsetLabel} · {mapped.kindLabel}
                      </Text>
                      {mapped.tone === "success" ? (
                        <View style={styles.badgeSuccess}>
                          <ShieldCheckIcon size={13} color={colors.wingForestText} />
                          <Text style={styles.badgeSuccessText}>Lolos</Text>
                        </View>
                      ) : mapped.tone === "danger" ? (
                        <View style={styles.badgeDanger}>
                          <ShieldAlertIcon size={13} color={colors.guardRejectText} />
                          <Text style={styles.badgeDangerText}>Ditolak</Text>
                        </View>
                      ) : null}
                    </View>
                    <Text
                      style={[
                        styles.logTitle,
                        mapped.isGuardRejection && styles.dangerText,
                      ]}
                    >
                      {mapped.title}
                    </Text>
                    <Text
                      style={[
                        styles.logDetail,
                        mapped.isGuardRejection && styles.dangerText,
                      ]}
                    >
                      {mapped.detail}
                    </Text>
                  </View>
                );
              })}
            </View>
          )}
        </ScrollView>

        <View style={styles.stickyFooter}>
          <Pressable
            onPress={() => void handleCancel()}
            accessibilityRole="button"
            style={({ pressed }) => [styles.secondaryCta, pressed && styles.pressed]}
          >
            <Text style={styles.secondaryCtaText}>Batalkan Pencarian</Text>
          </Pressable>
        </View>
      </View>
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
  mapSection: {
    height: "28%",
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
  sheet: {
    flex: 1,
    backgroundColor: colors.ivoryPaper,
    borderTopLeftRadius: radii.sheet,
    borderTopRightRadius: radii.sheet,
    borderTopWidth: 1,
    borderColor: colors.sandBorder,
    paddingTop: spacing.sm,
    gap: spacing.sm,
  },
  dragHandle: {
    alignSelf: "center",
    width: 36,
    height: 4,
    borderRadius: radii.pill,
    backgroundColor: colors.sandBorder,
  },
  sheetHeader: {
    paddingHorizontal: spacing.lg,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
  },
  heading: {
    fontFamily: fonts.sansBold,
    fontSize: 20,
    color: colors.charcoalPlum,
  },
  tagline: {
    fontFamily: fonts.sansRegular,
    fontSize: 13,
    color: colors.mutedPlumSlate,
  },
  timerPill: {
    backgroundColor: colors.warmStone,
    borderColor: colors.sandBorder,
    borderWidth: 1,
    borderRadius: radii.pill,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
  },
  timerText: {
    fontFamily: fonts.monoBold,
    fontSize: 13,
    color: colors.charcoalPlum,
  },
  lockedPill: {
    marginHorizontal: spacing.lg,
    backgroundColor: colors.cleanWhite,
    borderColor: colors.sandBorder,
    borderWidth: 1,
    borderRadius: radii.input,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  lockedInline: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  lockedLabel: {
    fontFamily: fonts.sansSemiBold,
    fontSize: 13,
    color: colors.charcoalPlum,
  },
  logScroll: {
    flex: 1,
    paddingHorizontal: spacing.lg,
  },
  logContent: {
    paddingBottom: spacing.md,
  },
  logCard: {
    backgroundColor: colors.cleanWhite,
    borderColor: colors.sandBorder,
    borderWidth: 1,
    borderRadius: radii.card,
    padding: spacing.md,
  },
  logRow: {
    paddingVertical: spacing.sm,
    gap: 4,
  },
  logDivider: {
    borderTopWidth: 1,
    borderTopColor: colors.sandBorder,
  },
  logRowDanger: {
    backgroundColor: colors.guardRejectBg,
    borderRadius: radii.input,
    paddingHorizontal: spacing.sm,
    marginVertical: spacing.xs,
  },
  logMetaRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: spacing.sm,
  },
  logOffset: {
    fontFamily: fonts.monoMedium,
    fontSize: 12,
    color: colors.mutedPlumSlate,
  },
  logTitle: {
    fontFamily: fonts.sansBold,
    fontSize: 14,
    color: colors.charcoalPlum,
  },
  logDetail: {
    fontFamily: fonts.sansRegular,
    fontSize: 13,
    color: colors.mutedPlumSlate,
    lineHeight: 19,
  },
  dangerText: {
    color: colors.guardRejectText,
  },
  badgeSuccess: {
    backgroundColor: colors.wingForestBg,
    borderRadius: radii.pill,
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  badgeSuccessText: {
    fontFamily: fonts.sansSemiBold,
    fontSize: 12,
    color: colors.wingForestText,
  },
  badgeDanger: {
    backgroundColor: colors.cleanWhite,
    borderColor: colors.guardRejectText,
    borderWidth: 1,
    borderRadius: radii.pill,
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  badgeDangerText: {
    fontFamily: fonts.sansSemiBold,
    fontSize: 12,
    color: colors.guardRejectText,
  },
  amberNotice: {
    marginHorizontal: spacing.lg,
    backgroundColor: colors.warningAmberBg,
    borderColor: colors.beakGold,
    borderWidth: 1,
    borderRadius: radii.input,
    padding: spacing.md,
  },
  amberNoticeText: {
    fontFamily: fonts.sansMedium,
    fontSize: 13,
    color: colors.warningAmberText,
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
  },
  primaryCtaText: {
    fontFamily: fonts.sansBold,
    fontSize: 15,
    color: colors.cleanWhite,
  },
  secondaryCta: {
    minHeight: touchTarget.min,
    borderRadius: radii.input,
    backgroundColor: colors.cleanWhite,
    borderColor: colors.charcoalPlum,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  secondaryCtaText: {
    fontFamily: fonts.sansBold,
    fontSize: 15,
    color: colors.charcoalPlum,
  },
  errorHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
  },
  brandInline: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
  },
  offlineBadge: {
    backgroundColor: colors.guardRejectBg,
    borderRadius: radii.pill,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
  },
  offlineBadgeText: {
    fontFamily: fonts.sansBold,
    fontSize: 12,
    color: colors.guardRejectText,
  },
  errorContainer: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.xl,
    alignItems: "center",
    gap: spacing.md,
  },
  errorHeading: {
    fontFamily: fonts.sansBold,
    fontSize: 22,
    color: colors.charcoalPlum,
    textAlign: "center",
  },
  errorSubtext: {
    fontFamily: fonts.sansRegular,
    fontSize: 15,
    color: colors.mutedPlumSlate,
    textAlign: "center",
    lineHeight: 22,
  },
  savedCard: {
    width: "100%",
    backgroundColor: colors.cleanWhite,
    borderColor: colors.sandBorder,
    borderWidth: 1,
    borderRadius: radii.input,
    padding: spacing.md,
    gap: 4,
  },
  savedMeta: {
    fontFamily: fonts.sansRegular,
    fontSize: 13,
    color: colors.mutedPlumSlate,
  },
  pressed: {
    opacity: 0.9,
    transform: [{ translateY: -1 }],
  },
});
