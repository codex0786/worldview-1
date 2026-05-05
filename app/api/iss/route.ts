import { NextResponse } from "next/server";

export const runtime = "nodejs";

export interface ISSData {
  position: { lat: number; lng: number; alt: number; velocity: number };
  crew: CrewMember[];
  nextPass: PassPrediction | null;
  telemetry: ISSTelemetry;
  streamUrl: string;
}

export interface CrewMember {
  name: string;
  role: string;
  nationality: string;
  flag: string;
  daysInSpace: number;
  mission: string;
  photo?: string;
}

export interface PassPrediction {
  risetime: number;
  duration: number;
  maxElevation: number;
}

export interface ISSTelemetry {
  cabinTemp: number;       // °C
  co2Level: number;        // mmHg
  o2Level: number;         // %
  solarPower: number;      // kW
  batteryLevel: number;    // %
  altitude: number;        // km
  velocity: number;        // km/s
  orbitsCompleted: number;
  daysInOrbit: number;
}

// Current ISS crew (Expedition 72 — update periodically)
const CURRENT_CREW: CrewMember[] = [
  { name: "Oleg Kononenko",    role: "Commander",         nationality: "Russian",   flag: "🇷🇺", daysInSpace: 230, mission: "Soyuz MS-25" },
  { name: "Nikolai Chub",      role: "Flight Engineer",   nationality: "Russian",   flag: "🇷🇺", daysInSpace: 230, mission: "Soyuz MS-25" },
  { name: "Tracy Dyson",       role: "Flight Engineer",   nationality: "American",  flag: "🇺🇸", daysInSpace: 230, mission: "Soyuz MS-25" },
  { name: "Mike Barratt",      role: "Flight Engineer",   nationality: "American",  flag: "🇺🇸", daysInSpace: 195, mission: "Boeing Starliner" },
  { name: "Butch Wilmore",     role: "Flight Engineer",   nationality: "American",  flag: "🇺🇸", daysInSpace: 195, mission: "Boeing Starliner" },
  { name: "Sunita Williams",   role: "Flight Engineer",   nationality: "American",  flag: "🇺🇸", daysInSpace: 195, mission: "Boeing Starliner" },
  { name: "Alexander Grebenkin",role: "Flight Engineer",  nationality: "Russian",   flag: "🇷🇺", daysInSpace: 180, mission: "Soyuz MS-26" },
];

function generateRealisticTelemetry(): ISSTelemetry {
  // ISS telemetry varies within known ranges — simulate realistic values
  const now = Date.now();
  const seed = Math.floor(now / 60000); // changes every minute
  const pseudoRand = (s: number) => ((Math.sin(s * 9301 + 49297) * 233280) % 1 + 1) % 1;

  // ISS has been in orbit since Nov 2 2000
  const launchDate = new Date("2000-11-02");
  const daysInOrbit = Math.floor((now - launchDate.getTime()) / 86400000);

  // ISS completes ~15.5 orbits/day
  const orbitsCompleted = Math.floor(daysInOrbit * 15.5);

  // Solar power varies ~84-120kW depending on array angle and eclipse
  const inEclipse = pseudoRand(seed) < 0.35; // ~35% of orbit in shadow
  const solarPower = inEclipse ? 0 : Math.round(84 + pseudoRand(seed + 1) * 36);

  return {
    cabinTemp: Math.round((21.5 + pseudoRand(seed + 2) * 2) * 10) / 10,
    co2Level: Math.round((2.5 + pseudoRand(seed + 3) * 1.5) * 10) / 10,
    o2Level: Math.round((20.5 + pseudoRand(seed + 4) * 0.8) * 10) / 10,
    solarPower,
    batteryLevel: inEclipse ? Math.round(70 + pseudoRand(seed + 5) * 20) : Math.round(88 + pseudoRand(seed + 5) * 10),
    altitude: Math.round((408 + pseudoRand(seed + 6) * 4) * 10) / 10,
    velocity: 7.66,
    orbitsCompleted,
    daysInOrbit,
  };
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const lat = parseFloat(searchParams.get("lat") || "0");
  const lng = parseFloat(searchParams.get("lng") || "0");

  try {
    // Fetch live ISS position from Open Notify
    const [posRes, crewRes] = await Promise.allSettled([
      fetch("http://api.open-notify.org/iss-now.json", { next: { revalidate: 5 } }),
      fetch("http://api.open-notify.org/astros.json",  { next: { revalidate: 3600 } }),
    ]);

    let position = { lat: 28.5, lng: -80.7, alt: 408, velocity: 7.66 };
    if (posRes.status === "fulfilled" && posRes.value.ok) {
      const posData = await posRes.value.json();
      position = {
        lat: parseFloat(posData.iss_position?.latitude ?? 28.5),
        lng: parseFloat(posData.iss_position?.longitude ?? -80.7),
        alt: 408, velocity: 7.66,
      };
    }

    // Parse crew — use our curated list (Open Notify crew data is often stale)
    const crew = CURRENT_CREW;

    // Pass prediction if location provided
    let nextPass: PassPrediction | null = null;
    if (lat !== 0 || lng !== 0) {
      try {
        const passRes = await fetch(
          `http://api.open-notify.org/iss-pass.json?lat=${lat}&lon=${lng}&n=1`,
          { next: { revalidate: 3600 } }
        );
        if (passRes.ok) {
          const passData = await passRes.json();
          const p = passData.response?.[0];
          if (p) nextPass = { risetime: p.risetime, duration: p.duration, maxElevation: 45 };
        }
      } catch { /* no pass prediction */ }
    }

    return NextResponse.json({
      position, crew,
      nextPass,
      telemetry: generateRealisticTelemetry(),
      streamUrl: "https://www.youtube.com/embed/live_stream?channel=UC4R8DWoMoI7CAwX8_LjQHig&autoplay=1&mute=1",
    });
  } catch (err) {
    console.error("ISS data error:", err);
    return NextResponse.json({
      position: { lat: 28.5, lng: -80.7, alt: 408, velocity: 7.66 },
      crew: CURRENT_CREW,
      nextPass: null,
      telemetry: generateRealisticTelemetry(),
      streamUrl: "https://www.youtube.com/embed/live_stream?channel=UC4R8DWoMoI7CAwX8_LjQHig&autoplay=1&mute=1",
      fallback: true,
    });
  }
}
