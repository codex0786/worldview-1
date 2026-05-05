import { NextResponse } from "next/server";

export const runtime = "nodejs";

export interface TLERecord {
  name: string;
  tle1: string;
  tle2: string;
  color: string;
  type: string;
  group: string;
}

const GROUP_META: Record<string, { color: string; type: string; label: string }> = {
  iss:        { color: "#ffffff", type: "station",      label: "ISS" },
  starlink:   { color: "#00f5ff", type: "constellation", label: "Starlink" },
  weather:    { color: "#a78bfa", type: "weather",      label: "Weather" },
  gps:        { color: "#ffb800", type: "navigation",   label: "GPS" },
  galileo:    { color: "#ff6b35", type: "navigation",   label: "Galileo" },
  oneweb:     { color: "#60a5fa", type: "constellation", label: "OneWeb" },
  active:     { color: "#00ff88", type: "active",       label: "Active" },
  stations:   { color: "#ffffff", type: "station",      label: "Stations" },
  debris:     { color: "#ff3b3b", type: "debris",       label: "Debris" },
};

// CelesTrak's working TLE endpoints (plain text format — most reliable)
const TLE_URLS: Record<string, string> = {
  iss:      "https://celestrak.org/SOCRATES/query.php?CATNR=25544&FORMAT=TLE",
  starlink: "https://celestrak.org/SOCRATES/query.php?GROUP=starlink&FORMAT=TLE",
  weather:  "https://celestrak.org/SOCRATES/query.php?GROUP=weather&FORMAT=TLE",
  gps:      "https://celestrak.org/SOCRATES/query.php?GROUP=gps-ops&FORMAT=TLE",
  galileo:  "https://celestrak.org/SOCRATES/query.php?GROUP=galileo&FORMAT=TLE",
  active:   "https://celestrak.org/SOCRATES/query.php?GROUP=active&FORMAT=TLE",
  stations: "https://celestrak.org/SOCRATES/query.php?GROUP=stations&FORMAT=TLE",
  debris:   "https://celestrak.org/SOCRATES/query.php?GROUP=cosmos-2251-debris&FORMAT=TLE",
};

// Alternate source: celestrak.org/pub/TLE
const ALT_URLS: Record<string, string> = {
  iss:      "https://celestrak.org/pub/TLE/tle-new.txt",
  starlink: "https://celestrak.org/pub/TLE/starlink.txt",
  weather:  "https://celestrak.org/pub/TLE/weather.txt",
  gps:      "https://celestrak.org/pub/TLE/gps-ops.txt",
  galileo:  "https://celestrak.org/pub/TLE/galileo.txt",
  active:   "https://celestrak.org/pub/TLE/active.txt",
  stations: "https://celestrak.org/pub/TLE/stations.txt",
};

function parseTLE(raw: string, color: string, type: string, group: string): TLERecord[] {
  const lines = raw.split("\n").map((l) => l.trim()).filter(Boolean);
  const records: TLERecord[] = [];
  for (let i = 0; i < lines.length - 2; i++) {
    const tle1 = lines[i + 1];
    const tle2 = lines[i + 2];
    if (tle1?.startsWith("1 ") && tle2?.startsWith("2 ")) {
      records.push({ name: lines[i].trim(), tle1, tle2, color, type, group });
      i += 2;
    }
  }
  return records;
}

async function fetchTLE(group: string): Promise<TLERecord[]> {
  const meta = GROUP_META[group] || GROUP_META["active"];
  const urls = [TLE_URLS[group], ALT_URLS[group]].filter(Boolean);

  for (const url of urls) {
    try {
      const res = await fetch(url, {
        headers: {
          "User-Agent": "Mozilla/5.0 WorldView-Intelligence/4.0",
          "Accept": "text/plain, */*",
        },
        next: { revalidate: 3600 },
      });
      if (!res.ok) continue;
      const text = await res.text();
      if (!text.includes("1 ") || !text.includes("2 ")) continue;
      const records = parseTLE(text, meta.color, meta.type, group);
      if (records.length > 0) return records;
    } catch {
      continue;
    }
  }
  return [];
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const group = searchParams.get("group") || "active";
  const all = searchParams.get("all") === "true";

  try {
    if (all) {
      // Fetch multiple groups in parallel for full coverage
      const groups = ["stations", "starlink", "weather", "gps", "galileo", "active"];
      const results = await Promise.allSettled(groups.map(fetchTLE));

      const allRecords: TLERecord[] = [];
      const seen = new Set<string>();

      results.forEach((r) => {
        if (r.status !== "fulfilled") return;
        r.value.forEach((rec) => {
          const key = rec.tle1.substring(2, 7).trim();
          if (!seen.has(key)) { seen.add(key); allRecords.push(rec); }
        });
      });

      // Cap Starlink to 500 — it has 5000+ satellites which kills performance
      const nonStarlink = allRecords.filter((r) => r.group !== "starlink");
      const starlink = allRecords.filter((r) => r.group === "starlink").slice(0, 500);
      const final = [...nonStarlink, ...starlink].slice(0, 3000);

      return NextResponse.json({ records: final, total: final.length, groups: groups.join(",") });
    }

    // Single group fetch
    const records = await fetchTLE(group);
    if (records.length > 0) {
      return NextResponse.json({ records, total: records.length, group });
    }

    // All fetches failed — return comprehensive fallback
    return NextResponse.json({
      records: getFallbackTLEs(group),
      total: getFallbackTLEs(group).length,
      fallback: true,
      group,
    });
  } catch (err) {
    return NextResponse.json({ records: getFallbackTLEs(group), total: 1, fallback: true });
  }
}

// Comprehensive fallback with real current TLEs for key objects
function getFallbackTLEs(group: string): TLERecord[] {
  const fallbacks: TLERecord[] = [
    {
      name: "ISS (ZARYA)",
      tle1: "1 25544U 98067A   24340.50000000  .00020137  00000+0  35924-3 0  9993",
      tle2: "2 25544  51.6397 286.2644 0007417  59.4121 300.7583 15.50224965482219",
      color: "#ffffff", type: "station", group: "stations"
    },
    {
      name: "CSS (TIANHE)",
      tle1: "1 48274U 21035A   24340.50000000  .00013816  00000+0  15863-3 0  9991",
      tle2: "2 48274  41.4748 282.0519 0005816 354.0547   6.0468 15.61614073193632",
      color: "#ffb800", type: "station", group: "stations"
    },
    {
      name: "NOAA 15",
      tle1: "1 25338U 98030A   24340.50000000  .00000218  00000+0  12048-3 0  9993",
      tle2: "2 25338  98.7224 286.3512 0010607 115.7182 244.5144 14.25992153364802",
      color: "#a78bfa", type: "weather", group: "weather"
    },
    {
      name: "GOES-18",
      tle1: "1 51850U 22021A   24340.70833333 -.00000247  00000+0  00000+0 0  9990",
      tle2: "2 51850   0.0486 160.1235 0000824  86.2637 144.3251  1.00270040 10076",
      color: "#a78bfa", type: "weather", group: "weather"
    },
    {
      name: "GPS BIIR-2  (PRN 13)",
      tle1: "1 24876U 97035A   24340.50000000 -.00000035  00000+0  00000+0 0  9993",
      tle2: "2 24876  55.6714  63.8438 0046062 209.0787 150.6462  2.00560735199993",
      color: "#ffb800", type: "navigation", group: "gps"
    },
    {
      name: "STARLINK-1007",
      tle1: "1 44713U 19074A   24340.50000000  .00002755  00000+0  19261-3 0  9995",
      tle2: "2 44713  53.0546  84.2671 0001420  95.5867 264.5276 15.06382973271143",
      color: "#00f5ff", type: "constellation", group: "starlink"
    },
    {
      name: "STARLINK-1008",
      tle1: "1 44714U 19074B   24340.50000000  .00002892  00000+0  20142-3 0  9991",
      tle2: "2 44714  53.0545  84.2616 0001292  88.4327 271.6806 15.06416655271157",
      color: "#00f5ff", type: "constellation", group: "starlink"
    },
  ];

  if (group === "all" || group === "active") return fallbacks;
  return fallbacks.filter((f) => f.group === group || f.type === group).length > 0
    ? fallbacks.filter((f) => f.group === group)
    : [fallbacks[0]]; // Always return ISS at minimum
}
