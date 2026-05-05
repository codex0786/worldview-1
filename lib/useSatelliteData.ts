"use client";

import { useEffect, useRef, useCallback, useState } from "react";
import { useWorldView } from "./WorldViewContext";
import { type SatellitePosition } from "./satelliteUtils";

const MAX_RENDER = 2500;

interface TLERecord {
  name: string;
  tle1: string;
  tle2: string;
  color: string;
  type: string;
  group: string;
}

// These are fetched DIRECTLY from the browser — no server proxy needed.
// CelesTrak serves these with CORS headers, so browser can fetch them fine.
const TLE_SOURCES = [
  { url: "https://celestrak.org/pub/TLE/stations.txt",  color: "#ffffff", type: "station",       group: "stations",  cap: 50   },
  { url: "https://celestrak.org/pub/TLE/starlink.txt",  color: "#00f5ff", type: "constellation", group: "starlink",  cap: 800  },
  { url: "https://celestrak.org/pub/TLE/gps-ops.txt",   color: "#ffb800", type: "navigation",    group: "gps",       cap: 100  },
  { url: "https://celestrak.org/pub/TLE/galileo.txt",   color: "#ff6b35", type: "navigation",    group: "galileo",   cap: 100  },
  { url: "https://celestrak.org/pub/TLE/weather.txt",   color: "#a78bfa", type: "weather",       group: "weather",   cap: 100  },
  { url: "https://celestrak.org/pub/TLE/active.txt",    color: "#00ff88", type: "active",        group: "active",    cap: 1000 },
];

function parseTLE(text: string, color: string, type: string, group: string, cap: number): TLERecord[] {
  const lines = text.split("\n").map((l) => l.trim()).filter(Boolean);
  const records: TLERecord[] = [];
  for (let i = 0; i + 2 < lines.length; i++) {
    if (lines[i + 1]?.startsWith("1 ") && lines[i + 2]?.startsWith("2 ")) {
      records.push({ name: lines[i], tle1: lines[i + 1], tle2: lines[i + 2], color, type, group });
      i += 2;
      if (records.length >= cap) break;
    }
  }
  return records;
}

// Minimal hardcoded fallback so there's always *something* if network fails
const FALLBACK_TLES: TLERecord[] = [
  { name: "ISS (ZARYA)",    color: "#ffffff", type: "station",       group: "stations",  tle1: "1 25544U 98067A   24340.50000000  .00020137  00000+0  35924-3 0  9993", tle2: "2 25544  51.6397 286.2644 0007417  59.4121 300.7583 15.50224965482219" },
  { name: "CSS (TIANHE)",   color: "#ffb800", type: "station",       group: "stations",  tle1: "1 48274U 21035A   24340.50000000  .00013816  00000+0  15863-3 0  9991", tle2: "2 48274  41.4748 282.0519 0005816 354.0547   6.0468 15.61614073193632" },
  { name: "NOAA 19",        color: "#a78bfa", type: "weather",       group: "weather",   tle1: "1 33591U 09005A   24340.50000000  .00000218  00000+0  12048-3 0  9993", tle2: "2 33591  99.1681 286.3512 0013702 115.7182 244.5144 14.12502153364802" },
  { name: "GOES-18",        color: "#a78bfa", type: "weather",       group: "weather",   tle1: "1 51850U 22021A   24340.70833333 -.00000247  00000+0  00000+0 0  9990", tle2: "2 51850   0.0486 160.1235 0000824  86.2637 144.3251  1.00270040 10076" },
  { name: "GPS BIIR-2",     color: "#ffb800", type: "navigation",    group: "gps",       tle1: "1 24876U 97035A   24340.50000000 -.00000035  00000+0  00000+0 0  9993", tle2: "2 24876  55.6714  63.8438 0046062 209.0787 150.6462  2.00560735199993" },
  { name: "GPS BIIR-3",     color: "#ffb800", type: "navigation",    group: "gps",       tle1: "1 26360U 00025A   24340.50000000 -.00000018  00000+0  00000+0 0  9997", tle2: "2 26360  52.8437 115.7547 0167062 322.2564  36.5124  2.00561774178904" },
  { name: "STARLINK-1007",  color: "#00f5ff", type: "constellation", group: "starlink",  tle1: "1 44713U 19074A   24340.50000000  .00002755  00000+0  19261-3 0  9995", tle2: "2 44713  53.0546  84.2671 0001420  95.5867 264.5276 15.06382973271143" },
  { name: "STARLINK-1008",  color: "#00f5ff", type: "constellation", group: "starlink",  tle1: "1 44714U 19074B   24340.50000000  .00002892  00000+0  20142-3 0  9991", tle2: "2 44714  53.0545  84.2616 0001292  88.4327 271.6806 15.06416655271157" },
  { name: "STARLINK-1009",  color: "#00f5ff", type: "constellation", group: "starlink",  tle1: "1 44715U 19074C   24340.50000000  .00002811  00000+0  19632-3 0  9997", tle2: "2 44715  53.0540  84.2584 0001389  91.2441 268.8784 15.06402987271162" },
  { name: "STARLINK-1010",  color: "#00f5ff", type: "constellation", group: "starlink",  tle1: "1 44716U 19074D   24340.50000000  .00002833  00000+0  19787-3 0  9992", tle2: "2 44716  53.0542  84.2601 0001412  90.1196 269.9988 15.06396943271175" },
  { name: "GALILEO-M1",     color: "#ff6b35", type: "navigation",    group: "galileo",   tle1: "1 37846U 11060A   24340.50000000 -.00000002  00000+0  10000-3 0  9997", tle2: "2 37846  55.6508  82.7003 0003156  17.4601 342.6593  1.70475223 72103" },
  { name: "GALILEO-M2",     color: "#ff6b35", type: "navigation",    group: "galileo",   tle1: "1 37847U 11060B   24340.50000000 -.00000001  00000+0  10000-3 0  9994", tle2: "2 37847  55.6462  82.6950 0003487  19.0322 341.0878  1.70474782 72100" },
  { name: "AQUA",           color: "#00ff88", type: "active",        group: "active",    tle1: "1 27424U 02022A   24340.50000000  .00000083  00000+0  22766-4 0  9996", tle2: "2 27424  98.2041 339.5889 0001520  83.8196 276.3164 14.57112893196034" },
  { name: "TERRA",          color: "#00ff88", type: "active",        group: "active",    tle1: "1 25994U 99068A   24340.50000000  .00000082  00000+0  24074-4 0  9997", tle2: "2 25994  98.1979 340.1429 0001177  90.6481 269.4855 14.57108970319413" },
  { name: "HUBBLE",         color: "#00ff88", type: "active",        group: "active",    tle1: "1 20580U 90037B   24340.50000000  .00000851  00000+0  43083-4 0  9999", tle2: "2 20580  28.4703 188.7783 0002583 280.3897  79.6816 15.09288929516614" },
  { name: "SENTINEL-2A",    color: "#00ff88", type: "active",        group: "active",    tle1: "1 40697U 15028A   24340.50000000  .00000080  00000+0  46001-4 0  9993", tle2: "2 40697  98.5686  42.1218 0001043  90.3163 269.8148 14.30817462480034" },
  { name: "LANDSAT-9",      color: "#00ff88", type: "active",        group: "active",    tle1: "1 49260U 21088A   24340.50000000  .00000082  00000+0  41574-4 0  9990", tle2: "2 49260  98.2022  24.5987 0001315  86.5062 273.6265 14.57148029178213" },
  { name: "STARLINK-2001",  color: "#00f5ff", type: "constellation", group: "starlink",  tle1: "1 47688U 21006A   24340.50000000  .00003211  00000+0  22198-3 0  9998", tle2: "2 47688  53.0542 100.5512 0001302  79.1419 280.9903 15.06385491195346" },
  { name: "STARLINK-2002",  color: "#00f5ff", type: "constellation", group: "starlink",  tle1: "1 47689U 21006B   24340.50000000  .00003198  00000+0  22107-3 0  9992", tle2: "2 47689  53.0548 100.5490 0001395  80.0123 279.9847 15.06381453195351" },
  { name: "STARLINK-3001",  color: "#00f5ff", type: "constellation", group: "starlink",  tle1: "1 52289U 22036A   24340.50000000  .00002987  00000+0  20873-3 0  9994", tle2: "2 52289  53.2186 136.5274 0001512  83.2184 276.8936 15.06371234148523" },
  { name: "METOP-B",        color: "#a78bfa", type: "weather",       group: "weather",   tle1: "1 38771U 12049A   24340.50000000  .00000004  00000+0  25521-4 0  9996", tle2: "2 38771  98.7029 294.2133 0001059 118.3617 241.7680 14.21499018630241" },
  { name: "METOP-C",        color: "#a78bfa", type: "weather",       group: "weather",   tle1: "1 43689U 18087A   24340.50000000  .00000002  00000+0  17694-4 0  9999", tle2: "2 43689  98.7073 294.1892 0001220 115.3843 244.7503 14.21502164295301" },
  { name: "SUOMI NPP",      color: "#a78bfa", type: "weather",       group: "weather",   tle1: "1 37849U 11061A   24340.50000000  .00000082  00000+0  54083-4 0  9992", tle2: "2 37849  98.7285 294.3412 0001095 111.5523 248.5788 14.19551138670041" },
  { name: "JASON-3",        color: "#00ff88", type: "active",        group: "active",    tle1: "1 41240U 16002A   24340.50000000  .00000083  00000+0  21894-4 0  9997", tle2: "2 41240  66.0397  18.0192 0001171 285.0413  75.0003 12.80879762313541" },
  { name: "GRACE-FO 1",     color: "#00ff88", type: "active",        group: "active",    tle1: "1 43476U 18047A   24340.50000000  .00001200  00000+0  35619-4 0  9993", tle2: "2 43476  88.9975 134.0423 0001813  89.7612 270.3642 15.59023524359212" },
];

export function useSatelliteData() {
  const { layers, setSatellites, setTotalSatellites } = useWorldView();
  const tleDataRef = useRef<TLERecord[]>([]);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isMountedRef = useRef(true);
  const loadedRef = useRef(false);
  const [status, setStatus] = useState<string>("");

  // ── Wait for satellite.js CDN script ─────────────────────────────
  const waitForSatJS = useCallback((): Promise<any> => {
    return new Promise((resolve) => {
      const check = () => {
        const s = (window as any).satellite;
        if (s?.twoline2satrec) { resolve(s); return; }
        setTimeout(check, 200);
      };
      check();
    });
  }, []);

  // ── Fetch TLEs directly from browser (CelesTrak has CORS headers) ─
  const fetchTLEs = useCallback(async () => {
    setStatus("Fetching TLE data...");
    const all: TLERecord[] = [];
    const seen = new Set<string>();

    // Fetch all sources in parallel
    await Promise.allSettled(
      TLE_SOURCES.map(async (src) => {
        try {
          const res = await fetch(src.url, {
            headers: { "Accept": "text/plain" },
            cache: "no-store",
          });
          if (!res.ok) throw new Error(`${res.status}`);
          const text = await res.text();
          if (!text.includes("1 ")) throw new Error("not TLE data");
          const records = parseTLE(text, src.color, src.type, src.group, src.cap);
          records.forEach((r) => {
            const key = r.tle1.substring(2, 7).trim();
            if (!seen.has(key)) { seen.add(key); all.push(r); }
          });
          console.log(`✅ ${src.group}: ${records.length} TLEs`);
        } catch (e) {
          console.warn(`⚠ ${src.group} fetch failed:`, e);
        }
      })
    );

    if (all.length > 0) {
      tleDataRef.current = all.slice(0, MAX_RENDER);
      console.log(`📡 Total TLEs loaded: ${tleDataRef.current.length}`);
      setStatus(`${tleDataRef.current.length} satellites loaded`);
    } else {
      // Network blocked — use embedded fallback
      console.warn("🚨 All TLE fetches failed — using embedded fallback dataset");
      tleDataRef.current = FALLBACK_TLES;
      setStatus(`Network blocked — showing ${FALLBACK_TLES.length} demo satellites`);
    }
  }, []);

  // ── Propagate all satellites to current positions ─────────────────
  const propagate = useCallback((sat: any) => {
    if (!isMountedRef.current || !tleDataRef.current.length) return;

    const now = new Date();
    const positions: SatellitePosition[] = [];

    for (const tle of tleDataRef.current) {
      try {
        const satrec = sat.twoline2satrec(tle.tle1, tle.tle2);
        const pv = sat.propagate(satrec, now);
        if (!pv?.position || pv.position === true) continue;
        const gmst = sat.gstime(now);
        const geo = sat.eciToGeodetic(pv.position, gmst);
        const lat = sat.degreesLat(geo.latitude);
        const lng = sat.degreesLong(geo.longitude);
        const alt = geo.height;
        if (isNaN(lat) || isNaN(lng) || isNaN(alt) || alt < 0) continue;
        positions.push({ name: tle.name, lat, lng, alt, velocity: 7.8, color: tle.color, type: tle.type, group: tle.group, tle1: tle.tle1, tle2: tle.tle2 });
      } catch { /* skip bad TLE */ }
    }

    setSatellites(positions);
    setTotalSatellites(positions.length);

    // Schedule next update
    if (isMountedRef.current && layers.satellites) {
      timerRef.current = setTimeout(() => propagate(sat), 3000);
    }
  }, [layers.satellites, setSatellites, setTotalSatellites]);

  // ── Main effect ───────────────────────────────────────────────────
  useEffect(() => {
    isMountedRef.current = true;
    if (!layers.satellites) {
      if (timerRef.current) clearTimeout(timerRef.current);
      setSatellites([]);
      setTotalSatellites(0);
      loadedRef.current = false;
      return;
    }

    const start = async () => {
      // 1. Load TLEs (only once per session)
      if (!loadedRef.current) {
        await fetchTLEs();
        loadedRef.current = true;
      }
      if (!isMountedRef.current) return;

      // 2. Wait for satellite.js
      const sat = await waitForSatJS();
      if (!isMountedRef.current) return;

      // 3. Start loop
      propagate(sat);
    };

    start();

    return () => {
      isMountedRef.current = false;
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [layers.satellites]); // eslint-disable-line

  return { status };
}
