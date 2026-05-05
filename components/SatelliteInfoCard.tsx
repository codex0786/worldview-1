"use client";

import { useWorldView } from "@/lib/WorldViewContext";
import { SAT_TYPE_META, formatAltitude, orbitalPeriod, estimateAltitude } from "@/lib/satelliteUtils";
import { useState, useEffect } from "react";
import { computeGroundTrack } from "@/lib/satelliteUtils";

export default function SatelliteInfoCard() {
  const { selectedSatellite, setSelectedSatellite } = useWorldView();
  const [period, setPeriod] = useState<number | null>(null);
  const [estAlt, setEstAlt] = useState<number | null>(null);

  useEffect(() => {
    if (!selectedSatellite) return;
    setPeriod(orbitalPeriod(selectedSatellite.tle2));
    setEstAlt(estimateAltitude(selectedSatellite.tle2));
  }, [selectedSatellite]);

  if (!selectedSatellite) return null;

  const meta = SAT_TYPE_META[selectedSatellite.type] || SAT_TYPE_META["active"];
  const color = selectedSatellite.color;

  return (
    <aside
      className="fixed right-4 top-1/2 -translate-y-1/2 z-50 glass-panel rounded-lg w-72 overflow-hidden"
      style={{
        boxShadow: `0 0 40px rgba(0,245,255,0.06), 0 0 1px ${color}44`,
        borderColor: color + "22",
        animation: "slideIn 0.25s cubic-bezier(0.4,0,0.2,1)",
      }}
    >
      {/* Header */}
      <div
        className="px-4 py-3 flex items-center justify-between border-b"
        style={{ borderColor: color + "22" }}
      >
        <div>
          <div className="flex items-center gap-2">
            <span className="text-lg">{meta.icon}</span>
            <h2
              className="text-sm font-mono font-bold tracking-wider leading-tight max-w-[180px] truncate"
              style={{ color, textShadow: `0 0 10px ${color}88` }}
            >
              {selectedSatellite.name}
            </h2>
          </div>
          <p className="text-[9px] font-mono text-slate-500 mt-0.5 tracking-widest">
            {meta.label.toUpperCase()} · {selectedSatellite.group.toUpperCase()}
          </p>
        </div>
        <button
          onClick={() => setSelectedSatellite(null)}
          className="text-slate-500 hover:text-white text-lg leading-none transition-colors flex-shrink-0"
        >
          ×
        </button>
      </div>

      {/* ISS special banner */}
      {selectedSatellite.type === "station" && (
        <div
          className="mx-3 mt-3 px-3 py-2 rounded text-[10px] font-mono text-center"
          style={{
            background: "rgba(255,255,255,0.05)",
            border: "1px solid rgba(255,255,255,0.15)",
            color: "#ffffff",
          }}
        >
          🌍 International Space Station · {Math.round(selectedSatellite.alt)} km above Earth
        </div>
      )}

      {/* Data grid */}
      <div className="px-4 py-3 grid grid-cols-2 gap-3">
        <SatCell
          label="ALTITUDE"
          value={`${Math.round(selectedSatellite.alt).toLocaleString()} km`}
          sub={estAlt ? formatAltitude(estAlt) : ""}
          color={color}
        />
        <SatCell
          label="VELOCITY"
          value={`~7.8 km/s`}
          sub="28,000 km/h"
          color="#00ff88"
        />
        <SatCell
          label="LATITUDE"
          value={`${selectedSatellite.lat.toFixed(2)}°`}
          sub={selectedSatellite.lat > 0 ? "North" : "South"}
          color="#a78bfa"
        />
        <SatCell
          label="LONGITUDE"
          value={`${selectedSatellite.lng.toFixed(2)}°`}
          sub={selectedSatellite.lng > 0 ? "East" : "West"}
          color="#a78bfa"
        />
        <SatCell
          label="ORB. PERIOD"
          value={period ? `${Math.round(period)} min` : "—"}
          sub={period ? `${(period / 60).toFixed(1)} hrs` : ""}
          color="#ffb800"
        />
        <SatCell
          label="ORBIT CLASS"
          value={estAlt ? (estAlt > 35000 ? "GEO" : estAlt > 2000 ? "MEO" : "LEO") : "—"}
          sub={estAlt ? `~${Math.round(estAlt).toLocaleString()} km` : ""}
          color="#ffb800"
        />
      </div>

      {/* TLE data */}
      <div className="px-4 pb-3 border-t border-panel-border">
        <p className="text-[8px] font-mono text-slate-500 tracking-widest mt-3 mb-1.5">
          TLE DATA
        </p>
        <div
          className="rounded p-2 text-[8px] font-mono text-slate-400 leading-relaxed break-all"
          style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.06)" }}
        >
          <p className="text-slate-600 mb-0.5">LINE 1</p>
          <p className="mb-1">{selectedSatellite.tle1}</p>
          <p className="text-slate-600 mb-0.5">LINE 2</p>
          <p>{selectedSatellite.tle2}</p>
        </div>
      </div>

      {/* Description */}
      <div className="px-4 pb-4">
        <p className="text-[9px] font-mono text-slate-500">{meta.description}</p>
      </div>
    </aside>
  );
}

function SatCell({ label, value, sub, color }: {
  label: string; value: string; sub: string; color: string;
}) {
  return (
    <div className="bg-white/[0.03] rounded p-2 border border-white/5">
      <p className="text-[7px] font-mono text-slate-500 tracking-widest mb-1">{label}</p>
      <p className="text-sm font-mono font-medium leading-tight" style={{ color, textShadow: `0 0 8px ${color}66` }}>
        {value}
      </p>
      {sub && <p className="text-[8px] font-mono text-slate-600 mt-0.5">{sub}</p>}
    </div>
  );
}
