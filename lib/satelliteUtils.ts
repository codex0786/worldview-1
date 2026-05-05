// satellite.js is loaded client-side only
// All functions that use it must run in the browser

export interface SatellitePosition {
  name: string;
  lat: number;
  lng: number;
  alt: number; // km
  velocity: number; // km/s
  color: string;
  type: string;
  group: string;
  tle1: string;
  tle2: string;
}

export interface GroundTrackPoint {
  lat: number;
  lng: number;
}

/** Satellite type metadata */
export const SAT_TYPE_META: Record<
  string,
  { icon: string; label: string; color: string; description: string }
> = {
  station: {
    icon: "🛸",
    label: "Space Station",
    color: "#ffffff",
    description: "Crewed orbital station",
  },
  constellation: {
    icon: "⬡",
    label: "Constellation",
    color: "#00f5ff",
    description: "Broadband internet LEO constellation",
  },
  weather: {
    icon: "🌤",
    label: "Weather",
    color: "#a78bfa",
    description: "Meteorological observation",
  },
  navigation: {
    icon: "📡",
    label: "Navigation",
    color: "#ffb800",
    description: "GPS/GNSS positioning satellite",
  },
  active: {
    icon: "🛰",
    label: "Active",
    color: "#00ff88",
    description: "Operational satellite",
  },
  debris: {
    icon: "💀",
    label: "Debris",
    color: "#ff3b3b",
    description: "Space debris / defunct object",
  },
};

/**
 * Propagate a satellite's position at a given Date using SGP4.
 * Requires satellite.js to be available as window.satellite
 */
export function propagateSatellite(
  tle1: string,
  tle2: string,
  date: Date
): { lat: number; lng: number; alt: number } | null {
  try {
    const sat = (window as any).satellite;
    if (!sat) return null;

    const satrec = sat.twoline2satrec(tle1, tle2);
    const posVel = sat.propagate(satrec, date);

    if (!posVel.position || posVel.position === true) return null;

    const gmst = sat.gstime(date);
    const geo = sat.eciToGeodetic(posVel.position, gmst);

    return {
      lat: sat.degreesLat(geo.latitude),
      lng: sat.degreesLong(geo.longitude),
      alt: geo.height, // km
    };
  } catch {
    return null;
  }
}

/**
 * Compute a ground track (orbital path) for one full orbit.
 * For LEO (~90 min period) we sample every 2 minutes.
 * For MEO/GEO we sample less frequently.
 */
export function computeGroundTrack(
  tle1: string,
  tle2: string,
  startDate: Date,
  minutesAhead = 95,
  stepMinutes = 2
): GroundTrackPoint[] {
  const points: GroundTrackPoint[] = [];

  try {
    const sat = (window as any).satellite;
    if (!sat) return points;

    const satrec = sat.twoline2satrec(tle1, tle2);

    for (let m = 0; m <= minutesAhead; m += stepMinutes) {
      const t = new Date(startDate.getTime() + m * 60 * 1000);
      const posVel = sat.propagate(satrec, t);

      if (!posVel.position || posVel.position === true) continue;

      const gmst = sat.gstime(t);
      const geo = sat.eciToGeodetic(posVel.position, gmst);

      points.push({
        lat: sat.degreesLat(geo.latitude),
        lng: sat.degreesLong(geo.longitude),
      });
    }
  } catch {
    // ignore propagation errors
  }

  return points;
}

/** Estimate orbital period in minutes from TLE mean motion */
export function orbitalPeriod(tle2: string): number {
  try {
    // Mean motion is in revolutions/day, field at columns 52-63
    const meanMotion = parseFloat(tle2.substring(52, 63));
    if (!meanMotion) return 90;
    return (24 * 60) / meanMotion;
  } catch {
    return 90;
  }
}

/** Estimate orbital altitude in km from TLE */
export function estimateAltitude(tle2: string): number {
  try {
    const meanMotion = parseFloat(tle2.substring(52, 63)); // rev/day
    const mu = 398600.4418; // km³/s²
    const Re = 6371; // km
    const n = (meanMotion * 2 * Math.PI) / 86400; // rad/s
    const a = Math.pow(mu / (n * n), 1 / 3); // semi-major axis
    return Math.round(a - Re);
  } catch {
    return 400;
  }
}

/** Format altitude for display */
export function formatAltitude(km: number): string {
  if (km > 35000) return `${Math.round(km / 1000)}k km (GEO)`;
  if (km > 2000) return `${Math.round(km)} km (MEO)`;
  return `${Math.round(km)} km (LEO)`;
}

/** Satellite icon size based on type */
export function satIconSize(type: string): number {
  const sizes: Record<string, number> = {
    station: 16,
    constellation: 6,
    weather: 10,
    navigation: 10,
    active: 8,
    debris: 5,
  };
  return sizes[type] || 8;
}

/** Create canvas icon for a satellite type */
export function createSatIcon(color: string, type: string, size = 8): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  const dim = 32;
  canvas.width = dim;
  canvas.height = dim;
  const ctx = canvas.getContext("2d")!;
  const cx = dim / 2;
  const cy = dim / 2;
  const r = size;

  ctx.clearRect(0, 0, dim, dim);
  ctx.shadowColor = color;
  ctx.shadowBlur = 10;
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = 1.5;

  if (type === "station") {
    // ISS — cross shape with solar panels
    ctx.fillRect(cx - 1, cy - r, 2, r * 2); // vertical
    ctx.fillRect(cx - r, cy - 1, r * 2, 2); // horizontal
    ctx.strokeRect(cx - r, cy - r * 0.3, r * 2, r * 0.6); // panel outline
  } else if (type === "debris") {
    // Debris — irregular dot
    ctx.beginPath();
    ctx.arc(cx, cy, r * 0.6, 0, Math.PI * 2);
    ctx.globalAlpha = 0.6;
    ctx.fill();
    ctx.globalAlpha = 1;
  } else if (type === "constellation") {
    // Small bright dot
    ctx.beginPath();
    ctx.arc(cx, cy, r * 0.5, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Default — diamond shape
    ctx.beginPath();
    ctx.moveTo(cx, cy - r);
    ctx.lineTo(cx + r * 0.6, cy);
    ctx.lineTo(cx, cy + r);
    ctx.lineTo(cx - r * 0.6, cy);
    ctx.closePath();
    ctx.fill();
  }

  return canvas;
}
