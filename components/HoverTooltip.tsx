"use client";
import { useWorldView } from "@/lib/WorldViewContext";
import { useEffect, useState } from "react";

const TYPE_COLORS: Record<string, string> = {
  flight: "#00f5ff",
  satellite: "#ffb800",
  vessel: "#00ff88",
  fire: "#ff6b35",
  camera: "#f472b6",
  weather: "#a78bfa",
  jamming: "#ff0066",
  quake: "#f59e0b",
  lightning: "#facc15",
  alert: "#ef4444",
};

export default function HoverTooltip() {
  const { hoverTooltip } = useWorldView();
  const [visible, setVisible] = useState(false);
  const [pos, setPos] = useState({ x: 0, y: 0 });

  useEffect(() => {
    if (hoverTooltip) {
      setPos({ x: hoverTooltip.x, y: hoverTooltip.y });
      setVisible(true);
    } else {
      setVisible(false);
    }
  }, [hoverTooltip]);

  if (!hoverTooltip || !visible) return null;

  const color = TYPE_COLORS[hoverTooltip.type] || "#00f5ff";

  // Smart positioning — avoid edges
  const offX = pos.x > window.innerWidth - 200 ? -170 : 16;
  const offY = pos.y > window.innerHeight - 80 ? -70 : 8;

  return (
    <div
      className="fixed z-[300] pointer-events-none"
      style={{
        left: pos.x + offX,
        top: pos.y + offY,
        animation: "tooltipFadeIn 0.12s cubic-bezier(0.16,1,0.3,1)",
      }}
    >
      <div
        className="glass-panel rounded-lg px-3 py-2 flex items-center gap-2.5"
        style={{
          border: `1px solid ${color}30`,
          boxShadow: `0 4px 20px rgba(0,0,0,0.6), 0 0 12px ${color}15`,
          minWidth: 120,
          maxWidth: 200,
        }}
      >
        {/* Colored left accent */}
        <div className="w-0.5 h-8 rounded-full flex-shrink-0" style={{ background: color, boxShadow: `0 0 6px ${color}` }} />
        <div className="min-w-0">
          <div className="flex items-center gap-1.5 mb-0.5">
            <span className="text-sm leading-none">{hoverTooltip.icon}</span>
            <span
              className="text-[10px] font-mono font-semibold truncate"
              style={{ color }}
            >
              {hoverTooltip.label}
            </span>
          </div>
          <p className="text-[8px] font-mono text-slate-500 truncate pl-5">
            {hoverTooltip.sublabel}
          </p>
        </div>
        {/* Click hint */}
        <div className="flex-shrink-0 ml-1">
          <div
            className="text-[7px] font-mono px-1 py-0.5 rounded"
            style={{ background: `${color}15`, color: `${color}88`, border: `1px solid ${color}20` }}
          >
            click
          </div>
        </div>
      </div>
      {/* Crosshair corner brackets */}
      <div
        className="absolute -top-1.5 -left-1.5 w-2.5 h-2.5"
        style={{
          borderTop: `1px solid ${color}60`,
          borderLeft: `1px solid ${color}60`,
        }}
      />
      <div
        className="absolute -top-1.5 -right-1.5 w-2.5 h-2.5"
        style={{
          borderTop: `1px solid ${color}60`,
          borderRight: `1px solid ${color}60`,
        }}
      />
    </div>
  );
}
