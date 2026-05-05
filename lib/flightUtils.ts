import type { Flight } from "./WorldViewContext";

/** Convert meters/sec to knots */
export function msToKnots(ms: number): number {
  return Math.round(ms * 1.944);
}

/** Convert meters to feet */
export function mToFeet(m: number): number {
  return Math.round(m * 3.281);
}

/** Cesium heading from true_track degrees */
export function trackToHeading(track: number): number {
  return ((track % 360) + 360) % 360;
}

/** Get altitude tier color for a flight */
export function altitudeColor(alt: number | null): string {
  if (alt === null) return "#ffffff";
  if (alt > 10000) return "#00f5ff"; // Cruising — cyan
  if (alt > 5000) return "#00ff88"; // Mid — green
  if (alt > 2000) return "#ffb800"; // Approach — amber
  return "#ff3b3b"; // Low — red
}

/** Flag emoji from country name (approximate) */
export function countryToFlag(country: string): string {
  const map: Record<string, string> = {
    "United States": "🇺🇸",
    "United Kingdom": "🇬🇧",
    Germany: "🇩🇪",
    France: "🇫🇷",
    China: "🇨🇳",
    Russia: "🇷🇺",
    Japan: "🇯🇵",
    India: "🇮🇳",
    Canada: "🇨🇦",
    Australia: "🇦🇺",
    Brazil: "🇧🇷",
    Netherlands: "🇳🇱",
    Spain: "🇪🇸",
    Turkey: "🇹🇷",
    "United Arab Emirates": "🇦🇪",
    Singapore: "🇸🇬",
    "South Korea": "🇰🇷",
  };
  return map[country] || "🌐";
}

/** Detect potentially interesting squawk codes */
export function squawkAlert(squawk: string | null): {
  label: string;
  color: string;
} | null {
  if (!squawk) return null;
  const alerts: Record<string, { label: string; color: string }> = {
    "7700": { label: "EMERGENCY", color: "#ff3b3b" },
    "7600": { label: "RADIO FAIL", color: "#ffb800" },
    "7500": { label: "HIJACK", color: "#ff3b3b" },
    "7777": { label: "MILITARY INTERCEPT", color: "#ff3b3b" },
    "0000": { label: "TRANSPONDER TEST", color: "#00f5ff" },
  };
  return alerts[squawk] || null;
}

/** Estimate vertical rate label */
export function verticalRateLabel(vr: number | null): string {
  if (vr === null) return "—";
  if (vr > 2) return `↑ ${Math.abs(Math.round(vr * 196))} fpm`;
  if (vr < -2) return `↓ ${Math.abs(Math.round(vr * 196))} fpm`;
  return "→ Level";
}

/** Group flights by country */
export function flightsByCountry(
  flights: Flight[]
): Record<string, number> {
  return flights.reduce(
    (acc, f) => {
      acc[f.origin_country] = (acc[f.origin_country] || 0) + 1;
      return acc;
    },
    {} as Record<string, number>
  );
}
