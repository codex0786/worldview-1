export interface SpaceWeather {
  kpIndex: number;
  kpLevel: string;
  solarWindSpeed: number;
  solarWindDensity: number;
  magneticFieldBt: number;
  magneticFieldBz: number;
  xrayFlux: number;
  flareClass: string;
  auroraOval: { lat: number; lng: number; intensity: number }[];
  alertLevel: "none" | "watch" | "warning" | "alert";
  alerts: string[];
  updated: string;
}

export const KP_COLORS: Record<string, string> = {
  quiet:        "#00ff88",
  unsettled:    "#ffb800",
  active:       "#ff6b35",
  minor_storm:  "#ff3b3b",
  major_storm:  "#ff00ff",
  severe_storm: "#ffffff",
};

export const KP_LABELS: Record<string, string> = {
  quiet:        "Quiet",
  unsettled:    "Unsettled",
  active:       "Active",
  minor_storm:  "Minor Storm",
  major_storm:  "Major Storm",
  severe_storm: "Severe Storm",
};

export const ALERT_COLORS = {
  none:    "#00ff88",
  watch:   "#ffb800",
  warning: "#ff6b35",
  alert:   "#ff3b3b",
};

export function kpColor(kp: number): string {
  if (kp >= 8) return "#ffffff";
  if (kp >= 7) return "#ff00ff";
  if (kp >= 6) return "#ff3b3b";
  if (kp >= 5) return "#ff6b35";
  if (kp >= 4) return "#ffb800";
  return "#00ff88";
}

export function formatXrayFlux(flux: number): string {
  if (flux >= 1e-3) return `X${(flux / 1e-4).toFixed(1)}`;
  if (flux >= 1e-4) return `M${(flux / 1e-5).toFixed(1)}`;
  if (flux >= 1e-5) return `C${(flux / 1e-6).toFixed(1)}`;
  if (flux >= 1e-6) return `B${(flux / 1e-7).toFixed(1)}`;
  return `A${(flux / 1e-8).toFixed(1)}`;
}

export function auroraColor(intensity: number, alpha: number = 1): string {
  // Aurora transitions: green → yellow → red at high activity
  if (intensity > 0.7) return `rgba(255, 0, 255, ${alpha * intensity})`;
  if (intensity > 0.4) return `rgba(255, 100, 0, ${alpha * intensity})`;
  return `rgba(0, 255, 136, ${alpha * intensity})`;
}

/** Create aurora glow icon for a point on the oval */
export function createAuroraIcon(intensity: number): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = 32;
  canvas.height = 32;
  const ctx = canvas.getContext("2d")!;
  const cx = 16, cy = 16;

  const gradient = ctx.createRadialGradient(cx, cy, 0, cx, cy, 16);
  const color = intensity > 0.7 ? "255,0,255" : intensity > 0.4 ? "255,100,0" : "0,255,136";
  gradient.addColorStop(0, `rgba(${color},${0.8 * intensity})`);
  gradient.addColorStop(0.5, `rgba(${color},${0.4 * intensity})`);
  gradient.addColorStop(1, `rgba(${color},0)`);

  ctx.beginPath();
  ctx.ellipse(cx, cy, 16, 8, 0, 0, Math.PI * 2);
  ctx.fillStyle = gradient;
  ctx.fill();

  return canvas;
}

/** Create GPS jamming zone icon */
export function createJammingIcon(intensity: number): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = 40;
  canvas.height = 40;
  const ctx = canvas.getContext("2d")!;
  const cx = 20, cy = 20;

  // Pulsing interference pattern
  const colors = intensity > 0.75 ? "#ff0066" : intensity > 0.5 ? "#ff3b3b" : intensity > 0.25 ? "#ff6b35" : "#ffb800";

  for (let i = 3; i >= 0; i--) {
    const gradient = ctx.createRadialGradient(cx, cy, 0, cx, cy, (i + 1) * 5);
    gradient.addColorStop(0, colors + "44");
    gradient.addColorStop(1, colors + "00");
    ctx.beginPath();
    ctx.arc(cx, cy, (i + 1) * 5, 0, Math.PI * 2);
    ctx.fillStyle = gradient;
    ctx.fill();
  }

  // Center X symbol
  ctx.shadowColor = colors;
  ctx.shadowBlur = 8;
  ctx.strokeStyle = colors;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(cx - 6, cy - 6); ctx.lineTo(cx + 6, cy + 6);
  ctx.moveTo(cx + 6, cy - 6); ctx.lineTo(cx - 6, cy + 6);
  ctx.stroke();

  // Outer ring
  ctx.beginPath();
  ctx.arc(cx, cy, 12, 0, Math.PI * 2);
  ctx.strokeStyle = colors + "66";
  ctx.lineWidth = 1;
  ctx.stroke();

  return canvas;
}
