export interface WeatherStation {
  id: string;
  name: string;
  lat: number;
  lng: number;
  temp: number;
  feelsLike: number;
  humidity: number;
  pressure: number;
  windSpeed: number;
  windDir: number;
  condition: string;
  conditionCode: number;
  visibility: number;
  cloudCover: number;
  type: "normal" | "storm" | "extreme" | "tropical";
  severity: "low" | "moderate" | "severe" | "extreme";
  icon: string;
  color: string;
}

export function msToKnots(ms: number): number {
  return Math.round(ms * 1.944);
}

export function windDirLabel(deg: number): string {
  const dirs = ["N","NNE","NE","ENE","E","ESE","SE","SSE","S","SSW","SW","WSW","W","WNW","NW","NNW"];
  return dirs[Math.round(deg / 22.5) % 16];
}

export function beaufortScale(ms: number): string {
  if (ms < 0.5) return "Calm";
  if (ms < 1.6) return "Light Air";
  if (ms < 3.4) return "Light Breeze";
  if (ms < 5.5) return "Gentle Breeze";
  if (ms < 8.0) return "Moderate Breeze";
  if (ms < 10.8) return "Fresh Breeze";
  if (ms < 13.9) return "Strong Breeze";
  if (ms < 17.2) return "Near Gale";
  if (ms < 20.8) return "Gale";
  if (ms < 24.5) return "Severe Gale";
  if (ms < 28.5) return "Storm";
  if (ms < 32.7) return "Violent Storm";
  return "Hurricane";
}

export function formatTemp(c: number): string {
  return `${c > 0 ? "+" : ""}${c}°C`;
}

export function pressureTrend(hpa: number): string {
  if (hpa < 980) return "⬇ Very Low";
  if (hpa < 1000) return "⬇ Low";
  if (hpa < 1013) return "→ Normal";
  if (hpa < 1025) return "⬆ High";
  return "⬆ Very High";
}

/** Create weather station icon — temperature bubble */
export function createWeatherIcon(temp: number, color: string, icon: string): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = 48;
  canvas.height = 36;
  const ctx = canvas.getContext("2d")!;

  ctx.clearRect(0, 0, 48, 36);

  // Background pill
  ctx.shadowColor = color;
  ctx.shadowBlur = 8;
  ctx.fillStyle = color + "33";
  ctx.strokeStyle = color + "88";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.roundRect(0, 0, 48, 36, 8);
  ctx.fill();
  ctx.stroke();

  // Reset shadow for text
  ctx.shadowBlur = 0;

  // Temperature text
  ctx.fillStyle = color;
  ctx.font = "bold 13px monospace";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(`${temp}°`, 24, 20);

  // Condition icon (small, top-left)
  ctx.font = "10px sans-serif";
  ctx.textAlign = "left";
  ctx.fillText(icon, 2, 12);

  return canvas;
}

/** Create storm vortex icon */
export function createStormIcon(color: string, category?: number): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = 40;
  canvas.height = 40;
  const ctx = canvas.getContext("2d")!;
  const cx = 20, cy = 20;

  ctx.clearRect(0, 0, 40, 40);
  ctx.shadowColor = color;
  ctx.shadowBlur = 12;

  // Spiral rings
  for (let i = 3; i >= 1; i--) {
    ctx.beginPath();
    ctx.arc(cx, cy, i * 6, 0, Math.PI * 2);
    ctx.strokeStyle = color + Math.floor(255 * (0.2 + i * 0.2)).toString(16).padStart(2, "0");
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }

  // Center eye
  ctx.beginPath();
  ctx.arc(cx, cy, 4, 0, Math.PI * 2);
  ctx.fillStyle = color;
  ctx.shadowBlur = 16;
  ctx.fill();

  // Category label
  if (category) {
    ctx.shadowBlur = 0;
    ctx.fillStyle = "#000";
    ctx.font = "bold 8px monospace";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(`C${category}`, cx, cy);
  }

  return canvas;
}
