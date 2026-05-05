"use client";

import { useWorldView } from "@/lib/WorldViewContext";
import { FIRE_LABELS, formatFRP } from "@/lib/fireUtils";

export default function FireInfoCard() {
  const { selectedFire, setSelectedFire } = useWorldView();
  if (!selectedFire) return null;

  const color = selectedFire.color;

  return (
    <aside
      className="fixed right-4 top-1/2 -translate-y-1/2 z-50 glass-panel rounded-lg w-72 overflow-hidden"
      style={{ boxShadow: `0 0 40px rgba(255,60,0,0.1), 0 0 1px ${color}44`, borderColor: color + "22" }}
    >
      <div className="px-4 py-3 flex items-center justify-between border-b" style={{ borderColor: color + "22" }}>
        <div>
          <div className="flex items-center gap-2">
            <span className="text-lg">🔥</span>
            <h2 className="text-sm font-mono font-bold tracking-wider" style={{ color, textShadow: `0 0 10px ${color}88` }}>
              ACTIVE FIRE DETECTION
            </h2>
          </div>
          <p className="text-[9px] font-mono text-slate-500 mt-0.5 tracking-widest">
            {selectedFire.satellite} · {selectedFire.acqDate}
          </p>
        </div>
        <button onClick={() => setSelectedFire(null)} className="text-slate-500 hover:text-white text-lg leading-none">×</button>
      </div>

      {/* Intensity badge */}
      <div className="mx-3 mt-3 px-3 py-2 rounded text-[11px] font-mono font-bold text-center tracking-widest"
        style={{ background: color + "20", border: `1px solid ${color}44`, color,
          boxShadow: selectedFire.intensity === "extreme" ? `0 0 20px ${color}44` : "none",
          animation: selectedFire.intensity === "extreme" ? "blink 1.5s step-end infinite" : "none" }}>
        {selectedFire.intensity === "extreme" ? "⚠ " : ""}
        {FIRE_LABELS[selectedFire.intensity].toUpperCase()} INTENSITY FIRE
      </div>

      <div className="px-4 py-3 grid grid-cols-2 gap-3">
        <Cell label="BRIGHTNESS" value={`${Math.round(selectedFire.brightness)} K`} sub="Kelvin" color={color} />
        <Cell label="FIRE POWER" value={formatFRP(selectedFire.frp)} sub="Radiative Power" color="#ff6b35" />
        <Cell label="CONFIDENCE" value={selectedFire.confidence.toUpperCase()} sub="" color={selectedFire.confidence === "high" ? "#00ff88" : "#ffb800"} />
        <Cell label="SENSOR" value={selectedFire.satellite} sub="NASA FIRMS" color="#a78bfa" />
        <Cell label="LATITUDE" value={`${selectedFire.lat.toFixed(3)}°`} sub="" color="#60a5fa" />
        <Cell label="LONGITUDE" value={`${selectedFire.lng.toFixed(3)}°`} sub="" color="#60a5fa" />
      </div>

      <div className="px-4 pb-4 border-t border-panel-border pt-3">
        <p className="text-[8px] font-mono text-slate-500 tracking-widest mb-1">DATA SOURCE</p>
        <p className="text-[9px] font-mono text-slate-400">NASA FIRMS · VIIRS/MODIS · 375m resolution</p>
      </div>
    </aside>
  );
}

function Cell({ label, value, sub, color }: { label: string; value: string; sub: string; color: string }) {
  return (
    <div className="bg-white/[0.03] rounded p-2 border border-white/5">
      <p className="text-[7px] font-mono text-slate-500 tracking-widest mb-1">{label}</p>
      <p className="text-sm font-mono font-medium" style={{ color, textShadow: `0 0 8px ${color}66` }}>{value}</p>
      {sub && <p className="text-[8px] font-mono text-slate-600 mt-0.5">{sub}</p>}
    </div>
  );
}
