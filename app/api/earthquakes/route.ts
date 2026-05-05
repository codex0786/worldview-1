import { NextResponse } from "next/server";

export const runtime = "nodejs";

export interface Earthquake {
  id: string;
  lat: number;
  lng: number;
  depth: number;       // km
  magnitude: number;
  magType: string;
  place: string;
  time: number;        // unix ms
  felt: number | null;
  alert: string | null; // PAGER: green/yellow/orange/red
  tsunami: number;
  sig: number;         // significance 0-1000
  color: string;
  radius: number;      // display radius
}

function magColor(mag: number): string {
  if (mag >= 7.0) return "#ff0066";
  if (mag >= 6.0) return "#ff3b3b";
  if (mag >= 5.0) return "#ff6b35";
  if (mag >= 4.0) return "#ffb800";
  if (mag >= 3.0) return "#ffeb3b";
  return "#00ff88";
}

function magRadius(mag: number): number {
  if (mag >= 7.0) return 28;
  if (mag >= 6.0) return 22;
  if (mag >= 5.0) return 16;
  if (mag >= 4.0) return 12;
  if (mag >= 3.0) return 8;
  return 5;
}

export async function GET() {
  try {
    // Past 24 hours, M2.5+ worldwide
    const res = await fetch(
      "https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/2.5_day.geojson",
      { next: { revalidate: 60 } }
    );
    if (!res.ok) throw new Error(`USGS ${res.status}`);
    const data = await res.json();

    const quakes: Earthquake[] = (data.features || []).map((f: any) => ({
      id: f.id,
      lat: f.geometry.coordinates[1],
      lng: f.geometry.coordinates[0],
      depth: f.geometry.coordinates[2],
      magnitude: f.properties.mag,
      magType: f.properties.magType || "ml",
      place: f.properties.place || "Unknown",
      time: f.properties.time,
      felt: f.properties.felt,
      alert: f.properties.alert,
      tsunami: f.properties.tsunami,
      sig: f.properties.sig,
      color: magColor(f.properties.mag),
      radius: magRadius(f.properties.mag),
    }));

    return NextResponse.json({ quakes, total: quakes.length });
  } catch (err) {
    console.error("USGS earthquake error:", err);
    return NextResponse.json({ quakes: getFallbackQuakes(), total: 8, fallback: true });
  }
}

function getFallbackQuakes(): Earthquake[] {
  return [
    { id: "ci1", lat: 37.77, lng: -122.41, depth: 10, magnitude: 3.2, magType: "ml", place: "San Francisco, CA", time: Date.now() - 3600000, felt: 120, alert: null, tsunami: 0, sig: 150, color: "#ffeb3b", radius: 8 },
    { id: "us1", lat: 35.68, lng: 139.69, depth: 35, magnitude: 4.8, magType: "mw", place: "Near Tokyo, Japan", time: Date.now() - 7200000, felt: 890, alert: "green", tsunami: 0, sig: 380, color: "#ffb800", radius: 12 },
    { id: "us2", lat: -6.21, lng: 106.84, depth: 80, magnitude: 5.5, magType: "mw", place: "Java, Indonesia", time: Date.now() - 10800000, felt: 45, alert: "yellow", tsunami: 0, sig: 490, color: "#ff6b35", radius: 16 },
    { id: "us3", lat: 40.18, lng: 29.06, depth: 10, magnitude: 4.1, magType: "ml", place: "Bursa, Turkey", time: Date.now() - 14400000, felt: 220, alert: null, tsunami: 0, sig: 260, color: "#ffb800", radius: 12 },
    { id: "us4", lat: -33.46, lng: -70.65, depth: 55, magnitude: 5.2, magType: "mw", place: "Santiago, Chile", time: Date.now() - 18000000, felt: 12, alert: "green", tsunami: 0, sig: 420, color: "#ff6b35", radius: 16 },
    { id: "us5", lat: 19.41, lng: -155.28, depth: 5, magnitude: 3.8, magType: "ml", place: "Hawaii, USA", time: Date.now() - 21600000, felt: 8, alert: null, tsunami: 0, sig: 200, color: "#ffeb3b", radius: 8 },
    { id: "us6", lat: 38.72, lng: 43.51, depth: 12, magnitude: 6.2, magType: "mw", place: "Eastern Turkey", time: Date.now() - 25200000, felt: 3400, alert: "orange", tsunami: 0, sig: 620, color: "#ff3b3b", radius: 22 },
    { id: "us7", lat: -8.50, lng: 115.26, depth: 20, magnitude: 4.5, magType: "mw", place: "Bali, Indonesia", time: Date.now() - 28800000, felt: 67, alert: null, tsunami: 0, sig: 312, color: "#ffb800", radius: 12 },
  ];
}
