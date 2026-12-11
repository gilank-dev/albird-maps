import type { LatLng } from "@/api/types";

export type MapRoutesPayload = {
  baseGeometry?: [number, number][];
  proposedGeometry?: [number, number][];
  completedGeometry?: [number, number][];
  fitBounds?: boolean;
};

export type MapStopPin = {
  index: number;
  name: string;
  location: LatLng;
  visited?: boolean;
};

export type MapPinsPayload = {
  origin?: LatLng | null;
  destination?: { name: string; location: LatLng } | null;
  stops?: MapStopPin[];
};

export type MapUserPositionPayload = {
  location: LatLng | null;
  bearing?: number;
  follow?: boolean;
};

export type MapCommand =
  | { type: "setRoutes"; payload: MapRoutesPayload }
  | { type: "setPins"; payload: MapPinsPayload }
  | { type: "setUserPosition"; payload: MapUserPositionPayload }
  | { type: "focusPoint"; payload: { location: LatLng; zoom?: number } };

export type MapEvent =
  | { type: "ready" }
  | { type: "mapPress"; lat: number; lng: number }
  | { type: "mapError"; message: string };
