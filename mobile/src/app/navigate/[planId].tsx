import * as Location from "expo-location";
import { router, useLocalSearchParams } from "expo-router";
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { apiClient, ApiError } from "@/api/client";
import type { LatLng } from "@/api/types";
import { AlbirdPinIcon } from "@/components/AlbirdPinIcon";
import {
  AlertTriangleIcon,
  CheckCircleIcon,
  CompassIcon,
  CrosshairIcon,
  LockIcon,
  PauseIcon,
  PlayIcon,
  TurnArrowIcon,
} from "@/components/Icons";
import { AlbirdMap, type AlbirdMapHandle } from "@/map/AlbirdMap";
import {
  computeNavSnapshot,
  evaluateOffRoute,
  INITIAL_OFF_ROUTE_STATE,
  type OffRouteState,
} from "@/nav/engine";
import {
  interpolateAlongPolyline,
  offsetPerpendicularM,
  polylineLengthM,
  projectOnPolyline,
} from "@/nav/geo";
import { formatDistance, formatMinutes } from "@/plan/format";
import {
  resetDraftForNewPlan,
  setCompletedTrip,
  setRerouteNotice,
  usePlanStore,
} from "@/plan/session-store";
import { colors, fonts, radii, spacing, touchTarget } from "@/theme/tokens";

type SimSpeed = 1 | 5 | 15;
const SIM_SPEEDS: readonly SimSpeed[] = [1, 5, 15];
const TICK_MS = 500;

export default function NavigateScreen() {
  const { planId } = useLocalSearchParams<{ planId: string }>();
  const { approvedPlan, plansById, draft } = usePlanStore();
  const mapRef = useRef<AlbirdMapHandle>(null);

  const plan =
    (approvedPlan?.id === planId ? approvedPlan : undefined) ??
    (planId ? plansById[planId]?.plan : undefined) ??
    approvedPlan ??
    null;

  const [useSim, setUseSim] = useState(true);
  const [simPlaying, setSimPlaying] = useState(true);
  const [simSpeed, setSimSpeed] = useState<SimSpeed>(5);
  const [followCamera, setFollowCamera] = useState(true);
  const simAlongMRef = useRef(0);
  const [simDetourOffsetPos, setSimDetourOffsetPos] = useState<LatLng | null>(null);
  const [livePos, setLivePos] = useState<LatLng | null>(plan?.origin ?? null);
  const [bearing, setBearing] = useState(0);
  const [elapsedS, setElapsedS] = useState(0);
  const [clockMs, setClockMs] = useState(0);
  const [visitedStopIds, setVisitedStopIds] = useState<string[]>([]);
  const [offRoute, setOffRoute] = useState<OffRouteState>(INITIAL_OFF_ROUTE_STATE);
  const [bannerDismissed, setBannerDismissed] = useState(false);
  const [rerouting, setRerouting] = useState(false);
  const [rerouteError, setRerouteError] = useState<string | null>(null);

  const arrivedTriggeredRef = useRef(false);
  const lastPinSignatureRef = useRef("");

  const totalGeomM = useMemo(
    () => (plan ? Math.max(1, polylineLengthM(plan.route.geometry)) : 1),
    [plan],
  );

  // Sync clock reference and reset simulation distance when plan changes.
  useEffect(() => {
    simAlongMRef.current = 0;
    const syncTimer = setTimeout(() => setClockMs(Date.now()), 0);
    return () => clearTimeout(syncTimer);
  }, [plan?.id]);

  // Initial route & pins setup when map mounts or plan changes.
  const syncInitialMap = useCallback(() => {
    if (!plan) return;
    mapRef.current?.setRoutes({
      baseGeometry: plan.baseRoute.geometry,
      proposedGeometry: plan.route.geometry,
      fitBounds: true,
    });
    const visitedSet = new Set(visitedStopIds);
    const sig = visitedStopIds.join(",");
    lastPinSignatureRef.current = sig;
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
      location: livePos ?? plan.origin,
      bearing,
      follow: false,
    });
  }, [plan, visitedStopIds, livePos, bearing]);

  // Simulation loop along approved route geometry (500 ms cadence).
  useEffect(() => {
    if (!plan || !useSim || !simPlaying || offRoute.isOffRoute) return;

    const avgSpeedMs = totalGeomM / Math.max(60, plan.route.durationS);
    const timer = setInterval(() => {
      const dtS = (TICK_MS / 1000) * simSpeed;
      setElapsedS((prev) => prev + dtS);
      setClockMs(Date.now());
      const nextAlong = Math.min(totalGeomM, simAlongMRef.current + avgSpeedMs * dtS);
      simAlongMRef.current = nextAlong;
      const interp = interpolateAlongPolyline(plan.route.geometry, nextAlong);
      setLivePos(interp.location);
      setBearing(interp.bearing);
    }, TICK_MS);

    return () => clearInterval(timer);
  }, [plan, useSim, simPlaying, simSpeed, offRoute.isOffRoute, totalGeomM]);

  // Real foreground GPS tracking when user switches out of simulation mode.
  useEffect(() => {
    if (!plan || useSim) return;
    let cancelled = false;
    let sub: Location.LocationSubscription | undefined;

    const elapsedTimer = setInterval(() => {
      setElapsedS((prev) => prev + 1);
      setClockMs(Date.now());
    }, 1000);

    void (async () => {
      try {
        const perm = await Location.requestForegroundPermissionsAsync();
        if (perm.status !== "granted" || cancelled) return;
        sub = await Location.watchPositionAsync(
          {
            accuracy: Location.Accuracy.BestForNavigation,
            timeInterval: 1500,
            distanceInterval: 8,
          },
          (pos) => {
            if (cancelled) return;
            const loc: LatLng = {
              lat: pos.coords.latitude,
              lng: pos.coords.longitude,
            };
            const acc = pos.coords.accuracy ?? undefined;
            const proj = projectOnPolyline(loc, plan.route.geometry);
            setLivePos(loc);
            if (typeof pos.coords.heading === "number" && pos.coords.heading >= 0) {
              setBearing(pos.coords.heading);
            }
            setOffRoute((prev) => {
              const next = evaluateOffRoute(prev, {
                distanceFromRouteM: proj.distanceM,
                ...(acc !== undefined ? { accuracyM: acc } : {}),
              });
              if (next.isOffRoute && !prev.isOffRoute) {
                setBannerDismissed(false);
              }
              return next;
            });
          },
        );
      } catch {
        // Stay on simulation if device GPS throws.
      }
    })();

    return () => {
      cancelled = true;
      clearInterval(elapsedTimer);
      sub?.remove();
    };
  }, [plan, useSim]);

  const currentPosition = useMemo(
    () => simDetourOffsetPos ?? livePos ?? plan?.origin ?? { lat: -6.5971, lng: 106.806 },
    [simDetourOffsetPos, livePos, plan],
  );

  const snapshot = useMemo(() => {
    if (!plan) return null;
    return computeNavSnapshot(
      plan,
      currentPosition,
      visitedStopIds,
      clockMs > 0 ? clockMs : undefined,
    );
  }, [plan, currentPosition, visitedStopIds, clockMs]);

  // Sync visited stop ids, map polyline progress, chevron, and arrival trigger from snapshot.
  useEffect(() => {
    if (!plan || !snapshot) return;

    const nextSig = snapshot.visitedStopIds.join(",");
    if (nextSig !== visitedStopIds.join(",")) {
      const updateTimer = setTimeout(() => setVisitedStopIds(snapshot.visitedStopIds), 0);
      return () => clearTimeout(updateTimer);
    }

    mapRef.current?.setRoutes({
      baseGeometry: plan.baseRoute.geometry,
      completedGeometry: snapshot.completedGeometry,
      proposedGeometry: snapshot.remainingGeometry,
      fitBounds: false,
    });

    if (nextSig !== lastPinSignatureRef.current) {
      lastPinSignatureRef.current = nextSig;
      const visitedSet = new Set(snapshot.visitedStopIds);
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
    }

    mapRef.current?.setUserPosition({
      location: currentPosition,
      bearing,
      follow: followCamera,
    });

    if (snapshot.hasArrived && !arrivedTriggeredRef.current && !offRoute.isOffRoute) {
      arrivedTriggeredRef.current = true;
      setCompletedTrip({
        plan,
        elapsedS: Math.round(elapsedS),
        visitedStopIds: snapshot.visitedStopIds,
        arrivedAtMs: Date.now(),
      });
      router.replace({
        pathname: "/arrived/[planId]",
        params: { planId: plan.id },
      });
    }
    return undefined;
  }, [plan, snapshot, visitedStopIds, currentPosition, bearing, followCamera, elapsedS, offRoute.isOffRoute]);

  const handleSimulateOffRoute = useCallback(() => {
    if (!plan) return;
    const basePos = livePos ?? plan.origin;
    const shifted = offsetPerpendicularM(basePos, bearing, 125);
    setSimPlaying(false);
    setSimDetourOffsetPos(shifted);
    setBannerDismissed(false);
    setRerouteError(null);

    const proj = projectOnPolyline(shifted, plan.route.geometry);
    let nextState = INITIAL_OFF_ROUTE_STATE;
    for (let i = 0; i < 3; i++) {
      nextState = evaluateOffRoute(nextState, {
        distanceFromRouteM: proj.distanceM,
        accuracyM: 8,
      });
    }
    setOffRoute(nextState);
    mapRef.current?.setUserPosition({ location: shifted, bearing, follow: true });
  }, [plan, livePos, bearing]);

  const handleIgnoreOffRoute = useCallback(() => {
    setBannerDismissed(true);
    setSimDetourOffsetPos(null);
    setOffRoute(INITIAL_OFF_ROUTE_STATE);
    if (useSim) setSimPlaying(true);
  }, [useSim]);

  const handleReroute = useCallback(async () => {
    if (!plan || rerouting) return;
    setRerouting(true);
    setRerouteError(null);
    try {
      const res = await apiClient.createReroute({
        origin: currentPosition,
        rerouteFromPlanId: plan.id,
        visitedStopIds,
        elapsedS: Math.round(elapsedS),
        locale: "id",
      });
      setRerouteNotice(null);
      router.push({
        pathname: "/planning/[planId]",
        params: { planId: res.planId },
      });
    } catch (err) {
      if (err instanceof ApiError && err.status === 404) {
        // Fallback when original server plan disappeared after restart (Finding #7, Task 14).
        const remainingMin = Math.max(
          5,
          Math.min(60, Math.round((plan.baseRoute.durationS + plan.detourBudgetS - elapsedS) / 60) || 15),
        );
        try {
          const fresh = await apiClient.createPlan({
            origin: currentPosition,
            destination: plan.destination,
            mode: plan.mode,
            detourBudgetMin: remainingMin,
            intent: draft.intent.trim() || plan.summary || "Lanjutkan ke tujuan",
            locale: "id",
          });
          setRerouteNotice(
            "Rencana lama sudah tidak tersedia di server. Albird menyusun rencana baru ke tujuan terkunci yang sama.",
          );
          router.push({
            pathname: "/planning/[planId]",
            params: { planId: fresh.planId },
          });
          return;
        } catch (fallbackErr) {
          setRerouteError(
            fallbackErr instanceof ApiError
              ? fallbackErr.userMessage
              : "Gagal menyusun rencana ulang pengganti.",
          );
        }
      } else {
        setRerouteError(
          err instanceof ApiError
            ? err.userMessage
            : "Gagal menghubungi server untuk menyusun rute ulang.",
        );
      }
    } finally {
      setRerouting(false);
    }
  }, [plan, rerouting, currentPosition, visitedStopIds, elapsedS, draft.intent]);

  if (!plan || !snapshot) {
    return (
      <SafeAreaView style={styles.root} edges={["top", "bottom"]}>
        <View style={styles.emptyState}>
          <AlbirdPinIcon size={40} />
          <Text style={styles.emptyTitle}>Rencana navigasi tidak ditemukan</Text>
          <Text style={styles.emptyBody}>
            Silakan buat rencana perjalanan baru dari layar utama.
          </Text>
          <Pressable
            onPress={() => {
              resetDraftForNewPlan();
              router.replace("/");
            }}
            accessibilityRole="button"
            style={({ pressed }) => [styles.primaryCta, pressed && styles.pressed]}
          >
            <Text style={styles.primaryCtaText}>Kembali ke Beranda</Text>
          </Pressable>
        </View>
      </SafeAreaView>
    );
  }

  const visitedSet = new Set(snapshot.visitedStopIds);
  const remainingUnvisitedCount = Math.max(0, plan.stops.length - snapshot.visitedStopIds.length);
  const showOffRouteBanner = offRoute.isOffRoute && !bannerDismissed;

  return (
    <SafeAreaView style={styles.root} edges={["top", "bottom"]}>
      {/* Top Charcoal Plum Turn-by-Turn Maneuver Banner */}
      <View style={styles.turnBanner}>
        <View style={styles.turnIconBox}>
          <TurnArrowIcon instruction={snapshot.activeStep.step.instruction} size={24} />
        </View>
        <View style={styles.flex}>
          <View style={styles.turnTopRow}>
            <Text style={styles.turnDistance}>
              {formatDistance(snapshot.activeStep.distanceToTurnM)}
            </Text>
            {snapshot.activeStep.step.name ? (
              <Text style={styles.streetBadge} numberOfLines={1}>
                {snapshot.activeStep.step.name}
              </Text>
            ) : null}
          </View>
          <Text style={styles.turnInstruction} numberOfLines={2}>
            {snapshot.activeStep.step.instruction}
          </Text>
          {snapshot.nextStop ? (
            <View style={styles.nextStopPill}>
              <Text style={styles.nextStopText} numberOfLines={1}>
                Berikutnya Singgahan {snapshot.nextStop.index}: {snapshot.nextStop.stop.place.name} (
                {formatDistance(snapshot.nextStop.distanceM)})
              </Text>
            </View>
          ) : null}
        </View>
      </View>

      {/* Center Full-Bleed Map + Floating Simulasi Bar */}
      <View style={styles.mapSection}>
        <AlbirdMap ref={mapRef} initialCenter={plan.origin} onReady={syncInitialMap} />

        {/* Right Floating Map Controls */}
        <View style={styles.rightControls}>
          <Pressable
            onPress={() => {
              setFollowCamera((v) => !v);
              mapRef.current?.focusPoint(currentPosition, 15);
            }}
            accessibilityRole="button"
            accessibilityLabel="Pusatkan peta ke posisi pengguna"
            style={({ pressed }) => [
              styles.mapFab,
              followCamera && styles.mapFabActive,
              pressed && styles.pressed,
            ]}
          >
            <CrosshairIcon
              size={18}
              color={followCamera ? colors.cleanWhite : colors.charcoalPlum}
            />
          </Pressable>
          <Pressable
            onPress={() => {
              setUseSim((prev) => {
                const next = !prev;
                if (next) {
                  setSimDetourOffsetPos(null);
                  setOffRoute(INITIAL_OFF_ROUTE_STATE);
                  setBannerDismissed(false);
                }
                return next;
              });
            }}
            accessibilityRole="button"
            style={({ pressed }) => [styles.gpsModePill, pressed && styles.pressed]}
          >
            <CompassIcon size={14} color={colors.charcoalPlum} />
            <Text style={styles.gpsModeText}>{useSim ? "Simulasi" : "GPS Asli"}</Text>
          </Pressable>
        </View>

        {/* Floating Simulation Bar */}
        {useSim ? (
          <View style={styles.simBar}>
            <View style={styles.simTopRow}>
              <Pressable
                onPress={() => {
                  setSimDetourOffsetPos(null);
                  setOffRoute(INITIAL_OFF_ROUTE_STATE);
                  setBannerDismissed(false);
                  setSimPlaying((p) => !p);
                }}
                accessibilityRole="button"
                style={({ pressed }) => [
                  styles.simPlayBtn,
                  !simPlaying && styles.simPlayBtnPaused,
                  pressed && styles.pressed,
                ]}
              >
                {simPlaying ? (
                  <PauseIcon size={14} color={colors.charcoalPlum} />
                ) : (
                  <PlayIcon size={14} color={colors.cleanWhite} />
                )}
                <Text
                  style={[
                    styles.simPlayText,
                    !simPlaying && { color: colors.cleanWhite },
                  ]}
                >
                  {simPlaying ? "Jeda Sim" : "Jalan Sim"}
                </Text>
              </Pressable>

              <View style={styles.speedGroup}>
                {SIM_SPEEDS.map((spd) => {
                  const active = simSpeed === spd;
                  return (
                    <Pressable
                      key={spd}
                      onPress={() => setSimSpeed(spd)}
                      accessibilityRole="button"
                      style={({ pressed }) => [
                        styles.speedChip,
                        active && styles.speedChipActive,
                        pressed && styles.pressed,
                      ]}
                    >
                      <Text
                        style={[
                          styles.speedChipText,
                          active && styles.speedChipTextActive,
                        ]}
                      >
                        {spd}x
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>

            <Pressable
              onPress={handleSimulateOffRoute}
              accessibilityRole="button"
              style={({ pressed }) => [styles.offRouteTestBtn, pressed && styles.pressed]}
            >
              <AlertTriangleIcon size={15} color={colors.warningAmberText} />
              <Text style={styles.offRouteTestText}>Simulasikan Keluar Jalur</Text>
            </Pressable>
          </View>
        ) : null}
      </View>

      {/* Task 14 Non-Destructive Off-Route HITL Gate */}
      {showOffRouteBanner ? (
        <View style={styles.offRouteCard}>
          <View style={styles.offRouteHeader}>
            <AlertTriangleIcon size={20} color={colors.warningAmberText} />
            <View style={styles.flex}>
              <Text style={styles.offRouteTitle}>
                Kamu keluar jalur ({offRoute.lastOffRouteM} m)
              </Text>
              <Text style={styles.offRouteSub}>
                Rute aktif belum diubah. Tujuan tetap terkunci di {plan.destination.name}. Tersisa{" "}
                {remainingUnvisitedCount} singgahan.
              </Text>
            </View>
          </View>

          {rerouteError ? (
            <Text style={styles.rerouteErrText}>{rerouteError}</Text>
          ) : null}

          <Pressable
            disabled={rerouting}
            onPress={() => void handleReroute()}
            accessibilityRole="button"
            style={({ pressed }) => [
              styles.primaryCta,
              rerouting && styles.ctaDisabled,
              pressed && !rerouting && styles.pressed,
            ]}
          >
            <Text style={styles.primaryCtaText} numberOfLines={1}>
              {rerouting ? "Menyusun Rute Ulang..." : `Susun Rute Ulang ke ${plan.destination.name}`}
            </Text>
          </Pressable>

          <Pressable
            disabled={rerouting}
            onPress={handleIgnoreOffRoute}
            accessibilityRole="button"
            style={({ pressed }) => [styles.secondaryCta, pressed && styles.pressed]}
          >
            <Text style={styles.secondaryCtaText}>Abaikan & Tetap di Rute Ini</Text>
          </Pressable>
        </View>
      ) : null}

      {/* Bottom Navigation Telemetry Sheet */}
      <View style={styles.sheet}>
        <View style={styles.dragHandle} />

        <View style={styles.telemetryRow}>
          <View style={styles.telemetryCell}>
            <Text style={styles.telemetryVal}>{formatMinutes(snapshot.remainingDurationS)}</Text>
            <Text style={styles.telemetryLabel}>Sisa waktu</Text>
          </View>
          <View style={styles.telemetryDivider} />
          <View style={styles.telemetryCell}>
            <Text style={styles.telemetryVal}>{formatDistance(snapshot.remainingDistanceM)}</Text>
            <Text style={styles.telemetryLabel}>Sisa jarak</Text>
          </View>
          <View style={styles.telemetryDivider} />
          <View style={styles.telemetryCell}>
            <Text style={styles.telemetryVal}>{snapshot.etaClock || "--:--"}</Text>
            <Text style={styles.telemetryLabel}>Perkiraan tiba</Text>
          </View>
        </View>

        <View style={styles.lockedRow}>
          <LockIcon size={15} color={colors.charcoalPlum} />
          <Text style={styles.lockedLabel} numberOfLines={1}>
            Tujuan Terkunci: {plan.destination.name}
          </Text>
        </View>

        {plan.stops.length > 0 ? (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.stepperRow}
          >
            {plan.stops.map((stop, idx) => {
              const visited = visitedSet.has(stop.place.id);
              return (
                <View
                  key={stop.place.id}
                  style={[styles.stepChip, visited && styles.stepChipVisited]}
                >
                  {visited ? (
                    <CheckCircleIcon size={15} color={colors.wingForestText} />
                  ) : (
                    <View style={styles.stepNumBadge}>
                      <Text style={styles.stepNumText}>{idx + 1}</Text>
                    </View>
                  )}
                  <Text
                    style={[styles.stepChipText, visited && styles.stepChipTextVisited]}
                    numberOfLines={1}
                  >
                    {stop.place.name}
                  </Text>
                </View>
              );
            })}
          </ScrollView>
        ) : null}

        <View style={styles.bottomActions}>
          <Pressable
            onPress={() => {
              resetDraftForNewPlan();
              router.replace("/");
            }}
            accessibilityRole="button"
            style={({ pressed }) => [styles.endTripBtn, pressed && styles.pressed]}
          >
            <Text style={styles.endTripText}>Akhiri</Text>
          </Pressable>
          <Pressable
            onPress={() => {
              setCompletedTrip({
                plan,
                elapsedS: Math.max(Math.round(elapsedS), Math.round(plan.route.durationS * snapshot.progressRatio)),
                visitedStopIds: snapshot.visitedStopIds,
                arrivedAtMs: Date.now(),
              });
              router.replace({
                pathname: "/arrived/[planId]",
                params: { planId: plan.id },
              });
            }}
            accessibilityRole="button"
            style={({ pressed }) => [styles.finishSimBtn, pressed && styles.pressed]}
          >
            <Text style={styles.finishSimText}>Selesaikan Perjalanan</Text>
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
  turnBanner: {
    marginHorizontal: spacing.md,
    marginTop: spacing.xs,
    backgroundColor: colors.charcoalPlum,
    borderRadius: radii.card,
    padding: spacing.md,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    elevation: 4,
    shadowColor: colors.charcoalPlum,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.2,
    shadowRadius: 6,
  },
  turnIconBox: {
    width: 48,
    height: 48,
    borderRadius: radii.input,
    backgroundColor: "rgba(255,255,255,0.14)",
    alignItems: "center",
    justifyContent: "center",
  },
  turnTopRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
  },
  turnDistance: {
    fontFamily: fonts.monoBold,
    fontSize: 19,
    color: colors.cleanWhite,
  },
  streetBadge: {
    flex: 1,
    fontFamily: fonts.sansMedium,
    fontSize: 12,
    color: colors.warmStone,
  },
  turnInstruction: {
    marginTop: 2,
    fontFamily: fonts.sansSemiBold,
    fontSize: 15,
    color: colors.cleanWhite,
  },
  nextStopPill: {
    marginTop: 6,
    alignSelf: "flex-start",
    backgroundColor: colors.beakGold,
    borderRadius: radii.chip,
    paddingHorizontal: spacing.sm,
    paddingVertical: 3,
  },
  nextStopText: {
    fontFamily: fonts.sansBold,
    fontSize: 12,
    color: colors.charcoalPlum,
  },
  mapSection: {
    flex: 1,
    marginTop: spacing.sm,
    position: "relative",
  },
  rightControls: {
    position: "absolute",
    top: spacing.md,
    right: spacing.md,
    alignItems: "flex-end",
    gap: spacing.sm,
  },
  mapFab: {
    width: touchTarget.min,
    height: touchTarget.min,
    borderRadius: radii.pill,
    backgroundColor: colors.cleanWhite,
    borderColor: colors.sandBorder,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
    elevation: 3,
  },
  mapFabActive: {
    backgroundColor: colors.albirdCrimson,
    borderColor: colors.albirdCrimson,
  },
  gpsModePill: {
    minHeight: 36,
    borderRadius: radii.pill,
    backgroundColor: colors.cleanWhite,
    borderColor: colors.sandBorder,
    borderWidth: 1,
    paddingHorizontal: spacing.md,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    elevation: 2,
  },
  gpsModeText: {
    fontFamily: fonts.sansSemiBold,
    fontSize: 12,
    color: colors.charcoalPlum,
  },
  simBar: {
    position: "absolute",
    left: spacing.md,
    bottom: spacing.lg + 10,
    backgroundColor: "rgba(255,255,255,0.96)",
    borderColor: colors.sandBorder,
    borderWidth: 1,
    borderRadius: radii.card,
    padding: spacing.sm,
    gap: spacing.xs,
    elevation: 4,
    shadowColor: colors.charcoalPlum,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.14,
    shadowRadius: 6,
  },
  simTopRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xs,
  },
  simPlayBtn: {
    minHeight: 44,
    paddingHorizontal: spacing.md,
    borderRadius: radii.input,
    backgroundColor: colors.warmStone,
    borderColor: colors.sandBorder,
    borderWidth: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  simPlayBtnPaused: {
    backgroundColor: colors.charcoalPlum,
    borderColor: colors.charcoalPlum,
  },
  simPlayText: {
    fontFamily: fonts.sansBold,
    fontSize: 13,
    color: colors.charcoalPlum,
  },
  speedGroup: {
    flexDirection: "row",
    gap: 4,
  },
  speedChip: {
    minWidth: 44,
    minHeight: 44,
    borderRadius: radii.input,
    backgroundColor: colors.cleanWhite,
    borderColor: colors.sandBorder,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 8,
  },
  speedChipActive: {
    backgroundColor: colors.charcoalPlum,
    borderColor: colors.charcoalPlum,
  },
  speedChipText: {
    fontFamily: fonts.monoBold,
    fontSize: 13,
    color: colors.charcoalPlum,
  },
  speedChipTextActive: {
    color: colors.cleanWhite,
  },
  offRouteTestBtn: {
    minHeight: 44,
    borderRadius: radii.input,
    backgroundColor: colors.warningAmberBg,
    borderColor: colors.beakGold,
    borderWidth: 1,
    paddingHorizontal: spacing.md,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
  },
  offRouteTestText: {
    fontFamily: fonts.sansBold,
    fontSize: 13,
    color: colors.warningAmberText,
  },
  offRouteCard: {
    marginHorizontal: spacing.md,
    marginTop: spacing.sm,
    backgroundColor: colors.warningAmberBg,
    borderColor: colors.beakGold,
    borderWidth: 1.5,
    borderRadius: radii.card,
    padding: spacing.md,
    gap: spacing.sm,
  },
  offRouteHeader: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: spacing.sm,
  },
  offRouteTitle: {
    fontFamily: fonts.sansBold,
    fontSize: 15,
    color: colors.warningAmberText,
  },
  offRouteSub: {
    marginTop: 2,
    fontFamily: fonts.sansRegular,
    fontSize: 13,
    color: colors.charcoalPlum,
  },
  rerouteErrText: {
    fontFamily: fonts.sansSemiBold,
    fontSize: 13,
    color: colors.guardRejectText,
  },
  sheet: {
    backgroundColor: colors.ivoryPaper,
    borderTopLeftRadius: radii.sheet,
    borderTopRightRadius: radii.sheet,
    borderTopWidth: 1,
    borderColor: colors.sandBorder,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
    paddingBottom: spacing.md,
    gap: spacing.sm,
  },
  dragHandle: {
    alignSelf: "center",
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.sandBorder,
  },
  telemetryRow: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.cleanWhite,
    borderColor: colors.sandBorder,
    borderWidth: 1,
    borderRadius: radii.card,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.xs,
  },
  telemetryCell: {
    flex: 1,
    alignItems: "center",
  },
  telemetryDivider: {
    width: 1,
    height: 28,
    backgroundColor: colors.sandBorder,
  },
  telemetryVal: {
    fontFamily: fonts.monoBold,
    fontSize: 16,
    color: colors.charcoalPlum,
  },
  telemetryLabel: {
    fontFamily: fonts.sansRegular,
    fontSize: 12,
    color: colors.mutedPlumSlate,
  },
  lockedRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: colors.warmStone,
    borderColor: colors.sandBorder,
    borderWidth: 1,
    borderRadius: radii.chip,
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
  },
  lockedLabel: {
    flex: 1,
    fontFamily: fonts.sansSemiBold,
    fontSize: 13,
    color: colors.charcoalPlum,
  },
  stepperRow: {
    gap: spacing.sm,
    paddingVertical: 2,
  },
  stepChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: colors.cleanWhite,
    borderColor: colors.sandBorder,
    borderWidth: 1,
    borderRadius: radii.chip,
    paddingHorizontal: spacing.sm,
    paddingVertical: 6,
    maxWidth: 210,
  },
  stepChipVisited: {
    backgroundColor: colors.wingForestBg,
    borderColor: colors.wingForestText,
  },
  stepNumBadge: {
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: colors.albirdCrimson,
    alignItems: "center",
    justifyContent: "center",
  },
  stepNumText: {
    fontFamily: fonts.monoBold,
    fontSize: 11,
    color: colors.cleanWhite,
  },
  stepChipText: {
    fontFamily: fonts.sansMedium,
    fontSize: 12,
    color: colors.charcoalPlum,
  },
  stepChipTextVisited: {
    color: colors.wingForestText,
    fontFamily: fonts.sansBold,
  },
  bottomActions: {
    flexDirection: "row",
    gap: spacing.sm,
  },
  endTripBtn: {
    minHeight: touchTarget.min,
    paddingHorizontal: spacing.lg,
    borderRadius: radii.input,
    backgroundColor: colors.cleanWhite,
    borderColor: colors.charcoalPlum,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  endTripText: {
    fontFamily: fonts.sansBold,
    fontSize: 14,
    color: colors.charcoalPlum,
  },
  finishSimBtn: {
    flex: 1,
    minHeight: touchTarget.min,
    paddingHorizontal: spacing.md,
    borderRadius: radii.input,
    backgroundColor: colors.warmStone,
    borderColor: colors.sandBorder,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  finishSimText: {
    fontFamily: fonts.sansSemiBold,
    fontSize: 14,
    color: colors.charcoalPlum,
  },
  primaryCta: {
    minHeight: touchTarget.min,
    borderRadius: radii.input,
    backgroundColor: colors.albirdCrimson,
    paddingHorizontal: spacing.md,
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
    paddingHorizontal: spacing.md,
  },
  secondaryCtaText: {
    fontFamily: fonts.sansBold,
    fontSize: 14,
    color: colors.charcoalPlum,
  },
  ctaDisabled: {
    opacity: 0.55,
  },
  pressed: {
    opacity: 0.9,
    transform: [{ translateY: -1 }],
  },
  emptyState: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: spacing.xl,
    gap: spacing.md,
  },
  emptyTitle: {
    fontFamily: fonts.sansBold,
    fontSize: 18,
    color: colors.charcoalPlum,
    textAlign: "center",
  },
  emptyBody: {
    fontFamily: fonts.sansRegular,
    fontSize: 14,
    color: colors.mutedPlumSlate,
    textAlign: "center",
  },
});
