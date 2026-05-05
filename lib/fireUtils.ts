export interface FireEvent {
  lat: number;
  lng: number;
  brightness: number;
  frp: number;
  confidence: string;
  satellite: string;
  acqDate: string;
  acqTime: string;
  intensity: "low" | "medium" | "high" | "extreme";
  color: string;
}

export const FIRE_COLORS = {
  low: "#ffb800",
  medium: "#ff6b35",
  high: "#ff3b3b",
  extreme: "#ff00ff",
};

export const FIRE_LABELS = {
  low: "Low",
  medium: "Moderate",
  high: "High",
  extreme: "Extreme",
};

/** Pixel size for fire dot based on intensity */
export function firePixelSize(intensity: FireEvent["intensity"]): number {
  return { low: 4, medium: 6, high: 9, extreme: 14 }[intensity];
}

/** Glow intensity for fire */
export function fireGlow(intensity: FireEvent["intensity"]): number {
  return { low: 4, medium: 8, high: 14, extreme: 20 }[intensity];
}

/** Create canvas fire icon */
export function createFireIcon(color: string, size: number): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  const dim = size * 4;
  canvas.width = dim;
  canvas.height = dim;
  const ctx = canvas.getContext("2d")!;
  const cx = dim / 2, cy = dim / 2;

  ctx.clearRect(0, 0, dim, dim);

  // Outer glow
  const gradient = ctx.createRadialGradient(cx, cy, 0, cx, cy, cx);
  gradient.addColorStop(0, color + "ff");
  gradient.addColorStop(0.4, color + "88");
  gradient.addColorStop(1, color + "00");

  ctx.beginPath();
  ctx.arc(cx, cy, cx, 0, Math.PI * 2);
  ctx.fillStyle = gradient;
  ctx.fill();

  // Core dot
  ctx.shadowColor = color;
  ctx.shadowBlur = size;
  ctx.beginPath();
  ctx.arc(cx, cy, size * 0.6, 0, Math.PI * 2);
  ctx.fillStyle = "#ffffff";
  ctx.fill();

  return canvas;
}

/** Format FRP value */
export function formatFRP(frp: number): string {
  if (frp > 1000) return `${(frp / 1000).toFixed(1)} GW`;
  return `${Math.round(frp)} MW`;
}

/** Stats from fire array */
export function fireStats(fires: FireEvent[]) {
  return {
    total: fires.length,
    extreme: fires.filter((f) => f.intensity === "extreme").length,
    high: fires.filter((f) => f.intensity === "high").length,
    medium: fires.filter((f) => f.intensity === "medium").length,
    low: fires.filter((f) => f.intensity === "low").length,
    totalFRP: fires.reduce((acc, f) => acc + (f.frp || 0), 0),
  };
}
