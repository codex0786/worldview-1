"use client";
import { useWorldView } from "@/lib/WorldViewContext";
import { format } from "date-fns";
import { useEffect, useState } from "react";

interface Props { isDayNight?: boolean; isFollowing?: boolean; }

export default function HUD({ isDayNight = true, isFollowing = false }: Props) {
  const { totalFlights, lastUpdate, isLoading, totalSatellites, layers, cameraPosition, spaceWeather } = useWorldView();
  const [currentTime, setCurrentTime] = useState<Date | null>(null);

  useEffect(() => {
    setCurrentTime(new Date());
    const t = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(t);
  }, []);

  return (
    <header className="fixed top-0 left-0 right-0 z-50 flex items-center justify-between px-6 py-3 glass-panel border-b border-panel-border"
      style={{borderTop:"none",borderLeft:"none",borderRight:"none"}}>
      {/* Left — Logo */}
      <div className="flex items-center gap-4">
        <div className="relative">
          <div className="w-2 h-2 rounded-full bg-neon-cyan" style={{boxShadow:"0 0 8px #00f5ff, 0 0 16px #00f5ff"}} />
          <div className="absolute inset-0 rounded-full bg-neon-cyan opacity-40 ping-neon" />
        </div>
        <div>
          <h1 className="text-sm font-bold tracking-[0.4em] uppercase glow-cyan" style={{fontFamily:"'Syne', sans-serif"}}>WORLDVIEW</h1>
          <p className="text-[9px] font-mono text-slate-500 tracking-[0.3em]">GLOBAL INTELLIGENCE PLATFORM v6</p>
        </div>
        {/* Status badges */}
        <div className="flex items-center gap-2 ml-2">
          {isDayNight && (
            <div className="flex items-center gap-1 px-2 py-0.5 rounded-full glass-panel" style={{border:"1px solid rgba(255,184,0,0.2)"}}>
              <span className="text-[8px]">🌞</span>
              <span className="text-[7px] font-mono text-amber-400/70">LIVE</span>
            </div>
          )}
          {isFollowing && (
            <div className="flex items-center gap-1 px-2 py-0.5 rounded-full glass-panel" style={{border:"1px solid rgba(0,245,255,0.3)"}}>
              <div className="w-1 h-1 rounded-full bg-neon-cyan" style={{animation:"ping-neon 1s infinite"}} />
              <span className="text-[7px] font-mono text-neon-cyan">TRACKING</span>
            </div>
          )}
          {spaceWeather?.alertLevel === "alert" && (
            <div className="flex items-center gap-1 px-2 py-0.5 rounded-full" style={{background:"rgba(255,59,59,0.15)",border:"1px solid rgba(255,59,59,0.4)"}}>
              <span className="text-[8px]">⚡</span>
              <span className="text-[7px] font-mono text-red-400">SOLAR STORM</span>
            </div>
          )}
        </div>
      </div>

      {/* Center — Live stats */}
      <div className="flex items-center gap-6">
        <Stat label="LIVE AIRCRAFT" value={isLoading ? "—" : totalFlights.toLocaleString()} color="cyan" loading={isLoading} />
        {layers.satellites && <Stat label="SATELLITES" value={totalSatellites > 0 ? totalSatellites.toLocaleString() : "—"} color="amber" />}
        <Stat label="ALTITUDE" value={cameraPosition.alt > 1000 ? `${Math.round(cameraPosition.alt/1000).toLocaleString()} km` : `${Math.round(cameraPosition.alt)} m`} color="green" />
        <Stat label="VIEW" value={`${cameraPosition.lat.toFixed(1)}° ${cameraPosition.lng.toFixed(1)}°`} color="green" />
      </div>

      {/* Right — Time */}
      <div className="flex items-center gap-4">
        <div className="text-right">
          <p className="text-xs font-mono glow-cyan" suppressHydrationWarning>
            {currentTime ? format(currentTime, "HH:mm:ss") : "——:——:——"} <span className="text-slate-500">UTC</span>
          </p>
          <p className="text-[9px] font-mono text-slate-600" suppressHydrationWarning>
            {currentTime ? format(currentTime, "dd MMM yyyy") : ""}
          </p>
        </div>
        <div className="flex items-center gap-2 border-l border-panel-border pl-4">
          <div className={`w-1.5 h-1.5 rounded-full ${isLoading ? "bg-neon-amber" : "bg-neon-green"}`}
            style={{boxShadow:isLoading?"0 0 6px #ffb800":"0 0 6px #00ff88"}} />
          <span className="text-[9px] font-mono text-slate-400 tracking-widest">{isLoading ? "LOADING" : "LIVE"}</span>
        </div>
      </div>
    </header>
  );
}

function Stat({ label, value, color, loading }: { label: string; value: string; color: "cyan"|"amber"|"green"; loading?: boolean }) {
  const cls = { cyan:"glow-cyan", amber:"glow-amber", green:"glow-green" };
  return (
    <div className="text-center">
      <p className="text-[8px] font-mono text-slate-500 tracking-[0.2em] uppercase mb-0.5">{label}</p>
      <p className={`text-sm font-mono font-medium ${cls[color]}`}>
        {loading ? <span className="opacity-50" style={{animation:"blink 1.2s step-end infinite"}}>——</span> : value}
      </p>
    </div>
  );
}
