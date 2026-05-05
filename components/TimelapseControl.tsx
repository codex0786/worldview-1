"use client";
import { useState, useCallback, useRef } from "react";

interface Props {
  onSetSpeed: (speed: number) => void;
}

const SPEEDS = [
  { label: "LIVE",   value: 1,      icon: "●",   color: "#00ff88", desc: "Real time" },
  { label: "1 MIN",  value: 60,     icon: "▶",   color: "#00f5ff", desc: "1 min = 1 sec" },
  { label: "1 HR",   value: 3600,   icon: "▶▶",  color: "#ffb800", desc: "1 hr = 1 sec" },
  { label: "6 HR",   value: 21600,  icon: "▶▶▶", color: "#ff6b35", desc: "6 hrs = 1 sec" },
  { label: "1 DAY",  value: 86400,  icon: "⚡",   color: "#ff3b3b", desc: "24 hrs = 1 sec" },
  { label: "1 WK",   value: 604800, icon: "⚡⚡",  color: "#ff0066", desc: "7 days = 1 sec" },
];

export default function TimelapseControl({ onSetSpeed }: Props) {
  const [active, setActive] = useState(1);
  const [open, setOpen] = useState(false);
  const currentSpeed = SPEEDS.find(s => s.value === active) || SPEEDS[0];

  const handleSpeed = useCallback((value: number) => {
    setActive(value);
    onSetSpeed(value);
    if (value === 1) setOpen(false);
  }, [onSetSpeed]);

  return (
    <div className="fixed bottom-10 right-28 z-50">
      {open && (
        <div
          className="absolute bottom-10 right-0 mb-2 glass-panel rounded-2xl overflow-hidden"
          style={{
            width: 260,
            border: "1px solid rgba(0,245,255,0.15)",
            boxShadow: "0 20px 60px rgba(0,0,0,0.7)",
            animation: "searchDrop 0.2s cubic-bezier(0.16,1,0.3,1)",
          }}
        >
          {/* Header */}
          <div className="px-4 pt-3 pb-2 border-b border-panel-border">
            <p className="text-[9px] font-mono text-slate-500 tracking-widest">TIMELAPSE · SUN/SHADOW SPEED</p>
            <p className="text-[7px] font-mono text-slate-700 mt-0.5">Controls Cesium clock multiplier · watch Earth rotate</p>
          </div>

          {/* Speed buttons */}
          <div className="p-2 grid grid-cols-2 gap-1">
            {SPEEDS.map(s => (
              <button
                key={s.value}
                onClick={() => handleSpeed(s.value)}
                className="flex items-center gap-2 px-3 py-2 rounded-xl text-left transition-all hover:bg-white/5"
                style={{
                  background: active === s.value ? `${s.color}18` : "transparent",
                  border: active === s.value ? `1px solid ${s.color}40` : "1px solid rgba(255,255,255,0.05)",
                  boxShadow: active === s.value ? `0 0 12px ${s.color}15` : "none",
                }}
              >
                <span className="text-[11px]" style={{ color: s.color }}>{s.icon}</span>
                <div>
                  <p className="text-[10px] font-mono font-bold" style={{ color: active === s.value ? s.color : "#94a3b8" }}>{s.label}</p>
                  <p className="text-[7px] font-mono text-slate-600">{s.desc}</p>
                </div>
                {active === s.value && (
                  <div className="ml-auto w-1.5 h-1.5 rounded-full flex-shrink-0" style={{ background: s.color, boxShadow: `0 0 4px ${s.color}` }} />
                )}
              </button>
            ))}
          </div>

          {/* Info note */}
          <div className="px-3 pb-3">
            <div className="rounded-lg px-3 py-2" style={{ background: "rgba(0,245,255,0.04)", border: "1px solid rgba(0,245,255,0.08)" }}>
              <p className="text-[7px] font-mono text-slate-600 leading-relaxed">
                🌍 Watch the <span className="text-neon-cyan">day/night terminator</span> sweep across Earth.<br />
                🛰 Satellite orbits animate in real orbit time.<br />
                ☀️ Solar shadows & atmosphere lighting update live.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Toggle button */}
      <button
        onClick={() => setOpen(o => !o)}
        className="glass-panel rounded-full flex items-center gap-2 px-3 py-1.5 transition-all hover:bg-white/5"
        style={{
          border: open
            ? `1px solid ${currentSpeed.color}60`
            : "1px solid rgba(255,255,255,0.1)",
          boxShadow: open ? `0 0 16px ${currentSpeed.color}20` : "none",
        }}
        title="Timelapse speed control"
      >
        {active === 1 ? (
          <>
            <div className="w-1.5 h-1.5 rounded-full" style={{ background: "#00ff88", boxShadow: "0 0 4px #00ff88", animation: "ping-neon 1.5s infinite" }} />
            <span className="text-[8px] font-mono text-neon-green tracking-widest">LIVE</span>
          </>
        ) : (
          <>
            <span className="text-[9px]" style={{ color: currentSpeed.color }}>{currentSpeed.icon}</span>
            <span className="text-[8px] font-mono tracking-widest" style={{ color: currentSpeed.color }}>{currentSpeed.label}</span>
          </>
        )}
        <span className="text-[8px] text-slate-600">⏱</span>
      </button>
    </div>
  );
}
