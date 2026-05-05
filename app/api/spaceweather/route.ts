import { NextResponse } from "next/server";

export const runtime = "nodejs";

export interface SpaceWeather {
  kpIndex: number;          // 0-9, geomagnetic activity
  kpLevel: "quiet" | "unsettled" | "active" | "minor_storm" | "major_storm" | "severe_storm";
  solarWindSpeed: number;   // km/s
  solarWindDensity: number; // protons/cm³
  magneticFieldBt: number;  // nT total
  magneticFieldBz: number;  // nT z-component (negative = geoeffective)
  xrayFlux: number;         // W/m²
  flareClass: "none" | "A" | "B" | "C" | "M" | "X";
  auroraOval: AuroraPoint[];
  alertLevel: "none" | "watch" | "warning" | "alert";
  alerts: string[];
  updated: string;
}

export interface AuroraOval {
  lat: number;
  lng: number;
  intensity: number; // 0-1
}

type AuroraPoint = AuroraOval;

function kpToLevel(kp: number): SpaceWeather["kpLevel"] {
  if (kp >= 8) return "severe_storm";
  if (kp >= 7) return "major_storm";
  if (kp >= 6) return "minor_storm";
  if (kp >= 5) return "active";
  if (kp >= 4) return "unsettled";
  return "quiet";
}

function kpToAlertLevel(kp: number, bzNeg: boolean): SpaceWeather["alertLevel"] {
  if (kp >= 7 || (kp >= 5 && bzNeg)) return "alert";
  if (kp >= 5) return "warning";
  if (kp >= 4) return "watch";
  return "none";
}

function fluxToClass(flux: number): SpaceWeather["flareClass"] {
  if (flux >= 1e-3) return "X";
  if (flux >= 1e-4) return "M";
  if (flux >= 1e-5) return "C";
  if (flux >= 1e-6) return "B";
  if (flux >= 1e-7) return "A";
  return "none";
}

// Generate aurora oval boundary for a given Kp index
// Based on NOAA Ovation Prime algorithm approximation
function generateAuroraOval(kp: number): AuroraPoint[] {
  if (kp < 2) return [];

  // Equatorward boundary latitude (approximate for each Kp)
  const equatBoundary = Math.max(90 - (kp * 3.5 + 58), 45);
  const polewardBoundary = equatBoundary + 8;
  const points: AuroraPoint[] = [];

  // Generate oval at ~68° geomagnetic latitude (adjusts with Kp)
  const auroraLat = Math.max(90 - (kp * 4 + 56), 48);
  const intensity = Math.min(kp / 9, 1);

  for (let lng = -180; lng < 180; lng += 5) {
    // Aurora oval is not perfectly circular — distorted toward night side
    const lngRad = (lng * Math.PI) / 180;
    // Slight equatorward bulge on nightside (~180° from sun)
    const bulge = 3 * Math.cos(lngRad);
    points.push({
      lat: auroraLat + bulge,
      lng,
      intensity: intensity * (0.7 + 0.3 * Math.abs(Math.sin(lngRad))),
    });
  }

  // Southern oval (mirror)
  for (let lng = -180; lng < 180; lng += 5) {
    const lngRad = (lng * Math.PI) / 180;
    const bulge = 3 * Math.cos(lngRad);
    points.push({
      lat: -(auroraLat + bulge),
      lng,
      intensity: intensity * (0.7 + 0.3 * Math.abs(Math.sin(lngRad))),
    });
  }

  return points;
}

export async function GET() {
  try {
    const [kpRes, windRes, flareRes] = await Promise.allSettled([
      fetch("https://services.swpc.noaa.gov/json/planetary_k_index_1m.json", { next: { revalidate: 60 } }),
      fetch("https://services.swpc.noaa.gov/json/rtsw/rtsw_wind_1m.json", { next: { revalidate: 60 } }),
      fetch("https://services.swpc.noaa.gov/json/goes/primary/xray-flares-7-day.json", { next: { revalidate: 300 } }),
    ]);

    // Parse Kp index
    let kp = 2;
    if (kpRes.status === "fulfilled" && kpRes.value.ok) {
      const kpData = await kpRes.value.json();
      const latest = kpData[kpData.length - 1];
      kp = parseFloat(latest?.kp_index ?? latest?.Kp ?? 2);
    }

    // Parse solar wind
    let windSpeed = 420, density = 5, bt = 5, bz = -1;
    if (windRes.status === "fulfilled" && windRes.value.ok) {
      const windData = await windRes.value.json();
      const latest = windData[windData.length - 1];
      windSpeed  = parseFloat(latest?.proton_speed    ?? 420);
      density    = parseFloat(latest?.proton_density  ?? 5);
      bt         = parseFloat(latest?.bt              ?? 5);
      bz         = parseFloat(latest?.bz_gsm          ?? -1);
    }

    // Parse solar flares
    let xrayFlux = 1e-8;
    const alerts: string[] = [];
    if (flareRes.status === "fulfilled" && flareRes.value.ok) {
      const flares = await flareRes.value.json();
      if (flares.length > 0) {
        const latest = flares[flares.length - 1];
        xrayFlux = parseFloat(latest?.peak_flux ?? 1e-8);
        const cls = fluxToClass(xrayFlux);
        if (cls === "X") alerts.push(`🔴 X-class solar flare — GPS/HF radio disruption possible`);
        if (cls === "M") alerts.push(`🟠 M-class solar flare detected`);
      }
    }

    if (kp >= 7) alerts.push(`🔴 Severe geomagnetic storm (Kp=${kp}) — satellite drag increased`);
    else if (kp >= 5) alerts.push(`🟠 Geomagnetic storm (Kp=${kp}) — aurora visible at mid-latitudes`);
    if (bz < -10) alerts.push(`⚡ Southward Bz=${bz.toFixed(1)}nT — high geoeffectiveness`);
    if (windSpeed > 600) alerts.push(`💨 High solar wind speed: ${Math.round(windSpeed)} km/s`);

    const weather: SpaceWeather = {
      kpIndex: kp,
      kpLevel: kpToLevel(kp),
      solarWindSpeed: windSpeed,
      solarWindDensity: density,
      magneticFieldBt: bt,
      magneticFieldBz: bz,
      xrayFlux,
      flareClass: fluxToClass(xrayFlux),
      auroraOval: generateAuroraOval(kp),
      alertLevel: kpToAlertLevel(kp, bz < -5),
      alerts,
      updated: new Date().toISOString(),
    };

    return NextResponse.json(weather);
  } catch (err) {
    console.error("Space weather error:", err);
    const kp = 3;
    return NextResponse.json({
      kpIndex: kp, kpLevel: "quiet",
      solarWindSpeed: 420, solarWindDensity: 5,
      magneticFieldBt: 5, magneticFieldBz: -1,
      xrayFlux: 1e-8, flareClass: "none",
      auroraOval: generateAuroraOval(kp),
      alertLevel: "none", alerts: [],
      updated: new Date().toISOString(), fallback: true,
    });
  }
}
