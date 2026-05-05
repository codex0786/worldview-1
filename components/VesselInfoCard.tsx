"use client";

import { useWorldView } from "@/lib/WorldViewContext";
import { SHIP_TYPE_ICONS, knotsToKmh, vesselSizeClass, countryCodeToFlag } from "@/lib/maritimeUtils";

interface VesselInfoCardProps {
  onFlyTo: (lat: number, lng: number, alt?: number) => void;
}

export default function VesselInfoCard({ onFlyTo }: VesselInfoCardProps) {
  const { selectedVessel, setSelectedVessel } = useWorldView();
  if (!selectedVessel) return null;

  const color = selectedVessel.color;
  const icon = SHIP_TYPE_ICONS[selectedVessel.shipTypeLabel] || "🚢";

  return (
    <aside
      className="fixed right-4 top-1/2 -translate-y-1/2 z-50 glass-panel rounded-lg w-72 overflow-hidden"
      style={{ boxShadow: `0 0 40px rgba(0,0,0,0.4), 0 0 1px ${color}44`, borderColor: color + "22" }}
    >
      <div className="px-4 py-3 flex items-center justify-between border-b" style={{ borderColor: color + "22" }}>
        <div>
          <div className="flex items-center gap-2">
            <span className="text-lg">{icon}</span>
            <h2 className="text-sm font-mono font-bold tracking-wider" style={{ color, textShadow: `0 0 10px ${color}88` }}>
              {selectedVessel.name || `MMSI ${selectedVessel.mmsi}`}
            </h2>
          </div>
          <p className="text-[9px] font-mono text-slate-500 mt-0.5 tracking-widest">
            {selectedVessel.shipTypeLabel.toUpperCase()} · MMSI {selectedVessel.mmsi}
          </p>
        </div>
        <button onClick={() => setSelectedVessel(null)} className="text-slate-500 hover:text-white text-lg leading-none">×</button>
      </div>

      {/* Status badge */}
      <div className="mx-3 mt-3 px-3 py-1.5 rounded text-[10px] font-mono text-center"
        style={{ background: color + "15", border: `1px solid ${color}33`, color }}>
        {selectedVessel.status.toUpperCase()}
      </div>

      {/* Data grid */}
      <div className="px-4 py-3 grid grid-cols-2 gap-3">
        <Cell label="SPEED" value={selectedVessel.speed ? `${selectedVessel.speed.toFixed(1)} kts` : "—"} sub={selectedVessel.speed ? `${knotsToKmh(selectedVessel.speed)} km/h` : ""} color={color} />
        <Cell label="COURSE" value={selectedVessel.course !== null ? `${Math.round(selectedVessel.course)}°` : "—"} sub="" color="#ffb800" />
        <Cell label="LENGTH" value={selectedVessel.length ? `${selectedVessel.length} m` : "—"} sub={vesselSizeClass(selectedVessel.length)} color="#a78bfa" />
        <Cell label="DRAUGHT" value={selectedVessel.draught ? `${selectedVessel.draught} m` : "—"} sub="" color="#60a5fa" />
        <Cell label="POSITION" value={`${selectedVessel.lat.toFixed(3)}°`} sub={`${selectedVessel.lng.toFixed(3)}°`} color="#00ff88" />
        <Cell label="FLAG" value={countryCodeToFlag(selectedVessel.flag)} sub={selectedVessel.flag || "Unknown"} color="#94a3b8" />
      </div>

      {selectedVessel.destination && (
        <div className="px-4 pb-4 border-t border-panel-border pt-3">
          <p className="text-[8px] font-mono text-slate-500 tracking-widest mb-1">DESTINATION</p>
          <p className="text-sm font-mono text-slate-200">{selectedVessel.destination}</p>
        </div>
      )}

      {/* Track on map button */}
      <div className="px-4 pb-4">
        <button
          className="w-full py-2 text-[10px] font-mono tracking-widest rounded transition-all"
          style={{
            background: "rgba(0, 245, 255, 0.06)",
            border: "1px solid rgba(0, 245, 255, 0.2)",
            color: "#00f5ff",
          }}
          onClick={() => onFlyTo(selectedVessel.lat, selectedVessel.lng)}
          onMouseEnter={(e) => {
            (e.target as HTMLButtonElement).style.background =
              "rgba(0, 245, 255, 0.12)";
          }}
          onMouseLeave={(e) => {
            (e.target as HTMLButtonElement).style.background =
              "rgba(0, 245, 255, 0.06)";
          }}
        >
          ⊕ CENTER & TRACK VESSEL
        </button>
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
