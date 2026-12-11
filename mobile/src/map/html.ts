import type { LatLng } from "@/api/types";
import { MAPLIBRE_CSS, MAPLIBRE_JS } from "@/map/maplibre-bundle";
import { colors } from "@/theme/tokens";

export const OPENFREEMAP_STYLE_URL = "https://tiles.openfreemap.org/styles/liberty";
export const DEFAULT_MAP_CENTER: LatLng = { lat: -6.5971, lng: 106.806 };

const BIRD_PIN_SVG = `<svg width="34" height="38" viewBox="0 0 32 36" xmlns="http://www.w3.org/2000/svg"><path d="M18.5 5.5L22.5 2.5C23.5 4.2 22.8 6.4 21 7.2Z" fill="${colors.albirdWingDarkRed}"/><path d="M8.5 19.5L13.5 33L18.5 23Z" fill="${colors.beakOrange}"/><circle cx="15.5" cy="15.2" r="10.2" fill="${colors.cleanWhite}"/><circle cx="15.5" cy="15.2" r="8.8" fill="${colors.albirdCrimson}"/><circle cx="15.5" cy="15" r="4.3" fill="${colors.cleanWhite}"/><circle cx="16.1" cy="15" r="2.3" fill="${colors.charcoalPlum}"/></svg>`;

/**
 * Generates self-contained MapLibre GL JS HTML for WebView.
 * MapLibre JS & CSS are bundled locally (zero CDN scripts).
 */
export function buildAlbirdMapHtml(
  initialCenter: LatLng = DEFAULT_MAP_CENTER,
  initialZoom = 13.5,
): string {
  return `<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
  <style>
    ${MAPLIBRE_CSS}
    html, body, #map {
      margin: 0;
      padding: 0;
      width: 100%;
      height: 100%;
      overflow: hidden;
      background-color: ${colors.ivoryPaper};
    }
    .albird-origin-dot {
      width: 16px;
      height: 16px;
      border-radius: 999px;
      background: ${colors.userGpsBlue};
      border: 3px solid ${colors.cleanWhite};
      box-shadow: 0 2px 6px rgba(58, 47, 58, 0.35);
    }
    .albird-stop-pin {
      width: 26px;
      height: 26px;
      border-radius: 999px;
      background: ${colors.albirdCrimson};
      color: ${colors.cleanWhite};
      border: 2.5px solid ${colors.cleanWhite};
      font-family: sans-serif;
      font-weight: 700;
      font-size: 13px;
      display: flex;
      align-items: center;
      justify-content: center;
      box-shadow: 0 2px 6px rgba(58, 47, 58, 0.35);
    }
    .albird-stop-pin-visited {
      background: ${colors.wingForestText};
    }
    .albird-user-chevron {
      width: 30px;
      height: 30px;
      display: flex;
      align-items: center;
      justify-content: center;
    }
    .albird-user-chevron svg {
      transition: transform 160ms linear;
    }
  </style>
</head>
<body>
  <div id="map"></div>
  <script>
    ${MAPLIBRE_JS}
  </script>
  <script>
    (function () {
      var READY_POSTED = false;
      function postToApp(obj) {
        var raw = JSON.stringify(obj);
        if (window.ReactNativeWebView && window.ReactNativeWebView.postMessage) {
          window.ReactNativeWebView.postMessage(raw);
        }
      }
      function markReady() {
        if (READY_POSTED) return;
        READY_POSTED = true;
        postToApp({ type: "ready" });
      }

      if (typeof maplibregl === "undefined") {
        postToApp({ type: "mapError", message: "MapLibre gagal dimuat di WebView." });
        return;
      }

      function toLngLatLine(coords) {
        if (!Array.isArray(coords)) return [];
        return coords.map(function (pt) { return [pt[1], pt[0]]; });
      }

      var emptyLine = { type: "FeatureCollection", features: [] };
      var map = new maplibregl.Map({
        container: "map",
        style: "${OPENFREEMAP_STYLE_URL}",
        center: [${initialCenter.lng}, ${initialCenter.lat}],
        zoom: ${initialZoom},
        attributionControl: false
      });

      var layersReady = false;
      function ensureRouteLayers() {
        if (layersReady) return;
        if (!map.getSource("base-route")) {
          map.addSource("base-route", { type: "geojson", data: emptyLine });
          map.addLayer({
            id: "base-route-line",
            type: "line",
            source: "base-route",
            layout: { "line-cap": "round", "line-join": "round" },
            paint: {
              "line-color": "${colors.baseRouteSlate}",
              "line-width": 4,
              "line-dasharray": [2, 2],
              "line-opacity": 0.9
            }
          });
        }
        if (!map.getSource("proposed-route")) {
          map.addSource("proposed-route", { type: "geojson", data: emptyLine });
          map.addLayer({
            id: "proposed-route-casing",
            type: "line",
            source: "proposed-route",
            layout: { "line-cap": "round", "line-join": "round" },
            paint: { "line-color": "${colors.cleanWhite}", "line-width": 8 }
          });
          map.addLayer({
            id: "proposed-route-line",
            type: "line",
            source: "proposed-route",
            layout: { "line-cap": "round", "line-join": "round" },
            paint: { "line-color": "${colors.albirdCrimson}", "line-width": 5 }
          });
        }
        if (!map.getSource("completed-route")) {
          map.addSource("completed-route", { type: "geojson", data: emptyLine });
          map.addLayer({
            id: "completed-route-line",
            type: "line",
            source: "completed-route",
            layout: { "line-cap": "round", "line-join": "round" },
            paint: { "line-color": "${colors.wingForestText}", "line-width": 5 }
          });
        }
        layersReady = true;
      }

      var pendingRoutes = null;
      function applyRoutes(payload) {
        if (!map.isStyleLoaded()) {
          pendingRoutes = payload;
          return;
        }
        ensureRouteLayers();
        function setLine(sourceId, geom) {
          var src = map.getSource(sourceId);
          if (!src) return;
          if (!geom || geom.length < 2) {
            src.setData(emptyLine);
            return;
          }
          src.setData({
            type: "FeatureCollection",
            features: [{
              type: "Feature",
              geometry: { type: "LineString", coordinates: toLngLatLine(geom) }
            }]
          });
        }
        setLine("base-route", payload.baseGeometry);
        setLine("proposed-route", payload.proposedGeometry);
        setLine("completed-route", payload.completedGeometry);

        if (payload.fitBounds !== false) {
          var allPts = [].concat(
            payload.baseGeometry || [],
            payload.proposedGeometry || [],
            payload.completedGeometry || []
          );
          if (allPts.length >= 2) {
            var bounds = new maplibregl.LngLatBounds();
            allPts.forEach(function (p) { bounds.extend([p[1], p[0]]); });
            map.fitBounds(bounds, { padding: 48, maxZoom: 15, duration: 400 });
          }
        }
      }

      var originMarker = null;
      var destMarker = null;
      var stopMarkers = [];
      var userMarker = null;

      function applyPins(payload) {
        if (originMarker) { originMarker.remove(); originMarker = null; }
        if (destMarker) { destMarker.remove(); destMarker = null; }
        stopMarkers.forEach(function (m) { m.remove(); });
        stopMarkers = [];

        if (payload.origin) {
          var el = document.createElement("div");
          el.className = "albird-origin-dot";
          originMarker = new maplibregl.Marker({ element: el })
            .setLngLat([payload.origin.lng, payload.origin.lat])
            .addTo(map);
        }
        if (Array.isArray(payload.stops)) {
          payload.stops.forEach(function (s) {
            var el = document.createElement("div");
            el.className = s.visited ? "albird-stop-pin albird-stop-pin-visited" : "albird-stop-pin";
            if (s.visited) {
              el.innerHTML = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none"><polyline points="5 12.5 10 17.5 19 7" stroke="#FFFFFF" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>';
            } else {
              el.textContent = String(s.index);
            }
            var marker = new maplibregl.Marker({ element: el })
              .setLngLat([s.location.lng, s.location.lat])
              .addTo(map);
            stopMarkers.push(marker);
          });
        }
        if (payload.destination) {
          var el = document.createElement("div");
          el.innerHTML = ${JSON.stringify(BIRD_PIN_SVG)};
          destMarker = new maplibregl.Marker({ element: el, anchor: "bottom" })
            .setLngLat([payload.destination.location.lng, payload.destination.location.lat])
            .addTo(map);
        }
      }

      function applyUserPosition(payload) {
        if (!payload.location) {
          if (userMarker) { userMarker.remove(); userMarker = null; }
          return;
        }
        if (!userMarker) {
          var el = document.createElement("div");
          el.className = "albird-user-chevron";
          el.innerHTML = '<svg width="26" height="26" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10" fill="${colors.cleanWhite}"/><path d="M12 4L18 18L12 15L6 18Z" fill="${colors.albirdCrimson}"/></svg>';
          userMarker = new maplibregl.Marker({ element: el })
            .setLngLat([payload.location.lng, payload.location.lat])
            .addTo(map);
        } else {
          userMarker.setLngLat([payload.location.lng, payload.location.lat]);
        }
        if (typeof payload.bearing === "number" && userMarker.getElement()) {
          var iconSvg = userMarker.getElement().querySelector("svg");
          if (iconSvg) {
            iconSvg.style.transform = "rotate(" + payload.bearing + "deg)";
          }
        }
        if (payload.follow) {
          map.easeTo({ center: [payload.location.lng, payload.location.lat], duration: 250 });
        }
      }

      window.__albirdReceive = function (cmd) {
        if (!cmd || !cmd.type) return;
        if (cmd.type === "setRoutes") applyRoutes(cmd.payload || {});
        else if (cmd.type === "setPins") applyPins(cmd.payload || {});
        else if (cmd.type === "setUserPosition") applyUserPosition(cmd.payload || {});
        else if (cmd.type === "focusPoint" && cmd.payload && cmd.payload.location) {
          map.easeTo({
            center: [cmd.payload.location.lng, cmd.payload.location.lat],
            zoom: cmd.payload.zoom || 14.5,
            duration: 350
          });
        }
      };

      function handleMessage(event) {
        try {
          var cmd = typeof event.data === "string" ? JSON.parse(event.data) : event.data;
          window.__albirdReceive(cmd);
        } catch (e) {}
      }
      window.addEventListener("message", handleMessage);
      document.addEventListener("message", handleMessage);

      map.on("load", function () {
        ensureRouteLayers();
        if (pendingRoutes) {
          applyRoutes(pendingRoutes);
          pendingRoutes = null;
        }
        markReady();
      });
      map.on("click", function (ev) {
        postToApp({ type: "mapPress", lat: ev.lngLat.lat, lng: ev.lngLat.lng });
      });
      map.on("error", function () {
        // Still mark ready if base canvas exists while offline so RN UI never stalls.
        markReady();
      });
      setTimeout(markReady, 1500);
    })();
  </script>
</body>
</html>`;
}
