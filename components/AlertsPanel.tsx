"use client";
import { useWorldView } from "@/lib/WorldViewContext";
import { useState } from "react";

const TYPE_ICONS: Record<string, string> = {
  earthquake: "🌍", cyclone: "🌀", flood: "🌊",
  volcano: "🌋", drought: "☀", wildfire: "🔥", tsunami: "🌊",
};

export default function AlertsPanel() {
  const { globalAlerts, layers, setCameraFlyTo } = useWorldView();
  const [open, setOpen] = useState(false);
  if (!layers.alerts) return null;

  const redAlerts   = globalAlerts.filter((a) => a.severity === "red");
  const otherAlerts = globalAlerts.filter((a) => a.severity !== "red");

  return (
    <>
      {/* Collapsed trigger — always visible when layer on */}
      <button
        onClick={() => setOpen(!open)}
        className="fixed top-16 left-1/2 -translate-x-1/2 z-50 glass-panel rounded-full px-4 py-1.5 flex items-center gap-2 transition-all hover:scale-105"
        style={{ border: redAlerts.length > 0 ? "1px solid #ff3b3b44" : "1px solid #ff6b3522",
          boxShadow: redAlerts.length > 0 ? "0 0 16px #ff3b3b22" : "none" }}>
        {redAlerts.length > 0 && (
          <div className="w-2 h-2 rounded-full bg-red-500" style={{ animation: "ping-neon 1s ease-out infinite" }} />
        )}
        <span className="text-[10px] font-mono" style={{ color: redAlerts.length > 0 ? "#ff3b3b" : "#ff6b35" }}>
          🚨 {globalAlerts.length} ACTIVE ALERT{globalAlerts.length !== 1 ? "S" : ""}
        </span>
        <span className="text-slate-500 text-xs">{open ? "▲" : "▼"}</span>
      </button>

      {/* Expanded panel */}
      {open && (
        <div className="fixed top-28 left-1/2 -translate-x-1/2 z-50 glass-panel rounded-xl overflow-hidden w-[480px] max-w-[95vw] max-h-[60vh] overflow-y-auto"
          style={{ border: "1px solid #ff6b3522" }}>
          <div className="px-4 py-2.5 border-b border-panel-border flex items-center justify-between">
            <span className="text-[9px] font-mono text-slate-400 tracking-widest">GDACS GLOBAL DISASTER ALERTS</span>
            <button onClick={() => setOpen(false)} className="text-slate-500 hover:text-white text-sm">×</button>
          </div>
          <div className="divide-y divide-panel-border">
            {[...redAlerts, ...otherAlerts].map((alert) => (
              <div key={alert.id}
                className="px-4 py-3 flex items-start gap-3 cursor-pointer hover:bg-white/5 transition-colors"
                onClick={() => { setCameraFlyTo({ lat: alert.lat, lng: alert.lng, alt: 800000 }); setOpen(false); }}>
                <span className="text-2xl flex-shrink-0 mt-0.5">{TYPE_ICONS[alert.type] || "⚠"}</span>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-0.5">
                    <p className="text-[10px] font-mono font-bold text-white truncate">{alert.title}</p>
                    <div className="flex-shrink-0 w-2 h-2 rounded-full" style={{
                      backgroundColor: alert.color, boxShadow: `0 0 6px ${alert.color}`,
                    }} />
                  </div>
                  <p className="text-[8px] font-mono text-slate-400 line-clamp-2">{alert.description}</p>
                  <div className="flex items-center gap-3 mt-1">
                    <span className="text-[7px] font-mono" style={{ color: alert.color }}>
                      {alert.severity.toUpperCase()}
                    </span>
                    {alert.affectedPop && (
                      <span className="text-[7px] font-mono text-slate-600">
                        ~{(alert.affectedPop / 1000).toFixed(0)}k affected
                      </span>
                    )}
                    <span className="text-[7px] font-mono text-slate-700 ml-auto">
                      {new Date(alert.time).toLocaleDateString()}
                    </span>
                  </div>
                </div>
              </div>
            ))}
            {globalAlerts.length === 0 && (
              <p className="text-center text-slate-600 font-mono text-xs py-8">No active alerts</p>
            )}
          </div>
        </div>
      )}
    </>
  );
}
