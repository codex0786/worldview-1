import { NextResponse } from "next/server";
export const runtime = "nodejs";
export const revalidate = 0;

export interface OpenSkyFlight {
  icao24: string;
  callsign: string | null;
  origin_country: string;
  time_position: number | null;
  last_contact: number;
  longitude: number | null;
  latitude: number | null;
  baro_altitude: number | null;
  on_ground: boolean;
  velocity: number | null;
  true_track: number | null;
  vertical_rate: number | null;
  sensors: number[] | null;
  geo_altitude: number | null;
  squawk: string | null;
  spi: boolean;
  position_source: number;
}

export interface OpenSkyResponse {
  time: number;
  states: OpenSkyFlight[];
  total: number;
}

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const bounds = searchParams.get("bounds"); // lamin,lomin,lamax,lomax

    let url = "https://opensky-network.org/api/states/all";
    if (bounds) {
      const [lamin, lomin, lamax, lomax] = bounds.split(",");
      url += `?lamin=${lamin}&lomin=${lomin}&lamax=${lamax}&lomax=${lomax}`;
    }

    const headers: HeadersInit = {
      "Content-Type": "application/json",
    };

    // Add auth if env vars are set (increases rate limit from 10req/min to 100/min)
    if (process.env.OPENSKY_USER && process.env.OPENSKY_PASS) {
      const creds = Buffer.from(
        `${process.env.OPENSKY_USER}:${process.env.OPENSKY_PASS}`
      ).toString("base64");
      headers["Authorization"] = `Basic ${creds}`;
    }

    const res = await fetch(url, {
      headers,
      next: { revalidate: 10 }, // Cache for 10s — OpenSky updates every 10s
    });

    if (!res.ok) {
      if (res.status === 429) {
        return NextResponse.json(
          { error: "Rate limited by OpenSky. Retrying in 15s." },
          { status: 429 }
        );
      }
      throw new Error(`OpenSky API error: ${res.status}`);
    }

    const data = await res.json();

    // Transform array format into named fields
    const flights: OpenSkyFlight[] = (data.states || [])
      .filter((s: unknown[]) => s[5] !== null && s[6] !== null) // Must have position
      .filter((s: unknown[]) => s[8] === false)                 // ✅ FIXED: keep airborne only (on_ground === false)
      .map((s: unknown[]) => ({
        icao24: s[0],
        callsign: (s[1] as string)?.trim() || null,
        origin_country: s[2],
        time_position: s[3],
        last_contact: s[4],
        longitude: s[5],
        latitude: s[6],
        baro_altitude: s[7],
        on_ground: s[8],
        velocity: s[9],
        true_track: s[10],
        vertical_rate: s[11],
        sensors: s[12],
        geo_altitude: s[13],
        squawk: s[14],
        spi: s[15],
        position_source: s[16],
      }));

    return NextResponse.json({
      time: data.time,
      states: flights,
      total: flights.length,
    } as OpenSkyResponse);
  } catch (err) {
    console.error("OpenSky fetch error:", err);
    return NextResponse.json(
      { error: "Failed to fetch flight data" },
      { status: 500 }
    );
  }
}