import { router, useLocalSearchParams } from "expo-router";
import React, { useCallback, useEffect, useMemo, useRef } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { AlbirdMascot } from "@/components/AlbirdMascot";
import { CheckCircleIcon, ClockIcon, LockIcon } from "@/components/Icons";
import { AlbirdMap, type AlbirdMapHandle } from "@/map/AlbirdMap";
import { formatMinutes } from "@/plan/format";
import { resetDraftForNewPlan, usePlanStore } from "@/plan/session-store";
import { colors, fonts, radii, spacing, touchTarget } from "@/theme/tokens";

export default function ArrivedScreen() {
  const { planId } = useLocalSearchParams<{ planId: string }>();
  const { completedTrip, approvedPlan, plansById } = usePlanStore();
  const mapRef = useRef<AlbirdMapHandle>(null);

  const plan =
    completedTrip?.plan ??
    (approvedPlan?.id === planId ? approvedPlan : undefined) ??
    (planId ? plansById[planId]?.plan : undefined) ??
    null;

  const elapsedS = completedTrip?.elapsedS ?? plan?.route.durationS ?? 0;
  const visitedIds = useMemo(
    () => completedTrip?.visitedStopIds ?? plan?.stops.map((s) => s.place.id) ?? [],
    [completedTrip, plan],
  );

  const syncArrivalMap = useCallback(() => {
    if (!plan) return;
    const visitedSet = new Set(visitedIds);
    mapRef.current?.setRoutes({
      completedGeometry: plan.route.geometry,
      fitBounds: true,
    });
    mapRef.current?.setPins({
      origin: plan.origin,
      destination: plan.destination,
      stops: plan.stops.map((s, idx) => ({
        index: idx + 1,
        name: s.place.name,
        location: s.place.location,
        visited: visitedSet.has(s.place.id),
      })),
    });
    mapRef.current?.setUserPosition({
      location: plan.destination.location,
      follow: false,
    });
  }, [plan, visitedIds]);

  useEffect(() => {
    syncArrivalMap();
  }, [syncArrivalMap]);

  if (!plan) {
    return (
      <SafeAreaView style={styles.root} edges={["top", "bottom"]}>
        <View style={styles.fallbackWrap}>
          <AlbirdMascot pose="happy" size={88} />
          <Text style={styles.title}>Perjalanan Selesai</Text>
          <Pressable
            onPress={() => {
              resetDraftForNewPlan();
              router.replace("/");
            }}
            accessibilityRole="button"
            style={({ pressed }) => [styles.primaryCta, pressed && styles.pressed]}
          >
            <Text style={styles.primaryCtaText}>Buat Rencana Baru</Text>
          </Pressable>
        </View>
      </SafeAreaView>
    );
  }

  const budgetMin = Math.round(plan.detourBudgetS / 60);
  const actualDelayS = Math.max(0, elapsedS - plan.baseRoute.durationS);
  const withinBudget = actualDelayS <= plan.detourBudgetS + 30;
  const visitedNames = plan.stops
    .filter((s) => visitedIds.includes(s.place.id))
    .map((s) => s.place.name);

  return (
    <SafeAreaView style={styles.root} edges={["top", "bottom"]}>
      {/* Top 38% Completed Route Map */}
      <View style={styles.mapSection}>
        <AlbirdMap ref={mapRef} initialCenter={plan.destination.location} onReady={syncArrivalMap} />
      </View>

      {/* Bottom Sheet Trip Summary */}
      <View style={styles.sheet}>
        <View style={styles.dragHandle} />

        <ScrollView contentContainerStyle={styles.sheetContent} showsVerticalScrollIndicator={false}>
          <View style={styles.heroBlock}>
            <AlbirdMascot pose="happy" size={84} />
            <Text style={styles.title}>Tiba di Tujuan Terkunci</Text>
            <View style={styles.lockedDestRow}>
              <LockIcon size={15} color={colors.charcoalPlum} />
              <Text style={styles.destName}>{plan.destination.name}</Text>
            </View>

            <View style={[styles.statusPill, !withinBudget && styles.statusPillLate]}>
              {withinBudget ? (
                <CheckCircleIcon size={16} color={colors.wingForestText} />
              ) : (
                <ClockIcon size={16} color={colors.warningAmberText} />
              )}
              <Text style={[styles.statusPillText, !withinBudget && styles.statusPillTextLate]}>
                {withinBudget
                  ? `Tepat waktu dalam batas telat (+${formatMinutes(actualDelayS)} dari batas ${budgetMin} mnt)`
                  : `Tiba melewati batas awal (+${formatMinutes(actualDelayS)} vs batas ${budgetMin} mnt)`}
              </Text>
            </View>
          </View>

          {/* 3-Row Trip Summary Card */}
          <View style={styles.summaryCard}>
            <View style={styles.summaryRow}>
              <Text style={styles.summaryLabel}>Total durasi perjalanan</Text>
              <Text style={styles.summaryValue}>{formatMinutes(elapsedS)}</Text>
            </View>
            <View style={styles.divider} />
            <View style={styles.summaryRow}>
              <View style={styles.flex}>
                <Text style={styles.summaryLabel}>Singgahan dikunjungi</Text>
                {visitedNames.length > 0 ? (
                  <Text style={styles.summaryHint} numberOfLines={2}>
                    {visitedNames.join(", ")}
                  </Text>
                ) : null}
              </View>
              <Text style={styles.summaryValue}>
                {visitedNames.length} dari {plan.stops.length} titik
              </Text>
            </View>
            <View style={styles.divider} />
            <View style={styles.summaryRow}>
              <Text style={styles.summaryLabel}>Ketepatan tujuan</Text>
              <Text style={styles.summaryValueGreen}>0 m geser</Text>
            </View>
          </View>
        </ScrollView>

        <View style={styles.footer}>
          <Pressable
            onPress={() => {
              resetDraftForNewPlan();
              router.replace("/");
            }}
            accessibilityRole="button"
            style={({ pressed }) => [styles.primaryCta, pressed && styles.pressed]}
          >
            <Text style={styles.primaryCtaText}>Buat Rencana Baru</Text>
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
    flex: 0.38,
  },
  sheet: {
    flex: 0.62,
    backgroundColor: colors.ivoryPaper,
    borderTopLeftRadius: radii.sheet,
    borderTopRightRadius: radii.sheet,
    borderTopWidth: 1,
    borderColor: colors.sandBorder,
    paddingTop: spacing.sm,
  },
  dragHandle: {
    alignSelf: "center",
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.sandBorder,
    marginBottom: spacing.xs,
  },
  sheetContent: {
    paddingHorizontal: spacing.xl,
    paddingBottom: spacing.md,
    gap: spacing.lg,
  },
  heroBlock: {
    alignItems: "center",
    gap: spacing.xs,
  },
  title: {
    fontFamily: fonts.sansBold,
    fontSize: 22,
    color: colors.charcoalPlum,
    textAlign: "center",
  },
  lockedDestRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  destName: {
    fontFamily: fonts.sansSemiBold,
    fontSize: 15,
    color: colors.mutedPlumSlate,
  },
  statusPill: {
    marginTop: spacing.xs,
    backgroundColor: colors.wingForestBg,
    borderColor: colors.wingForestText,
    borderWidth: 1,
    borderRadius: radii.card,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  statusPillLate: {
    backgroundColor: colors.warningAmberBg,
    borderColor: colors.beakGold,
  },
  statusPillText: {
    fontFamily: fonts.sansSemiBold,
    fontSize: 13,
    color: colors.wingForestText,
    flexShrink: 1,
  },
  statusPillTextLate: {
    color: colors.warningAmberText,
  },
  summaryCard: {
    backgroundColor: colors.cleanWhite,
    borderColor: colors.sandBorder,
    borderWidth: 1,
    borderRadius: radii.card,
    padding: spacing.md,
    gap: spacing.md,
  },
  summaryRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: spacing.md,
  },
  divider: {
    height: 1,
    backgroundColor: colors.sandBorder,
  },
  summaryLabel: {
    fontFamily: fonts.sansMedium,
    fontSize: 14,
    color: colors.mutedPlumSlate,
  },
  summaryHint: {
    marginTop: 2,
    fontFamily: fonts.sansRegular,
    fontSize: 12,
    color: colors.mutedPlumSlate,
  },
  summaryValue: {
    fontFamily: fonts.monoBold,
    fontSize: 15,
    color: colors.charcoalPlum,
  },
  summaryValueGreen: {
    fontFamily: fonts.monoBold,
    fontSize: 15,
    color: colors.wingForestText,
  },
  footer: {
    paddingHorizontal: spacing.xl,
    paddingBottom: spacing.md,
    paddingTop: spacing.xs,
  },
  primaryCta: {
    minHeight: touchTarget.min,
    borderRadius: radii.input,
    backgroundColor: colors.albirdCrimson,
    paddingHorizontal: spacing.lg,
    alignItems: "center",
    justifyContent: "center",
  },
  primaryCtaText: {
    fontFamily: fonts.sansBold,
    fontSize: 16,
    color: colors.cleanWhite,
  },
  pressed: {
    opacity: 0.9,
    transform: [{ translateY: -1 }],
  },
  fallbackWrap: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: spacing.xl,
    gap: spacing.lg,
  },
});
