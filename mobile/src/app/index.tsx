import * as Location from "expo-location";
import { router } from "expo-router";
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { apiClient, ApiError, type HealthResponse } from "@/api/client";
import type { LatLng, Place } from "@/api/types";
import { AlbirdMascot } from "@/components/AlbirdMascot";
import { AlbirdPinIcon } from "@/components/AlbirdPinIcon";
import { LockIcon } from "@/components/Icons";
import { AlbirdMap, type AlbirdMapHandle } from "@/map/AlbirdMap";
import {
  BUDGET_OPTIONS,
  hasIntentChip,
  INTENT_CHIPS,
  MODE_OPTIONS,
  QUICK_DESTINATIONS,
  toggleIntentChip,
  validatePlanForm,
} from "@/plan/form";
import { clearRevisionNote, updateDraft, usePlanStore } from "@/plan/session-store";
import { colors, fonts, radii, spacing, touchTarget } from "@/theme/tokens";

type HealthState =
  | { status: "checking" }
  | { status: "online"; health: HealthResponse }
  | { status: "offline"; message: string };

export default function PlanScreen() {
  const mapRef = useRef<AlbirdMapHandle>(null);
  const { draft } = usePlanStore();

  const [healthState, setHealthState] = useState<HealthState>({ status: "checking" });
  const [gpsDenied, setGpsDenied] = useState(false);
  const [pickingOrigin, setPickingOrigin] = useState(false);

  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<Place[]>([]);
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);

  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const syncMapPins = useCallback(
    (origin: LatLng, destination: { name: string; location: LatLng } | null) => {
      mapRef.current?.setRoutes({ baseGeometry: [], proposedGeometry: [], fitBounds: false });
      mapRef.current?.setPins({ origin, destination });
      mapRef.current?.focusPoint(destination ? destination.location : origin, destination ? 13 : 13.5);
    },
    [],
  );

  // Check server health & request foreground GPS once on mount.
  useEffect(() => {
    let active = true;

    void apiClient
      .getHealth()
      .then((health) => {
        if (active) setHealthState({ status: "online", health });
      })
      .catch((err) => {
        if (!active) return;
        const message = err instanceof ApiError ? err.userMessage : "Server tidak terjangkau.";
        setHealthState({ status: "offline", message });
      });

    void (async () => {
      try {
        const perm = await Location.requestForegroundPermissionsAsync();
        if (!active) return;
        if (perm.status !== "granted") {
          setGpsDenied(true);
          return;
        }
        const pos = await Location.getCurrentPositionAsync({
          accuracy: Location.Accuracy.Balanced,
        });
        if (!active) return;
        const gpsOrigin: LatLng = {
          lat: Number(pos.coords.latitude.toFixed(6)),
          lng: Number(pos.coords.longitude.toFixed(6)),
        };
        updateDraft({
          origin: gpsOrigin,
          originLabel: "Lokasi GPS saat ini",
          originSource: "gps",
        });
      } catch {
        if (active) setGpsDenied(true);
      }
    })();

    return () => {
      active = false;
    };
  }, []);

  // Keep map pins synced when origin or locked destination changes.
  useEffect(() => {
    syncMapPins(draft.origin, draft.destination);
  }, [draft.origin, draft.destination, syncMapPins]);

  // Debounced geocode search (400 ms per Task 10).
  const searchActive = !draft.destination && searchQuery.trim().length >= 2;
  useEffect(() => {
    const trimmed = searchQuery.trim();
    if (!searchActive) {
      return;
    }

    let cancelled = false;
    const timer = setTimeout(() => {
      setSearching(true);
      setSearchError(null);
      void apiClient
        .geocode(trimmed, draft.origin)
        .then((res) => {
          if (cancelled) return;
          setSearchResults(res.places);
          setSearching(false);
        })
        .catch((err) => {
          if (cancelled) return;
          setSearching(false);
          setSearchError(err instanceof ApiError ? err.userMessage : "Gagal mencari lokasi.");
        });
    }, 400);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [searchActive, searchQuery, draft.origin]);

  const handleMapReady = useCallback(() => {
    syncMapPins(draft.origin, draft.destination);
  }, [draft.origin, draft.destination, syncMapPins]);

  const handleMapPress = useCallback(
    (loc: LatLng) => {
      if (!pickingOrigin) return;
      updateDraft({
        origin: { lat: Number(loc.lat.toFixed(6)), lng: Number(loc.lng.toFixed(6)) },
        originLabel: `Titik peta (${loc.lat.toFixed(4)}, ${loc.lng.toFixed(4)})`,
        originSource: "manual",
      });
      setGpsDenied(false);
      setPickingOrigin(false);
    },
    [pickingOrigin],
  );

  const handleSelectPlace = useCallback((place: Place) => {
    updateDraft({
      destination: { name: place.name, location: place.location },
    });
    setSearchQuery("");
    setSearchResults([]);
    setSearchError(null);
    setSubmitError(null);
  }, []);

  const handleUnlockDestination = useCallback(() => {
    updateDraft({ destination: null });
    setSearchQuery("");
    setSearchResults([]);
    setSubmitError(null);
  }, []);

  const validation = useMemo(
    () =>
      validatePlanForm({
        origin: draft.origin,
        destination: draft.destination,
        detourBudgetMin: draft.detourBudgetMin,
        intent: draft.intent,
      }),
    [draft.origin, draft.destination, draft.detourBudgetMin, draft.intent],
  );

  const handleSubmit = useCallback(async () => {
    if (!validation.valid || !draft.destination || submitting) return;
    setSubmitting(true);
    setSubmitError(null);
    try {
      const created = await apiClient.createPlan({
        origin: draft.origin,
        destination: draft.destination,
        mode: draft.mode,
        detourBudgetMin: draft.detourBudgetMin,
        intent: draft.intent.trim(),
        locale: "id",
        ...(draft.revisionNote ? { revisionNote: draft.revisionNote } : {}),
      });
      clearRevisionNote();
      router.push({
        pathname: "/planning/[planId]",
        params: { planId: created.planId },
      });
    } catch (err) {
      setSubmitError(
        err instanceof ApiError
          ? err.userMessage
          : "Gagal mengirim permintaan rencana. Coba lagi.",
      );
    } finally {
      setSubmitting(false);
    }
  }, [validation.valid, draft, submitting]);

  const activeModeMeta = MODE_OPTIONS.find((m) => m.value === draft.mode);

  const bannerTone =
    healthState.status === "online"
      ? { bg: colors.wingForestBg, fg: colors.wingForestText, dot: colors.wingForestText }
      : healthState.status === "offline"
        ? { bg: colors.guardRejectBg, fg: colors.guardRejectText, dot: colors.guardRejectText }
        : { bg: colors.warningAmberBg, fg: colors.warningAmberText, dot: colors.warningAmberText };

  const bannerLabel =
    healthState.status === "online"
      ? healthState.health.mock
        ? "Server siap (mock)"
        : healthState.health.providers === "open-dev"
          ? "Peta & POI OSM Aktif"
          : "Server Langsung Siap"
      : healthState.status === "offline"
        ? "Server offline"
        : "Memeriksa...";

  return (
    <SafeAreaView style={styles.root} edges={["top", "bottom"]}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
      >
        {/* Top Map Viewport */}
        <View style={draft.destination ? styles.mapCompact : styles.mapExpanded}>
          <AlbirdMap
            ref={mapRef}
            initialCenter={draft.origin}
            onReady={handleMapReady}
            onMapPress={handleMapPress}
          />

          <View style={styles.brandPill}>
            <AlbirdPinIcon size={24} />
            <Text style={styles.brandText}>Albird Maps</Text>
          </View>

          <Pressable
            onPress={() => {
              setHealthState({ status: "checking" });
              void apiClient
                .getHealth()
                .then((health) => setHealthState({ status: "online", health }))
                .catch((err) =>
                  setHealthState({
                    status: "offline",
                    message: err instanceof ApiError ? err.userMessage : "Server tidak terjangkau.",
                  }),
                );
            }}
            accessibilityRole="button"
            accessibilityLabel="Status server Albird"
            style={({ pressed }) => [
              styles.statusPill,
              { backgroundColor: bannerTone.bg, borderColor: colors.sandBorder },
              pressed && styles.pressed,
            ]}
          >
            <View style={[styles.statusDot, { backgroundColor: bannerTone.dot }]} />
            <Text style={[styles.statusText, { color: bannerTone.fg }]}>{bannerLabel}</Text>
          </Pressable>

          {pickingOrigin ? (
            <View style={styles.pickBanner}>
              <Text style={styles.pickBannerText}>Ketuk peta untuk menetapkan titik asal</Text>
              <Pressable
                onPress={() => setPickingOrigin(false)}
                accessibilityRole="button"
                style={styles.pickCancelBtn}
              >
                <Text style={styles.pickCancelText}>Batal</Text>
              </Pressable>
            </View>
          ) : null}
        </View>

        {/* Bottom Form Sheet */}
        <View style={styles.sheet}>
          <View style={styles.dragHandle} />

          <ScrollView
            contentContainerStyle={styles.sheetContent}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            <View style={styles.heroRow}>
              <AlbirdMascot pose="idle" size={48} />
              <View style={styles.flex}>
                <Text style={styles.heading}>Mau ke mana?</Text>
                <Text style={styles.tagline}>Mampir tanpa telat.</Text>
              </View>
            </View>

            {/* Origin row */}
            <View style={styles.originCard}>
              <View style={styles.flex}>
                <Text style={styles.microLabel}>Titik asal</Text>
                <Text style={styles.originValue} numberOfLines={1}>
                  {draft.originLabel}
                </Text>
              </View>
              <Pressable
                onPress={() => setPickingOrigin((v) => !v)}
                accessibilityRole="button"
                style={({ pressed }) => [styles.inlineLinkBtn, pressed && styles.pressed]}
              >
                <Text style={styles.inlineLinkText}>
                  {pickingOrigin ? "Sedang pilih..." : "Pilih di peta"}
                </Text>
              </Pressable>
            </View>

            {gpsDenied && draft.originSource !== "manual" ? (
              <View style={styles.amberNotice}>
                <Text style={styles.amberNoticeText}>
                  Izin GPS belum aktif. Kamu bisa mengetuk Pilih di peta atau memakai titik awal Koridor Bogor.
                </Text>
              </View>
            ) : null}

            {/* Locked destination OR search input */}
            {draft.destination ? (
              <View style={styles.lockedCard}>
                <LockIcon size={18} color={colors.charcoalPlum} />
                <View style={styles.flex}>
                  <Text style={styles.lockedTag}>Tujuan Terkunci</Text>
                  <Text style={styles.lockedName}>{draft.destination.name}</Text>
                </View>
                <Pressable
                  onPress={handleUnlockDestination}
                  accessibilityRole="button"
                  style={({ pressed }) => [styles.inlineLinkBtn, pressed && styles.pressed]}
                >
                  <Text style={styles.inlineLinkText}>Ubah</Text>
                </Pressable>
              </View>
            ) : (
              <View style={styles.sectionBlock}>
                <Text style={styles.sectionTitle}>Tujuan akhir</Text>
                <TextInput
                  value={searchQuery}
                  onChangeText={(text) => {
                    setSearchQuery(text);
                    if (text.trim().length < 2) {
                      setSearchResults([]);
                      setSearching(false);
                      setSearchError(null);
                    }
                  }}
                  placeholder="Cari tujuan akhir..."
                  placeholderTextColor={colors.mutedPlumSlate}
                  style={styles.textInput}
                  returnKeyType="search"
                />

                {searchActive && searching ? (
                  <Text style={styles.helperText}>Mencari lokasi...</Text>
                ) : null}

                {searchActive && searchError ? (
                  <Text style={styles.errorText}>{searchError}</Text>
                ) : null}

                {searchActive && searchResults.length > 0 ? (
                  <View style={styles.resultsCard}>
                    {searchResults.map((place, idx) => (
                      <Pressable
                        key={place.id}
                        onPress={() => handleSelectPlace(place)}
                        accessibilityRole="button"
                        style={({ pressed }) => [
                          styles.resultRow,
                          idx > 0 && styles.resultDivider,
                          pressed && styles.pressedRow,
                        ]}
                      >
                        <Text style={styles.resultName}>{place.name}</Text>
                        {place.address ? (
                          <Text style={styles.resultAddr} numberOfLines={1}>
                            {place.address}
                          </Text>
                        ) : null}
                      </Pressable>
                    ))}
                  </View>
                ) : (
                  <View style={styles.wrapRow}>
                    {QUICK_DESTINATIONS.map((label) => (
                      <Pressable
                        key={label}
                        onPress={() => setSearchQuery(label)}
                        accessibilityRole="button"
                        style={({ pressed }) => [styles.chip, pressed && styles.pressed]}
                      >
                        <Text style={styles.chipText}>{label}</Text>
                      </Pressable>
                    ))}
                  </View>
                )}
              </View>
            )}

            {/* Mode Selector */}
            <View style={styles.sectionBlock}>
              <Text style={styles.sectionTitle}>Moda Perjalanan</Text>
              <View style={styles.modeRow}>
                {MODE_OPTIONS.map((opt) => {
                  const active = draft.mode === opt.value;
                  return (
                    <Pressable
                      key={opt.value}
                      onPress={() => updateDraft({ mode: opt.value })}
                      accessibilityRole="button"
                      style={({ pressed }) => [
                        styles.modeBtn,
                        active && styles.modeBtnActive,
                        pressed && styles.pressed,
                      ]}
                    >
                      <Text style={[styles.modeBtnText, active && styles.modeBtnTextActive]}>
                        {opt.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
              {activeModeMeta?.note ? (
                <Text style={styles.helperText}>{activeModeMeta.note}</Text>
              ) : null}
            </View>

            {/* Detour Budget */}
            <View style={styles.sectionBlock}>
              <View style={styles.sectionHeaderRow}>
                <Text style={styles.sectionTitle}>Anggaran Keterlambatan</Text>
                <Text style={styles.helperText}>Sudah termasuk waktu mampir</Text>
              </View>
              <View style={styles.wrapRow}>
                {BUDGET_OPTIONS.map((mins) => {
                  const active = draft.detourBudgetMin === mins;
                  return (
                    <Pressable
                      key={mins}
                      onPress={() => updateDraft({ detourBudgetMin: mins })}
                      accessibilityRole="button"
                      style={({ pressed }) => [
                        styles.budgetChip,
                        active && styles.chipActiveDark,
                        pressed && styles.pressed,
                      ]}
                    >
                      <Text style={[styles.budgetChipText, active && styles.chipTextActive]}>
                        {mins === 45 ? "45 mnt" : String(mins)}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>

            {/* Intent Chips & Input */}
            <View style={styles.sectionBlock}>
              <Text style={styles.sectionTitle}>Niat Singgah</Text>
              <View style={styles.wrapRow}>
                {INTENT_CHIPS.map((chip) => {
                  const active = hasIntentChip(draft.intent, chip);
                  return (
                    <Pressable
                      key={chip}
                      onPress={() =>
                        updateDraft({ intent: toggleIntentChip(draft.intent, chip) })
                      }
                      accessibilityRole="button"
                      style={({ pressed }) => [
                        styles.chip,
                        active && styles.chipActiveDark,
                        pressed && styles.pressed,
                      ]}
                    >
                      <Text style={[styles.chipText, active && styles.chipTextActive]}>
                        {chip}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
              <TextInput
                value={draft.intent}
                onChangeText={(text) => updateDraft({ intent: text })}
                placeholder="Contoh: sarapan bubur dan isi bensin sebelum kampus"
                placeholderTextColor={colors.mutedPlumSlate}
                multiline
                maxLength={500}
                style={[styles.textInput, styles.multilineInput]}
              />
            </View>

            {draft.revisionNote ? (
              <View style={styles.revisionBox}>
                <View style={styles.flex}>
                  <Text style={styles.revisionTitle}>Catatan revisi terlampir</Text>
                  <Text style={styles.amberNoticeText}>{draft.revisionNote}</Text>
                </View>
                <Pressable
                  onPress={clearRevisionNote}
                  accessibilityRole="button"
                  style={styles.inlineLinkBtn}
                >
                  <Text style={styles.inlineLinkText}>Hapus</Text>
                </Pressable>
              </View>
            ) : null}

            {submitError ? (
              <View style={styles.errorBox}>
                <Text style={styles.errorText}>{submitError}</Text>
              </View>
            ) : null}
          </ScrollView>

          <View style={styles.stickyFooter}>
            <Pressable
              disabled={!validation.valid || submitting}
              onPress={() => void handleSubmit()}
              accessibilityRole="button"
              style={({ pressed }) => [
                styles.primaryCta,
                (!validation.valid || submitting) && styles.primaryCtaDisabled,
                pressed && validation.valid && !submitting && styles.pressed,
              ]}
            >
              <Text
                style={[
                  styles.primaryCtaText,
                  (!validation.valid || submitting) && styles.primaryCtaTextDisabled,
                ]}
              >
                {submitting ? "Mengirim ke Agen..." : "Susun Rute Singgah"}
              </Text>
            </Pressable>
          </View>
        </View>
      </KeyboardAvoidingView>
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
  mapExpanded: {
    height: "38%",
    position: "relative",
  },
  mapCompact: {
    height: "30%",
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
    minHeight: 40,
  },
  brandText: {
    fontFamily: fonts.sansBold,
    fontSize: 14,
    color: colors.charcoalPlum,
  },
  statusPill: {
    position: "absolute",
    top: spacing.sm,
    right: spacing.md,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xs,
    borderWidth: 1,
    borderRadius: radii.pill,
    paddingHorizontal: spacing.md,
    minHeight: 40,
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: radii.pill,
  },
  statusText: {
    fontFamily: fonts.sansSemiBold,
    fontSize: 12,
  },
  pickBanner: {
    position: "absolute",
    left: spacing.md,
    right: spacing.md,
    bottom: spacing.xl + spacing.sm,
    backgroundColor: colors.charcoalPlum,
    borderRadius: radii.input,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: spacing.sm,
  },
  pickBannerText: {
    flex: 1,
    fontFamily: fonts.sansMedium,
    fontSize: 13,
    color: colors.cleanWhite,
  },
  pickCancelBtn: {
    minHeight: 36,
    paddingHorizontal: spacing.sm,
    justifyContent: "center",
  },
  pickCancelText: {
    fontFamily: fonts.sansBold,
    fontSize: 13,
    color: colors.beakGold,
  },
  sheet: {
    flex: 1,
    backgroundColor: colors.ivoryPaper,
    borderTopLeftRadius: radii.sheet,
    borderTopRightRadius: radii.sheet,
    borderTopWidth: 1,
    borderColor: colors.sandBorder,
  },
  dragHandle: {
    alignSelf: "center",
    marginTop: spacing.sm,
    width: 36,
    height: 4,
    borderRadius: radii.pill,
    backgroundColor: colors.sandBorder,
  },
  sheetContent: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
    paddingBottom: spacing.md,
    gap: spacing.md,
  },
  heroRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
  },
  heading: {
    fontFamily: fonts.sansBold,
    fontSize: 21,
    color: colors.charcoalPlum,
    letterSpacing: -0.4,
  },
  tagline: {
    fontFamily: fonts.sansRegular,
    fontSize: 14,
    color: colors.mutedPlumSlate,
  },
  originCard: {
    backgroundColor: colors.cleanWhite,
    borderColor: colors.sandBorder,
    borderWidth: 1,
    borderRadius: radii.input,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    minHeight: touchTarget.min,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
  },
  microLabel: {
    fontFamily: fonts.sansMedium,
    fontSize: 12,
    color: colors.mutedPlumSlate,
  },
  originValue: {
    fontFamily: fonts.sansSemiBold,
    fontSize: 14,
    color: colors.charcoalPlum,
  },
  inlineLinkBtn: {
    minHeight: touchTarget.min,
    paddingHorizontal: spacing.sm,
    justifyContent: "center",
  },
  inlineLinkText: {
    fontFamily: fonts.sansBold,
    fontSize: 14,
    color: colors.albirdCrimson,
  },
  lockedCard: {
    backgroundColor: colors.cleanWhite,
    borderColor: colors.albirdCrimson,
    borderWidth: 1.5,
    borderRadius: radii.card,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    minHeight: touchTarget.min,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
  },
  lockedTag: {
    fontFamily: fonts.sansBold,
    fontSize: 12,
    color: colors.albirdCrimson,
  },
  lockedName: {
    fontFamily: fonts.sansBold,
    fontSize: 17,
    color: colors.charcoalPlum,
  },
  sectionBlock: {
    gap: spacing.sm,
  },
  sectionHeaderRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: spacing.sm,
    flexWrap: "wrap",
  },
  sectionTitle: {
    fontFamily: fonts.sansBold,
    fontSize: 14,
    color: colors.charcoalPlum,
  },
  helperText: {
    fontFamily: fonts.sansRegular,
    fontSize: 12,
    color: colors.mutedPlumSlate,
  },
  textInput: {
    backgroundColor: colors.cleanWhite,
    borderColor: colors.sandBorder,
    borderWidth: 1,
    borderRadius: radii.input,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    minHeight: touchTarget.min,
    fontFamily: fonts.sansRegular,
    fontSize: 15,
    color: colors.charcoalPlum,
  },
  multilineInput: {
    minHeight: 72,
    textAlignVertical: "top",
    paddingTop: spacing.md,
  },
  resultsCard: {
    backgroundColor: colors.cleanWhite,
    borderColor: colors.sandBorder,
    borderWidth: 1,
    borderRadius: radii.input,
    overflow: "hidden",
  },
  resultRow: {
    minHeight: touchTarget.min,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    justifyContent: "center",
  },
  resultDivider: {
    borderTopWidth: 1,
    borderTopColor: colors.sandBorder,
  },
  resultName: {
    fontFamily: fonts.sansSemiBold,
    fontSize: 14,
    color: colors.charcoalPlum,
  },
  resultAddr: {
    fontFamily: fonts.sansRegular,
    fontSize: 12,
    color: colors.mutedPlumSlate,
  },
  wrapRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.sm,
  },
  modeRow: {
    flexDirection: "row",
    gap: spacing.sm,
  },
  modeBtn: {
    flex: 1,
    minHeight: touchTarget.min,
    backgroundColor: colors.warmStone,
    borderColor: colors.sandBorder,
    borderWidth: 1,
    borderRadius: radii.input,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: spacing.xs,
  },
  modeBtnActive: {
    backgroundColor: colors.cleanWhite,
    borderColor: colors.albirdCrimson,
    borderWidth: 2,
  },
  modeBtnText: {
    fontFamily: fonts.sansSemiBold,
    fontSize: 13,
    color: colors.mutedPlumSlate,
    textAlign: "center",
  },
  modeBtnTextActive: {
    color: colors.charcoalPlum,
  },
  chip: {
    minHeight: touchTarget.min,
    paddingHorizontal: spacing.md,
    backgroundColor: colors.cleanWhite,
    borderColor: colors.sandBorder,
    borderWidth: 1,
    borderRadius: radii.chip,
    justifyContent: "center",
    alignItems: "center",
  },
  budgetChip: {
    minHeight: touchTarget.min,
    minWidth: 56,
    paddingHorizontal: spacing.md,
    backgroundColor: colors.warmStone,
    borderColor: colors.sandBorder,
    borderWidth: 1,
    borderRadius: radii.chip,
    justifyContent: "center",
    alignItems: "center",
  },
  chipActiveDark: {
    backgroundColor: colors.charcoalPlum,
    borderColor: colors.charcoalPlum,
  },
  chipText: {
    fontFamily: fonts.sansMedium,
    fontSize: 14,
    color: colors.charcoalPlum,
  },
  budgetChipText: {
    fontFamily: fonts.monoSemiBold,
    fontSize: 14,
    color: colors.charcoalPlum,
  },
  chipTextActive: {
    color: colors.cleanWhite,
  },
  amberNotice: {
    backgroundColor: colors.warningAmberBg,
    borderColor: colors.beakGold,
    borderWidth: 1,
    borderRadius: radii.input,
    padding: spacing.md,
  },
  revisionBox: {
    backgroundColor: colors.warningAmberBg,
    borderColor: colors.beakGold,
    borderWidth: 1,
    borderRadius: radii.input,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
  },
  revisionTitle: {
    fontFamily: fonts.sansBold,
    fontSize: 12,
    color: colors.warningAmberText,
  },
  amberNoticeText: {
    fontFamily: fonts.sansMedium,
    fontSize: 13,
    color: colors.warningAmberText,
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
  },
  primaryCta: {
    minHeight: touchTarget.primaryCta,
    borderRadius: radii.input,
    backgroundColor: colors.albirdCrimson,
    alignItems: "center",
    justifyContent: "center",
  },
  primaryCtaDisabled: {
    backgroundColor: colors.warmStone,
  },
  primaryCtaText: {
    fontFamily: fonts.sansBold,
    fontSize: 15,
    color: colors.cleanWhite,
  },
  primaryCtaTextDisabled: {
    color: colors.mutedPlumSlate,
  },
  pressed: {
    opacity: 0.9,
    transform: [{ translateY: -1 }],
  },
  pressedRow: {
    backgroundColor: colors.warmStone,
  },
});
