import React from "react";
import Svg, { Circle, Path, Polyline, Rect } from "react-native-svg";
import { colors } from "@/theme/tokens";

type IconProps = {
  size?: number;
  color?: string;
};

export function LockIcon({ size = 16, color = colors.charcoalPlum }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Rect x={4} y={11} width={16} height={10} rx={2.5} stroke={color} strokeWidth={2} />
      <Path d="M8 11V7.5a4 4 0 0 1 8 0V11" stroke={color} strokeWidth={2} strokeLinecap="round" />
    </Svg>
  );
}

export function SearchIcon({ size = 18, color = colors.mutedPlumSlate }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Circle cx={11} cy={11} r={7} stroke={color} strokeWidth={2} />
      <Path d="M20 20l-3.8-3.8" stroke={color} strokeWidth={2} strokeLinecap="round" />
    </Svg>
  );
}

export function CrosshairIcon({ size = 18, color = colors.charcoalPlum }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Circle cx={12} cy={12} r={7} stroke={color} strokeWidth={2} />
      <Path d="M12 2v3M12 19v3M2 12h3M19 12h3" stroke={color} strokeWidth={2} strokeLinecap="round" />
      <Circle cx={12} cy={12} r={2} fill={color} />
    </Svg>
  );
}

export function CompassIcon({ size = 18, color = colors.charcoalPlum }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Circle cx={12} cy={12} r={9} stroke={color} strokeWidth={2} />
      <Path d="M15.5 8.5l-2 5.5-5.5 2 2-5.5 5.5-2z" stroke={color} strokeWidth={1.8} strokeLinejoin="round" />
    </Svg>
  );
}

export function ClockIcon({ size = 16, color = colors.mutedPlumSlate }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Circle cx={12} cy={12} r={9} stroke={color} strokeWidth={2} />
      <Path d="M12 7v5l3.5 2" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  );
}

export function CheckCircleIcon({ size = 18, color = colors.wingForestText }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Circle cx={12} cy={12} r={9} stroke={color} strokeWidth={2} />
      <Polyline points="8.5 12.5 11 15 16 9.5" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  );
}

export function AlertTriangleIcon({ size = 18, color = colors.warningAmberText }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M10.3 3.9L2.2 18a2 2 0 0 0 1.7 3h16.2a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z"
        stroke={color}
        strokeWidth={2}
        strokeLinejoin="round"
      />
      <Path d="M12 9v4.5M12 17h.01" stroke={color} strokeWidth={2.2} strokeLinecap="round" />
    </Svg>
  );
}

export function ShieldCheckIcon({ size = 18, color = colors.wingForestText }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path d="M12 2.5l7.5 3v6c0 5-3.2 8.7-7.5 10-4.3-1.3-7.5-5-7.5-10v-6l7.5-3z" stroke={color} strokeWidth={2} strokeLinejoin="round" />
      <Polyline points="9 12.2 11.2 14.5 15.5 9.8" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  );
}

export function ShieldAlertIcon({ size = 18, color = colors.guardRejectText }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path d="M12 2.5l7.5 3v6c0 5-3.2 8.7-7.5 10-4.3-1.3-7.5-5-7.5-10v-6l7.5-3z" stroke={color} strokeWidth={2} strokeLinejoin="round" />
      <Path d="M12 8.5v4.5M12 16h.01" stroke={color} strokeWidth={2.2} strokeLinecap="round" />
    </Svg>
  );
}

export function MapPinIcon({ size = 18, color = colors.albirdCrimson }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M12 21s-6.5-6.1-6.5-11.2a6.5 6.5 0 1 1 13 0C18.5 14.9 12 21 12 21z"
        stroke={color}
        strokeWidth={2}
        strokeLinejoin="round"
      />
      <Circle cx={12} cy={9.8} r={2.3} stroke={color} strokeWidth={2} />
    </Svg>
  );
}

export function CloudIcon({ size = 18, color = colors.charcoalPlum }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M7 18h9.5a4 4 0 0 0 .5-7.97A5.5 5.5 0 0 0 6.3 9.2 3.8 3.8 0 0 0 7 18z"
        stroke={color}
        strokeWidth={2}
        strokeLinejoin="round"
      />
    </Svg>
  );
}

export function NavigationIcon({ size = 18, color = colors.charcoalPlum }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path d="M3 11l18-8-8 18-2.5-7.5L3 11z" stroke={color} strokeWidth={2} strokeLinejoin="round" />
    </Svg>
  );
}

export function PlayIcon({ size = 16, color = colors.cleanWhite }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path d="M7 5l12 7-12 7V5z" fill={color} />
    </Svg>
  );
}

export function PauseIcon({ size = 16, color = colors.charcoalPlum }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Rect x={6} y={5} width={4} height={14} rx={1} fill={color} />
      <Rect x={14} y={5} width={4} height={14} rx={1} fill={color} />
    </Svg>
  );
}

export function RefreshIcon({ size = 16, color = colors.charcoalPlum }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path d="M20 6v5h-5" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
      <Path d="M19 13a7 7 0 1 1-2-5.2L20 11" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  );
}

export function SlidersIcon({ size = 16, color = colors.charcoalPlum }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path d="M4 7h16M4 17h16" stroke={color} strokeWidth={2} strokeLinecap="round" />
      <Circle cx={9} cy={7} r={2.5} fill={colors.cleanWhite} stroke={color} strokeWidth={2} />
      <Circle cx={15} cy={17} r={2.5} fill={colors.cleanWhite} stroke={color} strokeWidth={2} />
    </Svg>
  );
}

export function TurnArrowIcon({
  instruction,
  size = 26,
  color = colors.cleanWhite,
}: {
  instruction: string;
  size?: number;
  color?: string;
}) {
  const lower = instruction.toLowerCase();
  if (/tiba|sampai/.test(lower)) {
    return <MapPinIcon size={size} color={color} />;
  }
  if (/putar balik|uturn/.test(lower)) {
    return (
      <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
        <Path d="M9 14l-4 4 4 4" stroke={color} strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" />
        <Path d="M5 18V9a5 5 0 0 1 10 0v9" stroke={color} strokeWidth={2.2} strokeLinecap="round" />
      </Svg>
    );
  }
  if (/kiri/.test(lower)) {
    return (
      <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
        <Path d="M9 5l-5 5 5 5" stroke={color} strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" />
        <Path d="M4 10h10a4 4 0 0 1 4 4v6" stroke={color} strokeWidth={2.2} strokeLinecap="round" />
      </Svg>
    );
  }
  if (/kanan/.test(lower)) {
    return (
      <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
        <Path d="M15 5l5 5-5 5" stroke={color} strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" />
        <Path d="M20 10H10a4 4 0 0 0-4 4v6" stroke={color} strokeWidth={2.2} strokeLinecap="round" />
      </Svg>
    );
  }
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path d="M12 4v16" stroke={color} strokeWidth={2.2} strokeLinecap="round" />
      <Path d="M7 9l5-5 5 5" stroke={color} strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  );
}
