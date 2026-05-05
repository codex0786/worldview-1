"use client";
import { useWorldView } from "@/lib/WorldViewContext";
import { useEffect, useState } from "react";
import { flightsByCountry } from "@/lib/flightUtils";
import { KP_LABELS, kpColor } from "@/lib/spaceWeatherUtils";

export default function StatusBar() {
  const { flights, totalFlights, totalSatellites, totalVessels, totalFires, totalCameras, totalWeather, jammingZones, spaceWeather, earthquakes, lightningStrikes, globalAlerts, layers } = useWorldView();
  const [topCountries, setTopCountries] = useState<[string, number][]>([]);
  useEffect(() => {
    if (!flights.length) return;
    setTopCountries(Object.entries(flightsByCountry(flights)).sort((a, b) => b[1] - a[1]).slice(0, 3));
  }, [flights]);

  const stats = [
    { active: layers.airTraffic,                          icon: "✈",  value: totalFlights.toLocaleString(),     color: "#00f5ff" },
    { active: layers.satellites && totalSatellites > 0,  icon: "🛰",  value: totalSatellites.toLocaleString(),  color: "#ffb800" },
    { active: layers.maritime && totalVessels > 0,       icon: "🚢",  value: totalVessels.toLocaleString(),     color: "#00ff88" },
    { active: layers.weather && totalWeather > 0,        icon: "🌡",  value: `${totalWeather}`,                 color: "#a78bfa" },
    { active: layers.fires && totalFires > 0,            icon: "🔥",  value: totalFires.toLocaleString(),       color: "#ff6b35" },
    { active: layers.cctv && totalCameras > 0,           icon: "📷",  value: totalCameras.toLocaleString(),     color: "#f472b6" },
    { active: layers.jamming && jammingZones.length > 0, icon: "📡",  value: `${jammingZones.length}z`,         color: "#ff0066" },
    { active: layers.earthquakes && earthquakes.length > 0, icon: "🌍", value: `${earthquakes.length}`,        color: "#ff6b35" },
    { active: layers.lightning && lightningStrikes.length > 0, icon: "⚡", value: `${lightningStrikes.length}`, color: "#ffffa0" },
    { active: layers.alerts && globalAlerts.length > 0,  icon: "🚨",  value: `${globalAlerts.length}`,         color: "#ff3b3b" },
  ].filter((s) => s.active);

  return (
    <footer className="fixed bottom-0 left-0 right-0 z-50 glass-panel border-t border-panel-border px-6 py-1.5">
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-3 flex-wrap">
          <div className="flex items-center gap-1.5 flex-shrink-0">
            <div className="w-1.5 h-1.5 rounded-full bg-neon-green" style={{ boxShadow: "0 0 6px #00ff88" }} />
            <span className="text-[9px] font-mono text-slate-500">LIVE</span>
          </div>
          {stats.map((s, i) => (
            <span key={i} className="text-[9px] font-mono flex-shrink-0" style={{ color: s.color }}>
              {s.icon} {s.value}
            </span>
          ))}
          {layers.spaceWeather && spaceWeather && (
            <span className="text-[9px] font-mono flex-shrink-0" style={{ color: kpColor(spaceWeather.kpIndex) }}>
              ☀️ Kp {spaceWeather.kpIndex.toFixed(1)} {KP_LABELS[spaceWeather.kpLevel]}
            </span>
          )}
        </div>
        <div className="hidden lg:flex items-center gap-2">
          {topCountries.map(([c, n]) => (
            <span key={c} className="text-[8px] font-mono text-slate-500 flex-shrink-0">
              {c.split(" ")[0].toUpperCase()} <span className="text-neon-cyan">{n}</span>
            </span>
          ))}
        </div>
        <span className="text-[8px] font-mono text-slate-700 flex-shrink-0 hidden md:block">
          OPENSKY·CELESTRAK·AISHUB·NASA·OWM·NOAA·USGS·GDACS·BLITZORTUNG · v7.0
        </span>
      </div>
    </footer>
  );
}
