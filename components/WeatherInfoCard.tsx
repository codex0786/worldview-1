"use client";

import { useWorldView } from "@/lib/WorldViewContext";
import { windDirLabel, beaufortScale, formatTemp, pressureTrend, msToKnots } from "@/lib/weatherUtils";

export default function WeatherInfoCard() {
  const { selectedWeather, setSelectedWeather } = useWorldView();
  if (!selectedWeather) return null;

  const color = selectedWeather.color;

  return (
    <aside
      className="fixed right-4 top-1/2 -translate-y-1/2 z-50 glass-panel rounded-lg w-72 overflow-hidden"
      style={{ boxShadow: `0 0 40px rgba(0,0,0,0.4), 0 0 1px ${color}44`, borderColor: color + "22" }}
    >
      <div className="px-4 py-3 flex items-center justify-between border-b" style={{ borderColor: color + "22" }}>
        <div>
          <div className="flex items-center gap-2">
            <span className="text-2xl">{selectedWeather.icon}</span>
            <div>
              <h2 className="text-sm font-mono font-bold tracking-wider" style={{ color, textShadow: `0 0 10px ${color}88` }}>
                {selectedWeather.name.toUpperCase()}
              </h2>
              <p className="text-[9px] font-mono text-slate-500 capitalize">{selectedWeather.condition}</p>
            </div>
          </div>
        </div>
        <button onClick={() => setSelectedWeather(null)} className="text-slate-500 hover:text-white text-lg leading-none">×</button>
      </div>

      {/* Big temperature display */}
      <div className="px-4 py-4 flex items-center justify-between border-b border-panel-border">
        <div>
          <p className="text-4xl font-mono font-bold" style={{ color, textShadow: `0 0 20px ${color}66` }}>
            {selectedWeather.temp}°C
          </p>
          <p className="text-[9px] font-mono text-slate-500 mt-1">
            Feels like {formatTemp(selectedWeather.feelsLike)}
          </p>
        </div>
        <div className="text-right">
          <div className="text-[9px] font-mono text-slate-400 mb-1">
            <span className="text-slate-500">SEVERITY </span>
            <span style={{ color }}>{selectedWeather.severity.toUpperCase()}</span>
          </div>
          <div className="text-[9px] font-mono text-slate-500">
            ☁ {selectedWeather.cloudCover}% cover
          </div>
          <div className="text-[9px] font-mono text-slate-500">
            👁 {(selectedWeather.visibility / 1000).toFixed(1)} km vis
          </div>
        </div>
      </div>

      {/* Data grid */}
      <div className="px-4 py-3 grid grid-cols-2 gap-3">
        <Cell label="WIND" value={`${selectedWeather.windSpeed.toFixed(1)} m/s`} sub={`${windDirLabel(selectedWeather.windDir)} · ${msToKnots(selectedWeather.windSpeed)} kts`} color="#00f5ff" />
        <Cell label="BEAUFORT" value={beaufortScale(selectedWeather.windSpeed)} sub={`${Math.round(selectedWeather.windDir)}° heading`} color="#60a5fa" />
        <Cell label="HUMIDITY" value={`${selectedWeather.humidity}%`} sub="" color="#a78bfa" />
        <Cell label="PRESSURE" value={`${selectedWeather.pressure} hPa`} sub={pressureTrend(selectedWeather.pressure)} color="#ffb800" />
        <Cell label="LATITUDE" value={`${selectedWeather.lat.toFixed(3)}°`} sub="" color="#00ff88" />
        <Cell label="LONGITUDE" value={`${selectedWeather.lng.toFixed(3)}°`} sub="" color="#00ff88" />
      </div>

      <div className="px-4 pb-3 border-t border-panel-border pt-2">
        <p className="text-[8px] font-mono text-slate-500">
          SOURCE: OPENWEATHERMAP · UPDATED EVERY 10 MIN
        </p>
        {(selectedWeather as any).fallback && (
          <p className="text-[8px] font-mono text-neon-amber mt-1">
            ⚠ DEMO DATA · Add OPENWEATHER_KEY to .env.local for live data
          </p>
        )}
      </div>
    </aside>
  );
}

function Cell({ label, value, sub, color }: { label: string; value: string; sub: string; color: string }) {
  return (
    <div className="bg-white/[0.03] rounded p-2 border border-white/5">
      <p className="text-[7px] font-mono text-slate-500 tracking-widest mb-1">{label}</p>
      <p className="text-xs font-mono font-medium leading-tight" style={{ color, textShadow: `0 0 8px ${color}66` }}>{value}</p>
      {sub && <p className="text-[8px] font-mono text-slate-600 mt-0.5">{sub}</p>}
    </div>
  );
}
