"use client";

import { useWorldView } from "@/lib/WorldViewContext";
import { kpColor, KP_LABELS, formatXrayFlux, ALERT_COLORS } from "@/lib/spaceWeatherUtils";
import { useState } from "react";

export default function SpaceWeatherPanel() {
  const { spaceWeather, layers } = useWorldView();
  const [expanded, setExpanded] = useState(false);

  if (!layers.spaceWeather || !spaceWeather) return null;

  const kpCol = kpColor(spaceWeather.kpIndex);
  const alertCol = ALERT_COLORS[spaceWeather.alertLevel];
  const hasAlerts = spaceWeather.alerts.length > 0;

  return (
    <div className="fixed top-16 right-4 z-50 glass-panel rounded-lg overflow-hidden"
      style={{ width: expanded ? "300px" : "180px", transition: "width 0.3s ease", borderColor: hasAlerts ? alertCol + "44" : "#ffffff11",
        boxShadow: hasAlerts ? `0 0 20px ${alertCol}22` : "none" }}>

      {/* Header row — always visible */}
      <div className="flex items-center gap-2 px-3 py-2 cursor-pointer" onClick={() => setExpanded(!expanded)}>
        <span className="text-sm">☀️</span>
        <div className="flex-1 min-w-0">
          <p className="text-[8px] font-mono text-slate-500 tracking-widest">SPACE WEATHER</p>
          <div className="flex items-center gap-2">
            <span className="text-[10px] font-mono font-bold" style={{ color: kpCol }}>Kp {spaceWeather.kpIndex.toFixed(1)}</span>
            <span className="text-[8px] font-mono" style={{ color: kpCol }}>{KP_LABELS[spaceWeather.kpLevel]}</span>
            {hasAlerts && <div className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: alertCol, animation: "ping-neon 1s ease-out infinite" }} />}
          </div>
        </div>
        <span className="text-slate-500 text-xs">{expanded ? "▲" : "▼"}</span>
      </div>

      {/* Expanded content */}
      {expanded && (
        <div className="border-t border-panel-border px-3 py-3 space-y-3">

          {/* Alert banners */}
          {spaceWeather.alerts.map((alert, i) => (
            <div key={i} className="px-2 py-1.5 rounded text-[8px] font-mono"
              style={{ background: alertCol + "15", border: `1px solid ${alertCol}33`, color: alertCol }}>
              {alert}
            </div>
          ))}

          {/* Kp gauge */}
          <div>
            <div className="flex justify-between mb-1">
              <span className="text-[8px] font-mono text-slate-500">Kp INDEX</span>
              <span className="text-[9px] font-mono" style={{ color: kpCol }}>{spaceWeather.kpIndex.toFixed(1)} / 9</span>
            </div>
            <div className="w-full h-2 rounded-full bg-white/5 overflow-hidden">
              <div className="h-full rounded-full transition-all"
                style={{ width: `${(spaceWeather.kpIndex / 9) * 100}%`, background: `linear-gradient(90deg, #00ff88, ${kpCol})`, boxShadow: `0 0 8px ${kpCol}66` }} />
            </div>
            <div className="flex justify-between mt-0.5">
              {["0","3","5","7","9"].map((v) => <span key={v} className="text-[6px] font-mono text-slate-700">{v}</span>)}
            </div>
          </div>

          {/* Solar wind */}
          <div className="grid grid-cols-2 gap-2">
            <SWCell label="SOLAR WIND" value={`${Math.round(spaceWeather.solarWindSpeed)} km/s`} color="#ffb800" />
            <SWCell label="DENSITY" value={`${spaceWeather.solarWindDensity.toFixed(1)} p/cc`} color="#a78bfa" />
            <SWCell label="Bt FIELD" value={`${spaceWeather.magneticFieldBt.toFixed(1)} nT`} color="#60a5fa" />
            <SWCell label="Bz (z-axis)" value={`${spaceWeather.magneticFieldBz.toFixed(1)} nT`}
              color={spaceWeather.magneticFieldBz < -5 ? "#ff3b3b" : "#00ff88"} />
          </div>

          {/* X-ray / flare */}
          <div className="bg-white/[0.03] rounded p-2 border border-white/5">
            <div className="flex justify-between">
              <span className="text-[8px] font-mono text-slate-500">X-RAY FLUX</span>
              <span className="text-[9px] font-mono"
                style={{ color: spaceWeather.flareClass === "X" ? "#ff3b3b" : spaceWeather.flareClass === "M" ? "#ff6b35" : "#00ff88" }}>
                {spaceWeather.flareClass !== "none" ? formatXrayFlux(spaceWeather.xrayFlux) : "Quiet"}
              </span>
            </div>
            <p className="text-[7px] font-mono text-slate-600 mt-0.5">
              {spaceWeather.flareClass === "X" ? "⚠ Strong radio blackout" :
               spaceWeather.flareClass === "M" ? "Moderate radio blackout possible" :
               "No significant solar activity"}
            </p>
          </div>

          {/* Aurora note */}
          {spaceWeather.kpIndex >= 4 && (
            <div className="bg-purple-900/20 rounded p-2 border border-purple-500/20">
              <p className="text-[8px] font-mono" style={{ color: "#c084fc" }}>
                🌌 Aurora visible to ~{Math.max(90 - spaceWeather.kpIndex * 4, 45).toFixed(0)}° latitude
              </p>
            </div>
          )}

          <p className="text-[7px] font-mono text-slate-700 text-right">NOAA SWPC · updates 1min</p>
        </div>
      )}
    </div>
  );
}

function SWCell({ label, value, color }: { label: string; value: string; color: string }) {
  return (
    <div className="bg-white/[0.03] rounded p-1.5 border border-white/5">
      <p className="text-[7px] font-mono text-slate-600 tracking-widest mb-0.5">{label}</p>
      <p className="text-[9px] font-mono font-bold" style={{ color }}>{value}</p>
    </div>
  );
}
