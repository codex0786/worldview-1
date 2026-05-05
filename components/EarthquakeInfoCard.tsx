"use client";
import { useWorldView } from "@/lib/WorldViewContext";
import { magLabel, depthLabel, timeAgo } from "@/lib/earthquakeUtils";

export default function EarthquakeInfoCard() {
  const { selectedQuake, setSelectedQuake } = useWorldView();
  if (!selectedQuake) return null;
  const color = selectedQuake.color;

  return (
    <aside className="fixed right-4 top-1/2 -translate-y-1/2 z-50 glass-panel rounded-lg w-72 overflow-hidden"
      style={{ boxShadow: `0 0 40px ${color}22, 0 0 1px ${color}44`, borderColor: color + "22" }}>
      <div className="px-4 py-3 flex items-center justify-between border-b" style={{ borderColor: color + "22" }}>
        <div>
          <div className="flex items-center gap-2">
            <span className="text-xl">🌍</span>
            <div>
              <h2 className="text-sm font-mono font-bold" style={{ color, textShadow: `0 0 10px ${color}88` }}>
                M{selectedQuake.magnitude.toFixed(1)} — {magLabel(selectedQuake.magnitude).toUpperCase()}
              </h2>
              <p className="text-[9px] font-mono text-slate-500 mt-0.5">{selectedQuake.place}</p>
            </div>
          </div>
        </div>
        <button onClick={() => setSelectedQuake(null)} className="text-slate-500 hover:text-white text-lg">×</button>
      </div>

      {/* Magnitude display */}
      <div className="px-4 py-4 flex items-center justify-between border-b border-panel-border">
        <div>
          <p className="text-5xl font-mono font-bold" style={{ color, textShadow: `0 0 24px ${color}66` }}>
            {selectedQuake.magnitude.toFixed(1)}
          </p>
          <p className="text-[9px] font-mono text-slate-500 mt-1">{selectedQuake.magType.toUpperCase()} scale</p>
        </div>
        <div className="text-right space-y-1">
          {selectedQuake.tsunami === 1 && (
            <div className="px-2 py-0.5 bg-blue-900/40 border border-blue-500/40 rounded text-[9px] font-mono text-blue-400">
              🌊 TSUNAMI WARNING
            </div>
          )}
          {selectedQuake.alert && (
            <div className="px-2 py-0.5 rounded text-[9px] font-mono" style={{
              background: selectedQuake.alert === "red" ? "#ff3b3b22" : selectedQuake.alert === "orange" ? "#ff6b3522" : "#00ff8822",
              border: `1px solid ${selectedQuake.alert === "red" ? "#ff3b3b" : selectedQuake.alert === "orange" ? "#ff6b35" : "#00ff88"}44`,
              color: selectedQuake.alert === "red" ? "#ff3b3b" : selectedQuake.alert === "orange" ? "#ff6b35" : "#00ff88",
            }}>
              PAGER: {selectedQuake.alert.toUpperCase()}
            </div>
          )}
          <p className="text-[9px] font-mono text-slate-500">{timeAgo(selectedQuake.time)}</p>
        </div>
      </div>

      <div className="px-4 py-3 grid grid-cols-2 gap-2">
        <Cell label="DEPTH" value={`${selectedQuake.depth} km`} sub={depthLabel(selectedQuake.depth)} color="#60a5fa" />
        <Cell label="SIGNIFICANCE" value={selectedQuake.sig.toString()} sub="USGS score" color={color} />
        <Cell label="FELT REPORTS" value={selectedQuake.felt ? selectedQuake.felt.toLocaleString() : "—"} sub="" color="#a78bfa" />
        <Cell label="LATITUDE" value={`${selectedQuake.lat.toFixed(3)}°`} sub={`${selectedQuake.lng.toFixed(3)}°`} color="#00ff88" />
      </div>

      <div className="px-4 pb-3 pt-1 border-t border-panel-border">
        <p className="text-[8px] font-mono text-slate-600">USGS National Earthquake Information Center</p>
        <p className="text-[8px] font-mono text-slate-700">{new Date(selectedQuake.time).toUTCString()}</p>
      </div>
    </aside>
  );
}

function Cell({ label, value, sub, color }: { label: string; value: string; sub: string; color: string }) {
  return (
    <div className="bg-white/[0.03] rounded p-2 border border-white/5">
      <p className="text-[7px] font-mono text-slate-500 tracking-widest mb-1">{label}</p>
      <p className="text-xs font-mono font-bold" style={{ color, textShadow: `0 0 8px ${color}66` }}>{value}</p>
      {sub && <p className="text-[8px] font-mono text-slate-600 mt-0.5">{sub}</p>}
    </div>
  );
}
