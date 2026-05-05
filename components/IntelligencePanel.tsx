"use client";
import { useState } from "react";
import { useAnomalyDetection, anomalyIcon, severityColor } from "@/lib/useAnomalyDetection";
import { useCorrelationEngine } from "@/lib/useCorrelationEngine";
import { useWorldView } from "@/lib/WorldViewContext";

type Tab = "correlations" | "anomalies";

const SEV_ORDER = { critical: 0, alert: 1, high: 1, warning: 2, medium: 2, low: 3, info: 3 } as any;

export default function IntelligencePanel() {
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState<Tab>("correlations");
  const { anomalies } = useAnomalyDetection();
  const { correlations } = useCorrelationEngine();
  const { setCameraFlyTo, setSelectedFlight, flights } = useWorldView();

  const criticalAnomalies = anomalies.filter((a) => a.severity === "critical" || a.severity === "high");
  const criticalCorrelations = correlations.filter((c) => c.severity === "critical" || c.severity === "alert");
  const totalAlerts = criticalAnomalies.length + criticalCorrelations.length;

  const handleAnomalyClick = (a: any) => {
    setCameraFlyTo({ lat: a.lat, lng: a.lng, alt: 400000 });
    const flight = flights.find((f) => f.icao24 === a.icao24);
    if (flight) setSelectedFlight(flight);
    setOpen(false);
  };

  return (
    <>
      {/* Trigger button — bottom right */}
      <button
        onClick={() => setOpen(!open)}
        className="fixed bottom-10 right-4 z-50 glass-panel rounded-xl px-4 py-2.5 flex items-center gap-2.5 hover:bg-white/5 transition-all group"
        style={{
          border: totalAlerts > 0 ? "1px solid #ff3b3b44" : "1px solid rgba(255,255,255,0.08)",
          boxShadow: totalAlerts > 0 ? "0 0 20px #ff3b3b22" : "none",
        }}>
        {totalAlerts > 0 && (
          <div className="w-2 h-2 rounded-full bg-red-500 flex-shrink-0"
            style={{ animation: "ping-neon 1s ease-out infinite", boxShadow: "0 0 6px #ff3b3b" }} />
        )}
        <span className="text-[10px] font-mono" style={{ color: totalAlerts > 0 ? "#ff6b35" : "#64748b" }}>
          🧠 INTELLIGENCE
        </span>
        {totalAlerts > 0 && (
          <span className="text-[9px] font-mono bg-red-500/20 border border-red-500/40 text-red-400 px-1.5 py-0.5 rounded-full">
            {totalAlerts}
          </span>
        )}
      </button>

      {open && (
        <div className="fixed bottom-24 right-4 z-50 glass-panel rounded-xl overflow-hidden w-96 max-w-[95vw] max-h-[70vh] flex flex-col"
          style={{ border: "1px solid rgba(255,255,255,0.1)", boxShadow: "0 20px 60px rgba(0,0,0,0.8)" }}>
          {/* Header */}
          <div className="flex items-center justify-between px-4 py-3 border-b border-panel-border flex-shrink-0">
            <div>
              <p className="text-[10px] font-mono font-bold text-white tracking-widest">🧠 INTELLIGENCE ENGINE</p>
              <p className="text-[8px] font-mono text-slate-500 mt-0.5">Anomaly detection · Cross-layer correlation</p>
            </div>
            <button onClick={() => setOpen(false)} className="text-slate-500 hover:text-white text-lg">×</button>
          </div>

          {/* Tabs */}
          <div className="flex border-b border-panel-border flex-shrink-0">
            {(["correlations", "anomalies"] as Tab[]).map((t) => {
              const count = t === "correlations" ? correlations.length : anomalies.length;
              return (
                <button key={t} onClick={() => setTab(t)}
                  className="flex-1 px-3 py-2 text-[9px] font-mono tracking-widest transition-colors flex items-center justify-center gap-1.5"
                  style={{
                    color: tab === t ? "#00f5ff" : "#475569",
                    borderBottom: tab === t ? "1px solid #00f5ff" : "1px solid transparent",
                    marginBottom: "-1px",
                  }}>
                  {t === "correlations" ? "🔗" : "⚠"} {t.toUpperCase()}
                  {count > 0 && (
                    <span className="text-[7px] px-1 py-0.5 rounded-full"
                      style={{ background: tab === t ? "#00f5ff22" : "#ffffff11", color: tab === t ? "#00f5ff" : "#64748b" }}>
                      {count}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {/* Content */}
          <div className="overflow-y-auto flex-1">
            {tab === "correlations" && (
              <div className="divide-y divide-panel-border">
                {correlations.length === 0 ? (
                  <div className="px-4 py-8 text-center">
                    <p className="text-2xl mb-2">✅</p>
                    <p className="text-[10px] font-mono text-slate-500">No cross-layer correlations detected</p>
                    <p className="text-[9px] font-mono text-slate-700 mt-1">Enable more layers to detect relationships</p>
                  </div>
                ) : correlations.map((c) => (
                  <div key={c.id}
                    className="px-4 py-3 cursor-pointer hover:bg-white/[0.03] transition-colors"
                    onClick={() => { setCameraFlyTo({ lat: c.lat, lng: c.lng, alt: 600000 }); setOpen(false); }}>
                    <div className="flex items-start gap-3">
                      <div className="w-7 h-7 rounded-full flex items-center justify-center flex-shrink-0 text-sm"
                        style={{ background: c.color + "22", border: `1px solid ${c.color}44` }}>
                        {c.icon.split("")[0]}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2 mb-0.5">
                          <p className="text-[10px] font-mono font-bold text-white truncate">{c.title}</p>
                          <SevBadge sev={c.severity} />
                        </div>
                        <p className="text-[8px] font-mono text-slate-400 leading-relaxed">{c.description}</p>
                        <div className="flex flex-wrap gap-1 mt-1.5">
                          {c.entities.map((e, i) => (
                            <span key={i} className="text-[7px] font-mono px-1.5 py-0.5 rounded" style={{ background: c.color + "15", color: c.color }}>{e}</span>
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {tab === "anomalies" && (
              <div className="divide-y divide-panel-border">
                {anomalies.length === 0 ? (
                  <div className="px-4 py-8 text-center">
                    <p className="text-2xl mb-2">✅</p>
                    <p className="text-[10px] font-mono text-slate-500">No flight anomalies detected</p>
                    <p className="text-[9px] font-mono text-slate-700 mt-1">Monitoring {0} flights in real-time</p>
                  </div>
                ) : anomalies.sort((a, b) => SEV_ORDER[a.severity] - SEV_ORDER[b.severity]).map((a) => (
                  <div key={a.id}
                    className="px-4 py-3 cursor-pointer hover:bg-white/[0.03] transition-colors"
                    onClick={() => handleAnomalyClick(a)}>
                    <div className="flex items-start gap-3">
                      <div className="w-7 h-7 rounded-full flex items-center justify-center flex-shrink-0 text-sm"
                        style={{ background: a.color + "22", border: `1px solid ${a.color}44` }}>
                        {anomalyIcon(a.type)}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2 mb-0.5">
                          <p className="text-[10px] font-mono font-bold text-white">
                            {a.callsign?.trim() || a.icao24}
                          </p>
                          <SevBadge sev={a.severity} />
                        </div>
                        <p className="text-[8px] font-mono text-slate-400">{a.description}</p>
                        <p className="text-[7px] font-mono text-slate-700 mt-0.5">
                          {a.lat.toFixed(2)}°N {a.lng.toFixed(2)}°E · {Math.round((Date.now() - a.detectedAt) / 1000)}s ago
                        </p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Footer */}
          <div className="px-4 py-2 border-t border-panel-border flex-shrink-0">
            <p className="text-[7px] font-mono text-slate-700">
              Real-time ML analysis · Updated every 15s · {correlations.length} correlations · {anomalies.length} anomalies
            </p>
          </div>
        </div>
      )}
    </>
  );
}

function SevBadge({ sev }: { sev: string }) {
  const colors: Record<string, [string, string]> = {
    critical: ["#ff0066", "#ff006622"], alert: ["#ff3b3b", "#ff3b3b22"],
    high:     ["#ff3b3b", "#ff3b3b22"], warning: ["#ff6b35", "#ff6b3522"],
    medium:   ["#ffb800", "#ffb80022"], low: ["#ffeb3b", "#ffeb3b15"],
    info:     ["#60a5fa", "#60a5fa15"],
  };
  const [c, bg] = colors[sev] || colors.info;
  return (
    <span className="text-[6px] font-mono tracking-widest px-1.5 py-0.5 rounded flex-shrink-0"
      style={{ color: c, background: bg, border: `1px solid ${c}44` }}>
      {sev.toUpperCase()}
    </span>
  );
}
