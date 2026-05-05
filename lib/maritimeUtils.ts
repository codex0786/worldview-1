export interface Vessel {
  mmsi: string;
  name: string | null;
  lat: number;
  lng: number;
  speed: number | null;
  course: number | null;
  heading: number | null;
  shipType: number | null;
  shipTypeLabel: string;
  status: string;
  flag: string | null;
  length: number | null;
  destination: string | null;
  draught: number | null;
  color: string;
}

export const SHIP_TYPE_COLORS: Record<string, string> = {
  Cargo: "#ffb800",
  Tanker: "#ff6b35",
  Passenger: "#00f5ff",
  Fishing: "#00ff88",
  Military: "#ff3b3b",
  "Search & Rescue": "#ffffff",
  "High Speed": "#a78bfa",
  Unknown: "#64748b",
};

export const SHIP_TYPE_ICONS: Record<string, string> = {
  Cargo: "📦",
  Tanker: "🛢",
  Passenger: "🚢",
  Fishing: "🎣",
  Military: "⚓",
  "Search & Rescue": "🆘",
  "High Speed": "⚡",
  Unknown: "🚤",
};

/** Convert knots to km/h */
export function knotsToKmh(knots: number): number {
  return Math.round(knots * 1.852);
}

/** Vessel length class */
export function vesselSizeClass(length: number | null): string {
  if (!length) return "Unknown";
  if (length > 300) return "Ultra Large";
  if (length > 200) return "Large";
  if (length > 100) return "Medium";
  return "Small";
}

/** Create canvas ship icon */
export function createShipIcon(color: string, heading: number = 0): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = 24;
  canvas.height = 24;
  const ctx = canvas.getContext("2d")!;
  const cx = 12, cy = 12;

  ctx.clearRect(0, 0, 24, 24);
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate((heading * Math.PI) / 180);

  ctx.shadowColor = color;
  ctx.shadowBlur = 6;
  ctx.fillStyle = color;
  ctx.strokeStyle = color;
  ctx.lineWidth = 1;

  // Ship silhouette — pointing up
  ctx.beginPath();
  ctx.moveTo(0, -8);    // bow
  ctx.lineTo(4, -2);
  ctx.lineTo(4, 6);
  ctx.lineTo(2, 8);
  ctx.lineTo(-2, 8);
  ctx.lineTo(-4, 6);
  ctx.lineTo(-4, -2);
  ctx.closePath();
  ctx.fill();

  ctx.restore();
  return canvas;
}

/** Flag emoji from country code */
export function countryCodeToFlag(code: string | null): string {
  if (!code) return "🌊";
  const flags: Record<string, string> = {
    US: "🇺🇸", GB: "🇬🇧", DE: "🇩🇪", FR: "🇫🇷", CN: "🇨🇳",
    JP: "🇯🇵", PA: "🇵🇦", LR: "🇱🇷", MH: "🇲🇭", BS: "🇧🇸",
    SG: "🇸🇬", NO: "🇳🇴", GR: "🇬🇷", CY: "🇨🇾", MT: "🇲🇹",
    IT: "🇮🇹", NL: "🇳🇱", HR: "🇭🇷", PT: "🇵🇹", DK: "🇩🇰",
  };
  return flags[code.toUpperCase()] || "🚢";
}
