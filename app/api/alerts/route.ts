import { NextResponse } from "next/server";

export const runtime = "nodejs";

export interface GlobalAlert {
  id: string;
  type: "earthquake" | "cyclone" | "flood" | "volcano" | "drought" | "wildfire" | "tsunami";
  title: string;
  lat: number;
  lng: number;
  severity: "green" | "orange" | "red";
  description: string;
  url: string;
  time: number;
  color: string;
  affectedPop?: number;
}

const SEV_COLOR = { green: "#00ff88", orange: "#ff6b35", red: "#ff3b3b" };

export async function GET() {
  try {
    const res = await fetch("https://www.gdacs.org/xml/rss.xml", {
      headers: { "User-Agent": "WorldView-Intelligence/5.0", "Accept": "application/xml, text/xml, */*" },
      next: { revalidate: 900 },
    });
    if (!res.ok) throw new Error(`GDACS ${res.status}`);
    const xml = await res.text();

    const alerts: GlobalAlert[] = [];
    const items = xml.match(/<item>[\s\S]*?<\/item>/g) || [];

    for (const item of items.slice(0, 30)) {
      const get = (tag: string) => item.match(new RegExp(`<${tag}[^>]*>([\\s\\S]*?)<\/${tag}>`))?.[1]?.trim() || "";
      const getAttr = (tag: string, attr: string) => item.match(new RegExp(`<${tag}[^>]*${attr}="([^"]+)"`))?.[1] || "";

      const lat = parseFloat(getAttr("geo:Point", "") || get("gdacs:latitude") || "0");
      const lng = parseFloat(get("gdacs:longitude") || "0");
      const sev = (get("gdacs:alertlevel") || "green").toLowerCase() as GlobalAlert["severity"];
      const typeRaw = get("gdacs:eventtype")?.toLowerCase() || "earthquake";

      const typeMap: Record<string, GlobalAlert["type"]> = {
        eq: "earthquake", tc: "cyclone", fl: "flood", vo: "volcano", dr: "drought", wf: "wildfire",
      };

      if (!lat || !lng) continue;

      alerts.push({
        id: get("gdacs:eventid") || Math.random().toString(),
        type: typeMap[typeRaw] || "earthquake",
        title: get("title").replace(/<[^>]+>/g, ""),
        lat, lng,
        severity: sev,
        description: get("description").replace(/<[^>]+>/g, "").substring(0, 200),
        url: get("link"),
        time: new Date(get("pubDate")).getTime() || Date.now(),
        color: SEV_COLOR[sev] || "#ffb800",
        affectedPop: parseInt(get("gdacs:population")) || undefined,
      });
    }

    return NextResponse.json({ alerts, total: alerts.length });
  } catch (err) {
    console.error("GDACS error:", err);
    return NextResponse.json({ alerts: getFallbackAlerts(), total: 5, fallback: true });
  }
}

function getFallbackAlerts(): GlobalAlert[] {
  return [
    { id: "1", type: "cyclone",    title: "Tropical Cyclone WINSTON",    lat: -18.0, lng: 174.0, severity: "red",    description: "Category 5 tropical cyclone. Landfall expected within 24 hours.", url: "https://gdacs.org", time: Date.now()-3600000, color: "#ff3b3b", affectedPop: 890000 },
    { id: "2", type: "earthquake", title: "M6.2 Earthquake — Turkey",     lat: 38.72, lng: 43.51, severity: "orange", description: "Significant earthquake felt in Eastern Turkey. Search & rescue operations underway.", url: "https://gdacs.org", time: Date.now()-25200000, color: "#ff6b35", affectedPop: 250000 },
    { id: "3", type: "flood",      title: "Severe Flooding — Bangladesh", lat: 23.68, lng: 90.35, severity: "orange", description: "Riverine flooding affecting low-lying districts. 120,000 displaced.", url: "https://gdacs.org", time: Date.now()-86400000, color: "#ff6b35", affectedPop: 1200000 },
    { id: "4", type: "volcano",    title: "Eruption Alert — Etna",        lat: 37.75, lng: 14.99, severity: "green",  description: "Strombolian activity at Mt. Etna. No significant threat to populated areas.", url: "https://gdacs.org", time: Date.now()-172800000, color: "#00ff88" },
    { id: "5", type: "wildfire",   title: "Wildfire — California",        lat: 34.05, lng: -118.24, severity: "red", description: "Fast-moving wildfire. Evacuation orders in effect for 45,000 residents.", url: "https://gdacs.org", time: Date.now()-7200000, color: "#ff3b3b", affectedPop: 45000 },
  ];
}
