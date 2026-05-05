export interface Earthquake {
  id: string;
  lat: number;
  lng: number;
  depth: number;
  magnitude: number;
  magType: string;
  place: string;
  time: number;
  felt: number | null;
  alert: string | null;
  tsunami: number;
  sig: number;
  color: string;
  radius: number;
}

export function magLabel(mag: number): string {
  if (mag >= 8.0) return "Great";
  if (mag >= 7.0) return "Major";
  if (mag >= 6.0) return "Strong";
  if (mag >= 5.0) return "Moderate";
  if (mag >= 4.0) return "Light";
  if (mag >= 3.0) return "Minor";
  return "Micro";
}

export function depthLabel(km: number): string {
  if (km > 300) return "Deep focus";
  if (km > 70)  return "Intermediate";
  return "Shallow";
}

export function timeAgo(ms: number): string {
  const diff = Date.now() - ms;
  const m = Math.floor(diff / 60000);
  const h = Math.floor(m / 60);
  const d = Math.floor(h / 24);
  if (d > 0) return `${d}d ago`;
  if (h > 0) return `${h}h ago`;
  return `${m}m ago`;
}

export function createQuakeIcon(magnitude: number, color: string): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  const size = Math.max(magnitude * 8, 24);
  canvas.width = size * 2;
  canvas.height = size * 2;
  const ctx = canvas.getContext("2d")!;
  const cx = size, cy = size;

  ctx.clearRect(0, 0, size * 2, size * 2);

  // Outer pulse rings
  for (let i = 3; i >= 1; i--) {
    const r = size * (0.3 + i * 0.22);
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.strokeStyle = color + Math.floor(255 * (0.05 * i)).toString(16).padStart(2, "0");
    ctx.lineWidth = 1;
    ctx.stroke();
  }

  // Filled circle
  const gradient = ctx.createRadialGradient(cx, cy, 0, cx, cy, size * 0.5);
  gradient.addColorStop(0, color + "dd");
  gradient.addColorStop(1, color + "44");

  ctx.shadowColor = color;
  ctx.shadowBlur = 12;
  ctx.beginPath();
  ctx.arc(cx, cy, size * 0.45, 0, Math.PI * 2);
  ctx.fillStyle = gradient;
  ctx.fill();

  // Magnitude text
  ctx.shadowBlur = 0;
  ctx.fillStyle = "#000000cc";
  ctx.font = `bold ${Math.max(size * 0.4, 8)}px monospace`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(magnitude.toFixed(1), cx, cy);

  return canvas;
}
