"use client";
import { useWorldView } from "@/lib/WorldViewContext";
import type { LayerConfig } from "@/lib/WorldViewContext";
import { useState } from "react";
import { useLightningData } from "@/lib/useLightningData";

interface LayerDef { key: keyof LayerConfig; icon: string; label: string; sublabel: string; color: string; }

const LAYERS: LayerDef[] = [
  { key: "airTraffic",   icon: "✈",  label: "AIR TRAFFIC",    sublabel: "OpenSky · ADS-B · live",           color: "#00f5ff" },
  { key: "satellites",   icon: "🛰",  label: "SATELLITES",     sublabel: "CelesTrak · SGP4 · 2500+",         color: "#ffb800" },
  { key: "maritime",     icon: "🚢",  label: "MARITIME AIS",   sublabel: "AISHub · live vessels",             color: "#00ff88" },
  { key: "weather",      icon: "🌡",  label: "WEATHER",        sublabel: "OpenWeatherMap · 25 cities",        color: "#a78bfa" },
  { key: "fires",        icon: "🔥",  label: "WILDFIRES",      sublabel: "NASA FIRMS · MODIS/VIIRS",          color: "#ff6b35" },
  { key: "cctv",         icon: "📷",  label: "CCTV FEEDS",     sublabel: "Global public cameras",             color: "#f472b6" },
  { key: "jamming",      icon: "📡",  label: "GPS JAMMING",    sublabel: "gpsjam.org · RF interference",     color: "#ff0066" },
  { key: "spaceWeather", icon: "☀️",  label: "SPACE WEATHER",  sublabel: "NOAA SWPC · Kp · aurora",          color: "#fbbf24" },
  { key: "earthquakes",  icon: "🌍",  label: "EARTHQUAKES",    sublabel: "USGS · M2.5+ · 24h",               color: "#ff6b35" },
  { key: "lightning",    icon: "⚡",  label: "LIGHTNING",      sublabel: "Blitzortung · WebSocket · live",   color: "#ffffa0" },
  { key: "alerts",       icon: "🚨",  label: "DISASTER ALERTS",sublabel: "GDACS · UN · global",              color: "#ff3b3b" },
];

function LightningStatus() {
  const { connected } = useLightningData();
  const { layers } = useWorldView();
  if (!layers.lightning) return null;
  return (
    <div className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${connected ? "bg-yellow-300" : "bg-slate-600"}`}
      style={connected ? { boxShadow: "0 0 4px #ffffa0", animation: "ping-neon 1.5s ease-out infinite" } : {}} />
  );
}

export default function LayerPanel() {
  const { layers, toggleLayer, spaceWeather, lightningStrikes } = useWorldView();
  const [collapsed, setCollapsed] = useState(false);
  const hasAlert = spaceWeather?.alertLevel === "alert" || spaceWeather?.alertLevel === "warning";

  return (
    <aside className="fixed left-4 top-1/2 -translate-y-1/2 z-50 glass-panel rounded-lg overflow-hidden"
      style={{ width: collapsed ? "48px" : "224px", transition: "width 0.3s cubic-bezier(0.4,0,0.2,1)" }}>
      <div className="flex items-center justify-between px-3 py-2.5 border-b border-panel-border cursor-pointer select-none"
        onClick={() => setCollapsed(!collapsed)}>
        {!collapsed && <span className="text-[9px] font-mono text-slate-400 tracking-[0.25em] uppercase">DATA LAYERS</span>}
        {hasAlert && !collapsed && <div className="w-1.5 h-1.5 rounded-full bg-orange-400 ml-2" style={{ animation: "ping-neon 1s ease-out infinite" }} />}
        <button className="text-neon-cyan text-xs ml-auto">{collapsed ? "›" : "‹"}</button>
      </div>

      <div className="py-1 overflow-y-auto" style={{ maxHeight: "calc(100vh - 200px)" }}>
        {LAYERS.map((layer) => {
          const active = layers[layer.key];
          return (
            <div key={layer.key} onClick={() => toggleLayer(layer.key)}
              className="flex items-center gap-3 px-3 py-2 cursor-pointer transition-colors select-none hover:bg-white/5"
              title={collapsed ? layer.label : undefined}>
              <div className="relative flex-shrink-0 w-8 h-4 rounded-full transition-all"
                style={{ background: active ? layer.color + "33" : "rgba(255,255,255,0.06)", border: `1px solid ${active ? layer.color + "88" : "rgba(255,255,255,0.1)"}` }}>
                <div className="absolute top-0.5 w-3 h-3 rounded-full transition-all"
                  style={{ left: active ? "calc(100% - 14px)" : "2px", background: active ? layer.color : "#4a5568", boxShadow: active ? `0 0 6px ${layer.color}` : "none" }} />
              </div>
              {!collapsed && (
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    <span className="text-sm leading-none">{layer.icon}</span>
                    <span className="text-[10px] font-mono font-medium tracking-wider truncate"
                      style={{ color: active ? layer.color : "#94a3b8" }}>{layer.label}</span>
                    {layer.key === "spaceWeather" && hasAlert && active && <div className="w-1 h-1 rounded-full bg-orange-400 flex-shrink-0" />}
                    {layer.key === "lightning" && active && <LightningStatus />}
                    {layer.key === "lightning" && active && lightningStrikes.length > 0 && (
                      <span className="text-[7px] font-mono text-yellow-300/70 flex-shrink-0">{lightningStrikes.length}</span>
                    )}
                  </div>
                  <p className="text-[7px] font-mono text-slate-600 truncate mt-0.5 pl-5">{layer.sublabel}</p>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Jamming legend */}
      {!collapsed && layers.jamming && (
        <div className="border-t border-panel-border px-3 py-2">
          <p className="text-[7px] font-mono text-slate-500 tracking-widest mb-1.5">GPS JAMMING INTENSITY</p>
          {[["#ffb800","Low"],["#ff6b35","Moderate"],["#ff3b3b","High"],["#ff0066","Severe"]].map(([c,l]) => (
            <div key={l} className="flex items-center gap-2 mb-1">
              <div className="w-2 h-2 rounded-full flex-shrink-0" style={{ backgroundColor: c, boxShadow: `0 0 4px ${c}` }} />
              <span className="text-[8px] font-mono text-slate-400">{l}</span>
            </div>
          ))}
        </div>
      )}

      {/* Earthquake magnitude legend */}
      {!collapsed && layers.earthquakes && (
        <div className="border-t border-panel-border px-3 py-2">
          <p className="text-[7px] font-mono text-slate-500 tracking-widest mb-1.5">MAGNITUDE SCALE</p>
          {[["#00ff88","< 3.0"],["#ffeb3b","3–4"],["#ffb800","4–5"],["#ff6b35","5–6"],["#ff3b3b","6–7"],["#ff0066","7+"]].map(([c,l]) => (
            <div key={l} className="flex items-center gap-2 mb-1">
              <div className="w-2 h-2 rounded-full flex-shrink-0" style={{ backgroundColor: c, boxShadow: `0 0 4px ${c}` }} />
              <span className="text-[8px] font-mono text-slate-400">{l}</span>
            </div>
          ))}
        </div>
      )}
    </aside>
  );
}
