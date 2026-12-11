import React, { forwardRef, useCallback, useImperativeHandle, useMemo, useRef, useState } from "react";
import { Pressable, StyleSheet, Text, View, type StyleProp, type ViewStyle } from "react-native";
import { WebView, type WebViewMessageEvent, type WebViewProps } from "react-native-webview";
import type { LatLng } from "@/api/types";
import { buildAlbirdMapHtml, DEFAULT_MAP_CENTER } from "@/map/html";
import type {
  MapCommand,
  MapEvent,
  MapPinsPayload,
  MapRoutesPayload,
  MapUserPositionPayload,
} from "@/map/types";
import { colors, fonts, radii, spacing, touchTarget } from "@/theme/tokens";

export type AlbirdMapHandle = {
  setRoutes: (payload: MapRoutesPayload) => void;
  setPins: (payload: MapPinsPayload) => void;
  setUserPosition: (payload: MapUserPositionPayload) => void;
  focusPoint: (location: LatLng, zoom?: number) => void;
};

type AlbirdMapProps = {
  initialCenter?: LatLng;
  initialZoom?: number;
  style?: StyleProp<ViewStyle>;
  onMapPress?: (location: LatLng) => void;
  onReady?: () => void;
};

type WebViewHandle = {
  injectJavaScript: (script: string) => void;
};

const TypedWebView = WebView as unknown as React.ComponentType<
  WebViewProps & { ref?: React.Ref<WebViewHandle>; key?: React.Key }
>;

export const AlbirdMap = forwardRef<AlbirdMapHandle, AlbirdMapProps>(function AlbirdMap(
  { initialCenter = DEFAULT_MAP_CENTER, initialZoom = 13.5, style, onMapPress, onReady },
  ref,
) {
  const webViewRef = useRef<WebViewHandle>(null);
  const readyRef = useRef(false);
  const queueRef = useRef<MapCommand[]>([]);
  const [reloadSeed, setReloadSeed] = useState(0);
  const [loadError, setLoadError] = useState<string | null>(null);

  const html = useMemo(
    () => buildAlbirdMapHtml(initialCenter, initialZoom),
    // Keep initial HTML stable across rerenders unless user triggers explicit reload.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [reloadSeed],
  );

  const sendToWebView = useCallback((cmd: MapCommand) => {
    const serialized = JSON.stringify(cmd);
    if (!readyRef.current || !webViewRef.current) {
      queueRef.current.push(cmd);
      return;
    }
    webViewRef.current.injectJavaScript(`window.__albirdReceive(${serialized}); true;`);
  }, []);

  useImperativeHandle(
    ref,
    () => ({
      setRoutes: (payload) => sendToWebView({ type: "setRoutes", payload }),
      setPins: (payload) => sendToWebView({ type: "setPins", payload }),
      setUserPosition: (payload) => sendToWebView({ type: "setUserPosition", payload }),
      focusPoint: (location, zoom) => sendToWebView({ type: "focusPoint", payload: { location, ...(zoom ? { zoom } : {}) } }),
    }),
    [sendToWebView],
  );

  const handleMessage = useCallback(
    (event: WebViewMessageEvent) => {
      try {
        const msg = JSON.parse(event.nativeEvent.data) as MapEvent;
        if (msg.type === "ready") {
          readyRef.current = true;
          setLoadError(null);
          const pending = queueRef.current.splice(0);
          for (const cmd of pending) {
            webViewRef.current?.injectJavaScript(`window.__albirdReceive(${JSON.stringify(cmd)}); true;`);
          }
          onReady?.();
        } else if (msg.type === "mapPress") {
          onMapPress?.({ lat: msg.lat, lng: msg.lng });
        } else if (msg.type === "mapError") {
          setLoadError(msg.message);
        }
      } catch {
        // Ignore non-JSON messages from WebView internals.
      }
    },
    [onMapPress, onReady],
  );

  const handleReload = useCallback(() => {
    readyRef.current = false;
    setLoadError(null);
    setReloadSeed((s) => s + 1);
  }, []);

  return (
    <View style={[styles.container, style]}>
      <TypedWebView
        key={reloadSeed}
        ref={webViewRef}
        originWhitelist={["*"]}
        source={{ html }}
        style={styles.webview}
        javaScriptEnabled
        domStorageEnabled
        onMessage={handleMessage}
        onError={() => setLoadError("Peta gagal dimuat. Periksa koneksi internet untuk mengambil tile peta.")}
        testID="albird-map-webview"
      />

      {loadError ? (
        <View style={styles.errorOverlay}>
          <Text style={styles.errorTitle}>Peta belum siap</Text>
          <Text style={styles.errorText}>{loadError}</Text>
          <Pressable
            onPress={handleReload}
            style={({ pressed }) => [styles.retryButton, pressed && styles.retryButtonPressed]}
            accessibilityRole="button"
          >
            <Text style={styles.retryButtonText}>Muat Ulang Peta</Text>
          </Pressable>
        </View>
      ) : null}

      <View style={styles.attributionPill} pointerEvents="none">
        <Text style={styles.attributionText}>© OpenStreetMap · OpenFreeMap</Text>
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.ivoryPaper,
    overflow: "hidden",
  },
  webview: {
    flex: 1,
    backgroundColor: colors.ivoryPaper,
  },
  attributionPill: {
    position: "absolute",
    right: spacing.sm,
    bottom: spacing.sm,
    backgroundColor: "rgba(255, 255, 255, 0.92)",
    borderColor: colors.sandBorder,
    borderWidth: 1,
    borderRadius: radii.meter,
    paddingHorizontal: spacing.sm,
    paddingVertical: 3,
  },
  attributionText: {
    fontFamily: fonts.sansRegular,
    fontSize: 12,
    color: colors.charcoalPlum,
  },
  errorOverlay: {
    position: "absolute",
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: colors.ivoryPaper,
    alignItems: "center",
    justifyContent: "center",
    padding: spacing.xl,
    gap: spacing.sm,
  },
  errorTitle: {
    fontFamily: fonts.sansBold,
    fontSize: 18,
    color: colors.charcoalPlum,
  },
  errorText: {
    fontFamily: fonts.sansRegular,
    fontSize: 14,
    color: colors.mutedPlumSlate,
    textAlign: "center",
  },
  retryButton: {
    marginTop: spacing.sm,
    minHeight: touchTarget.min,
    paddingHorizontal: spacing.xl,
    borderRadius: radii.input,
    backgroundColor: colors.albirdCrimson,
    alignItems: "center",
    justifyContent: "center",
  },
  retryButtonPressed: {
    opacity: 0.9,
    transform: [{ translateY: -1 }],
  },
  retryButtonText: {
    fontFamily: fonts.sansBold,
    fontSize: 15,
    color: colors.cleanWhite,
  },
});
