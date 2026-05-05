"use client";

import { useWorldView } from "@/lib/WorldViewContext";
import { useState } from "react";

type Tab = "crew" | "telemetry" | "stream";

export default function ISSPanel() {
  const { issData, selectedSatellite, setSelectedSatellite } = useWorldView();
  const [tab, setTab] = useState<Tab>("telemetry");

  if (!selectedSatellite || !selectedSatellite.name.includes("ISS") || !issData) return null;

  const { crew, telemetry, streamUrl } = issData;
  const color = "#ffffff";

  return (
    <aside className="fixed right-4 top-1/2 -translate-y-1/2 z-50 glass-panel rounded-lg w-80 overflow-hidden"
      style={{ boxShadow: "0 0 60px rgba(255,255,255,0.05), 0 0 1px rgba(255,255,255,0.2)", borderColor: "#ffffff22", maxHeight: "85vh", overflowY: "auto" }}>

      {/* Header */}
      <div className="px-4 py-3 border-b border-panel-border">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="text-xl">🛸</span>
            <div>
              <h2 className="text-sm font-mono font-bold tracking-wider text-white" style={{ textShadow: "0 0 10px #ffffff88" }}>
                INTL SPACE STATION
              </h2>
              <p className="text-[9px] font-mono text-slate-500">Expedition 72 · {telemetry.daysInOrbit.toLocaleString()} days in orbit</p>
            </div>
          </div>
          <button onClick={() => setSelectedSatellite(null)} className="text-slate-500 hover:text-white text-lg">×</button>
        </div>

        {/* Live indicator */}
        <div className="flex items-center gap-2 mt-2">
          <div className="w-1.5 h-1.5 rounded-full bg-red-500" style={{ animation: "ping-neon 1s ease-out infinite", boxShadow: "0 0 6px #ef4444" }} />
          <span className="text-[9px] font-mono text-red-400">LIVE TELEMETRY</span>
          <span className="ml-auto text-[9px] font-mono text-slate-600">{telemetry.orbitsCompleted.toLocaleString()} orbits</span>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-panel-border">
        {(["telemetry", "crew", "stream"] as Tab[]).map((t) => (
          <button key={t} onClick={() => setTab(t)}
            className="flex-1 py-2 text-[9px] font-mono tracking-widest uppercase transition-colors"
            style={{ color: tab === t ? color : "#475569", borderBottom: tab === t ? `1px solid ${color}` : "1px solid transparent" }}>
            {t === "telemetry" ? "📊 Data" : t === "crew" ? "👨‍🚀 Crew" : "📺 Live Feed"}
          </button>
        ))}
      </div>

      {/* Telemetry Tab */}
      {tab === "telemetry" && (
        <div className="p-4 space-y-3">
          <div className="grid grid-cols-2 gap-2">
            <TelCell label="CABIN TEMP" value={`${telemetry.cabinTemp}°C`} color="#00f5ff" ok={telemetry.cabinTemp < 24} />
            <TelCell label="CO₂ LEVEL" value={`${telemetry.co2Level} mmHg`} color={telemetry.co2Level > 4 ? "#ff6b35" : "#00ff88"} ok={telemetry.co2Level <= 4} />
            <TelCell label="O₂ LEVEL" value={`${telemetry.o2Level}%`} color="#00ff88" ok={telemetry.o2Level > 19.5} />
            <TelCell label="ALTITUDE" value={`${telemetry.altitude} km`} color="#ffb800" ok />
            <TelCell label="VELOCITY" value={`${telemetry.velocity} km/s`} color="#00f5ff" ok />
            <TelCell label="BATTERY" value={`${telemetry.batteryLevel}%`} color={telemetry.batteryLevel < 50 ? "#ff6b35" : "#00ff88"} ok={telemetry.batteryLevel > 50} />
          </div>

          {/* Solar power bar */}
          <div className="bg-white/[0.03] rounded p-3 border border-white/5">
            <div className="flex justify-between mb-1.5">
              <span className="text-[8px] font-mono text-slate-500 tracking-widest">SOLAR POWER OUTPUT</span>
              <span className="text-[9px] font-mono text-yellow-400">{telemetry.solarPower > 0 ? `${telemetry.solarPower} kW` : "ECLIPSE"}</span>
            </div>
            <div className="w-full bg-white/5 rounded-full h-1.5">
              <div className="h-1.5 rounded-full transition-all" style={{
                width: `${(telemetry.solarPower / 120) * 100}%`,
                background: telemetry.solarPower > 0 ? "linear-gradient(90deg, #ffb800, #ffd700)" : "#334155",
                boxShadow: telemetry.solarPower > 0 ? "0 0 8px #ffb80066" : "none",
              }} />
            </div>
            <p className="text-[7px] font-mono text-slate-600 mt-1">{telemetry.solarPower > 0 ? "8 solar array wings · max 120kW" : "In Earth shadow — battery powered"}</p>
          </div>

          {/* Orbital info */}
          <div className="bg-white/[0.03] rounded p-2 border border-white/5">
            <p className="text-[8px] font-mono text-slate-500 mb-1">ORBITAL POSITION</p>
            <p className="text-[9px] font-mono text-slate-300">{issData.position.lat.toFixed(2)}°N {issData.position.lng.toFixed(2)}°E</p>
            <p className="text-[8px] font-mono text-slate-600 mt-0.5">51.6° inclination · 408 km altitude</p>
          </div>
        </div>
      )}

      {/* Crew Tab */}
      {tab === "crew" && (
        <div className="p-3 space-y-2">
          <p className="text-[8px] font-mono text-slate-500 tracking-widest px-1 mb-2">{crew.length} CREW MEMBERS ABOARD</p>
          {crew.map((member) => (
            <div key={member.name} className="flex items-center gap-3 bg-white/[0.03] rounded p-2.5 border border-white/5">
              <span className="text-2xl">{member.flag}</span>
              <div className="min-w-0">
                <p className="text-[10px] font-mono font-medium text-white truncate">{member.name}</p>
                <p className="text-[8px] font-mono text-slate-400">{member.role}</p>
                <p className="text-[8px] font-mono text-slate-600">{member.mission} · {member.daysInSpace}d</p>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Live Feed Tab */}
      {tab === "stream" && (
        <div>
          <div className="relative bg-black" style={{ aspectRatio: "16/9" }}>
            <iframe src={streamUrl} className="w-full h-full border-0"
              allow="autoplay; fullscreen" allowFullScreen title="ISS Live Feed" />
            <div className="absolute top-2 left-2 flex items-center gap-1.5">
              <div className="w-1.5 h-1.5 rounded-full bg-red-500" style={{ boxShadow: "0 0 6px #ef4444" }} />
              <span className="text-[9px] font-mono text-red-400 bg-black/60 px-1 rounded">NASA LIVE</span>
            </div>
          </div>
          <div className="px-4 py-2">
            <p className="text-[8px] font-mono text-slate-500">NASA ISS HD Earth Viewing Experiment · External cameras</p>
          </div>
        </div>
      )}
    </aside>
  );
}

function TelCell({ label, value, color, ok }: { label: string; value: string; color: string; ok: boolean }) {
  return (
    <div className="bg-white/[0.03] rounded p-2 border border-white/5">
      <div className="flex items-center justify-between mb-1">
        <p className="text-[7px] font-mono text-slate-500 tracking-widest">{label}</p>
        <div className="w-1 h-1 rounded-full" style={{ backgroundColor: ok ? "#00ff88" : "#ff3b3b" }} />
      </div>
      <p className="text-xs font-mono font-bold" style={{ color, textShadow: `0 0 8px ${color}66` }}>{value}</p>
    </div>
  );
}
