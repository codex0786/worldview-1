import { NextResponse } from "next/server";

export const runtime = "nodejs";

export interface FireEvent {
  lat: number;
  lng: number;
  brightness: number;   // Kelvin — higher = more intense
  frp: number;          // Fire Radiative Power in MW
  confidence: string;   // low / nominal / high
  satellite: string;    // MODIS / VIIRS
  acqDate: string;
  acqTime: string;
  intensity: "low" | "medium" | "high" | "extreme";
  color: string;
}

function brightnessToIntensity(brightness: number): FireEvent["intensity"] {
  if (brightness > 400) return "extreme";
  if (brightness > 360) return "high";
  if (brightness > 330) return "medium";
  return "low";
}

function intensityColor(intensity: FireEvent["intensity"]): string {
  const map = {
    low: "#ffb800",
    medium: "#ff6b35",
    high: "#ff3b3b",
    extreme: "#ff00ff",
  };
  return map[intensity];
}

function parseCSV(csv: string): FireEvent[] {
  const lines = csv.trim().split("\n");
  if (lines.length < 2) return [];

  const headers = lines[0].split(",").map((h) => h.trim().toLowerCase());
  const events: FireEvent[] = [];

  for (let i = 1; i < lines.length; i++) {
    const cols = lines[i].split(",");
    if (cols.length < 4) continue;

    const row: Record<string, string> = {};
    headers.forEach((h, idx) => { row[h] = cols[idx]?.trim() || ""; });

    const lat = parseFloat(row["latitude"] || row["lat"]);
    const lng = parseFloat(row["longitude"] || row["lon"] || row["lng"]);
    const brightness = parseFloat(row["brightness"] || row["bright_ti4"] || row["bright_t31"] || "300");
    const frp = parseFloat(row["frp"] || "0");
    const confidence = row["confidence"] || "nominal";
    const satellite = row["satellite"] || row["instrument"] || "MODIS";

    if (isNaN(lat) || isNaN(lng)) continue;

    const intensity = brightnessToIntensity(brightness);

    events.push({
      lat, lng, brightness, frp, confidence, satellite,
      acqDate: row["acq_date"] || "",
      acqTime: row["acq_time"] || "",
      intensity,
      color: intensityColor(intensity),
    });
  }

  return events;
}

export async function GET() {
  try {
    // NASA FIRMS — last 24h worldwide, VIIRS SNPP sensor
    // MAP_KEY is optional but increases rate limits — free at firms.modaps.eosdis.nasa.gov
    const mapKey = process.env.NASA_FIRMS_KEY || "DEMO_KEY";

    // Try VIIRS first (higher resolution), fallback to MODIS
    const urls = [
      `https://firms.modaps.eosdis.nasa.gov/api/area/csv/${mapKey}/VIIRS_SNPP_NRT/world/1`,
      `https://firms.modaps.eosdis.nasa.gov/api/area/csv/${mapKey}/MODIS_NRT/world/1`,
    ];

    let events: FireEvent[] = [];

    for (const url of urls) {
      try {
        const res = await fetch(url, {
          headers: { "User-Agent": "WorldView-Intelligence/1.0" },
          next: { revalidate: 3600 }, // fires update hourly
        });

        if (!res.ok) continue;
        const csv = await res.text();
        if (csv.includes("latitude") || csv.includes("lat")) {
          events = parseCSV(csv);
          if (events.length > 0) break;
        }
      } catch {
        continue;
      }
    }

    // Sample down if too many (VIIRS can return 100k+ points)
    if (events.length > 8000) {
      // Keep all extreme/high, sample medium/low
      const extreme = events.filter((e) => e.intensity === "extreme");
      const high = events.filter((e) => e.intensity === "high");
      const medium = events.filter((e) => e.intensity === "medium").slice(0, 2000);
      const low = events.filter((e) => e.intensity === "low").slice(0, 1000);
      events = [...extreme, ...high, ...medium, ...low];
    }

    if (events.length === 0) {
      return NextResponse.json({ fires: getFallbackFires(), total: 5, fallback: true });
    }

    return NextResponse.json({ fires: events, total: events.length });
  } catch (err) {
    console.error("NASA FIRMS error:", err);
    return NextResponse.json({ fires: getFallbackFires(), total: 5, fallback: true });
  }
}

function getFallbackFires(): FireEvent[] {
  return [
    { lat: -15.78, lng: -47.93, brightness: 380, frp: 45.2, confidence: "high", satellite: "VIIRS", acqDate: "2024-11-14", acqTime: "0130", intensity: "high", color: "#ff3b3b" },
    { lat: 37.77, lng: -119.41, brightness: 420, frp: 89.1, confidence: "high", satellite: "MODIS", acqDate: "2024-11-14", acqTime: "0245", intensity: "extreme", color: "#ff00ff" },
    { lat: -33.86, lng: 151.21, brightness: 345, frp: 22.5, confidence: "nominal", satellite: "VIIRS", acqDate: "2024-11-14", acqTime: "0315", intensity: "medium", color: "#ff6b35" },
    { lat: 51.50, lng: 40.20, brightness: 315, frp: 8.3, confidence: "low", satellite: "MODIS", acqDate: "2024-11-14", acqTime: "0400", intensity: "low", color: "#ffb800" },
    { lat: -3.10, lng: 101.40, brightness: 395, frp: 67.8, confidence: "high", satellite: "VIIRS", acqDate: "2024-11-14", acqTime: "0445", intensity: "high", color: "#ff3b3b" },
  ];
}
