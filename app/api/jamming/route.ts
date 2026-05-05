import { NextResponse } from "next/server";

export const runtime = "nodejs";

export interface JammingZone {
  lat: number;
  lng: number;
  intensity: number;   // 0-1
  level: "low" | "moderate" | "high" | "severe";
  color: string;
}

function intensityToLevel(v: number): JammingZone["level"] {
  if (v > 0.75) return "severe";
  if (v > 0.5)  return "high";
  if (v > 0.25) return "moderate";
  return "low";
}

function intensityToColor(v: number): string {
  if (v > 0.75) return "#ff0066";
  if (v > 0.5)  return "#ff3b3b";
  if (v > 0.25) return "#ff6b35";
  return "#ffb800";
}

export async function GET() {
  try {
    const today = new Date().toISOString().split("T")[0];
    const res = await fetch(`https://gpsjam.org/api/data?date=${today}&slop=1`, {
      headers: { "User-Agent": "WorldView-Intelligence/4.0", "Accept": "application/json" },
      next: { revalidate: 3600 },
    });

    if (!res.ok) throw new Error(`gpsjam ${res.status}`);
    const raw = await res.json();

    // gpsjam returns { data: [ [lat, lng, intensity], ... ] }
    const points: JammingZone[] = (raw?.data || [])
      .filter((p: number[]) => p[2] > 0.1) // only show meaningful jamming
      .map((p: number[]) => ({
        lat: p[0], lng: p[1],
        intensity: p[2],
        level: intensityToLevel(p[2]),
        color: intensityToColor(p[2]),
      }));

    return NextResponse.json({ zones: points, total: points.length, date: today });
  } catch (err) {
    console.error("GPS jamming fetch error:", err);
    // Realistic fallback based on known persistent jamming regions
    return NextResponse.json({ zones: getFallbackZones(), total: getFallbackZones().length, fallback: true });
  }
}

function getFallbackZones(): JammingZone[] {
  return [
    // Eastern Mediterranean / Middle East — persistent military jamming
    { lat: 32.0, lng: 35.0,  intensity: 0.9, level: "severe",   color: "#ff0066" }, // Israel/Lebanon
    { lat: 33.5, lng: 36.2,  intensity: 0.8, level: "severe",   color: "#ff0066" }, // Syria
    { lat: 33.3, lng: 44.4,  intensity: 0.7, level: "high",     color: "#ff3b3b" }, // Iraq/Baghdad
    { lat: 35.7, lng: 51.4,  intensity: 0.6, level: "high",     color: "#ff3b3b" }, // Iran/Tehran
    { lat: 31.9, lng: 34.8,  intensity: 0.85,level: "severe",   color: "#ff0066" }, // Gaza
    // Russia/Ukraine conflict zone
    { lat: 48.0, lng: 37.8,  intensity: 0.95,level: "severe",   color: "#ff0066" }, // Donbas
    { lat: 47.1, lng: 39.0,  intensity: 0.8, level: "severe",   color: "#ff0066" }, // Mariupol
    { lat: 50.4, lng: 30.5,  intensity: 0.5, level: "high",     color: "#ff3b3b" }, // Kyiv
    { lat: 44.9, lng: 34.1,  intensity: 0.7, level: "high",     color: "#ff3b3b" }, // Crimea
    { lat: 55.7, lng: 37.6,  intensity: 0.3, level: "moderate", color: "#ff6b35" }, // Moscow
    { lat: 59.9, lng: 30.3,  intensity: 0.3, level: "moderate", color: "#ff6b35" }, // St Petersburg
    // China border regions
    { lat: 39.9, lng: 116.4, intensity: 0.4, level: "moderate", color: "#ff6b35" }, // Beijing
    { lat: 22.3, lng: 114.2, intensity: 0.35,level: "moderate", color: "#ff6b35" }, // South China Sea
    // North Korea
    { lat: 39.0, lng: 125.7, intensity: 0.7, level: "high",     color: "#ff3b3b" }, // Pyongyang
    // Gulf region
    { lat: 24.5, lng: 54.4,  intensity: 0.45,level: "moderate", color: "#ff6b35" }, // UAE/Abu Dhabi
    { lat: 25.2, lng: 55.3,  intensity: 0.4, level: "moderate", color: "#ff6b35" }, // Dubai
    // Libya / North Africa conflict
    { lat: 32.9, lng: 13.2,  intensity: 0.5, level: "high",     color: "#ff3b3b" }, // Tripoli
    // India-Pakistan border
    { lat: 30.9, lng: 75.9,  intensity: 0.3, level: "moderate", color: "#ff6b35" }, // Punjab border
  ];
}
