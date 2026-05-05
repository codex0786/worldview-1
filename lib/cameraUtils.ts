export interface Camera {
  id: string;
  name: string;
  lat: number;
  lng: number;
  city: string;
  country: string;
  type: "traffic" | "nature" | "city" | "airport" | "beach" | "landmark";
  streamUrl: string;
  embedType: "hls" | "youtube" | "iframe" | "image";
  thumbnail?: string;
  isLive: boolean;
  timezone: string;
}

export const CAMERA_TYPE_COLORS: Record<string, string> = {
  landmark: "#00f5ff",
  traffic: "#ffb800",
  nature: "#00ff88",
  airport: "#a78bfa",
  beach: "#f472b6",
  city: "#60a5fa",
};

export const CAMERA_TYPE_ICONS: Record<string, string> = {
  landmark: "🏛",
  traffic: "🚦",
  nature: "🌿",
  airport: "✈",
  beach: "🏖",
  city: "🏙",
};

/** Create camera icon for globe */
export function createCameraIcon(color: string): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = 24;
  canvas.height = 24;
  const ctx = canvas.getContext("2d")!;

  ctx.clearRect(0, 0, 24, 24);
  ctx.shadowColor = color;
  ctx.shadowBlur = 8;

  // Camera body
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.roundRect(3, 7, 14, 10, 2);
  ctx.fill();

  // Lens
  ctx.beginPath();
  ctx.arc(10, 12, 3, 0, Math.PI * 2);
  ctx.fillStyle = "#000000";
  ctx.fill();
  ctx.beginPath();
  ctx.arc(10, 12, 1.5, 0, Math.PI * 2);
  ctx.fillStyle = color;
  ctx.fill();

  // Viewfinder bump
  ctx.beginPath();
  ctx.roundRect(17, 9, 4, 6, 1);
  ctx.fillStyle = color;
  ctx.fill();

  // Flash indicator
  ctx.beginPath();
  ctx.arc(15, 8, 1.5, 0, Math.PI * 2);
  ctx.fillStyle = "#ffffff";
  ctx.fill();

  return canvas;
}

/** Get local time at camera location */
export function getCameraLocalTime(timezone: string): string {
  try {
    return new Intl.DateTimeFormat("en-US", {
      timeZone: timezone,
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    }).format(new Date());
  } catch {
    return "--:--";
  }
}
