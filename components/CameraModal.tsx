"use client";

import { useWorldView } from "@/lib/WorldViewContext";
import { CAMERA_TYPE_ICONS, CAMERA_TYPE_COLORS, getCameraLocalTime } from "@/lib/cameraUtils";
import { useState, useEffect } from "react";

export default function CameraModal() {
  const { selectedCamera, setSelectedCamera } = useWorldView();
  const [localTime, setLocalTime] = useState("");

  useEffect(() => {
    if (!selectedCamera) return;
    setLocalTime(getCameraLocalTime(selectedCamera.timezone));
    const t = setInterval(() => setLocalTime(getCameraLocalTime(selectedCamera.timezone)), 1000);
    return () => clearInterval(t);
  }, [selectedCamera]);

  if (!selectedCamera) return null;

  const color = CAMERA_TYPE_COLORS[selectedCamera.type] || "#00f5ff";
  const icon = CAMERA_TYPE_ICONS[selectedCamera.type] || "📷";

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center">
      {/* Backdrop */}
      <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={() => setSelectedCamera(null)} />

      {/* Modal */}
      <div className="relative z-10 glass-panel rounded-xl overflow-hidden w-[680px] max-w-[95vw]"
        style={{ border: `1px solid ${color}33`, boxShadow: `0 0 60px ${color}15, 0 25px 50px rgba(0,0,0,0.6)` }}>

        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3 border-b border-panel-border">
          <div className="flex items-center gap-3">
            <div className="relative">
              <div className="w-2 h-2 rounded-full bg-red-500" style={{ boxShadow: "0 0 6px #ef4444" }} />
              <div className="absolute inset-0 rounded-full bg-red-500 opacity-50" style={{ animation: "ping-neon 1.5s ease-out infinite" }} />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span>{icon}</span>
                <h2 className="text-sm font-mono font-bold tracking-wider" style={{ color }}>
                  {selectedCamera.name}
                </h2>
              </div>
              <p className="text-[9px] font-mono text-slate-500">
                {selectedCamera.city}, {selectedCamera.country} · LOCAL {localTime}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-[9px] font-mono px-2 py-0.5 rounded" style={{ background: color + "20", color, border: `1px solid ${color}44` }}>
              LIVE
            </span>
            <button onClick={() => setSelectedCamera(null)} className="text-slate-400 hover:text-white text-xl leading-none transition-colors">×</button>
          </div>
        </div>

        {/* Stream embed */}
        <div className="relative bg-black" style={{ aspectRatio: "16/9" }}>
          {selectedCamera.embedType === "iframe" ? (
            <iframe
              src={selectedCamera.streamUrl}
              className="w-full h-full border-0"
              allow="autoplay; fullscreen"
              allowFullScreen
              title={selectedCamera.name}
            />
          ) : selectedCamera.embedType === "youtube" ? (
            <iframe
              src={selectedCamera.streamUrl}
              className="w-full h-full border-0"
              allow="autoplay; fullscreen; picture-in-picture"
              allowFullScreen
              title={selectedCamera.name}
            />
          ) : (
            /* Fallback — stream unavailable */
            <div className="w-full h-full flex flex-col items-center justify-center gap-4">
              <div className="text-5xl opacity-30">📷</div>
              <div className="text-center">
                <p className="text-sm font-mono text-slate-400">Stream requires direct browser access</p>
                <a href={selectedCamera.streamUrl} target="_blank" rel="noopener noreferrer"
                  className="text-xs font-mono mt-2 inline-block px-3 py-1.5 rounded transition-all"
                  style={{ background: color + "20", color, border: `1px solid ${color}44` }}>
                  OPEN IN NEW TAB ↗
                </a>
              </div>
            </div>
          )}

          {/* Scanline overlay on video */}
          <div className="absolute inset-0 pointer-events-none"
            style={{ background: "repeating-linear-gradient(0deg,transparent,transparent 2px,rgba(0,0,0,0.03) 2px,rgba(0,0,0,0.03) 4px)" }} />

          {/* Corner brackets — tactical HUD style */}
          {["top-2 left-2", "top-2 right-2", "bottom-2 left-2", "bottom-2 right-2"].map((pos, i) => (
            <div key={i} className={`absolute ${pos} w-5 h-5 pointer-events-none`}
              style={{
                borderTop: i < 2 ? `1px solid ${color}88` : "none",
                borderBottom: i >= 2 ? `1px solid ${color}88` : "none",
                borderLeft: i % 2 === 0 ? `1px solid ${color}88` : "none",
                borderRight: i % 2 === 1 ? `1px solid ${color}88` : "none",
              }} />
          ))}
        </div>

        {/* Footer */}
        <div className="px-5 py-2.5 flex items-center justify-between border-t border-panel-border">
          <p className="text-[9px] font-mono text-slate-500">
            {selectedCamera.lat.toFixed(4)}°, {selectedCamera.lng.toFixed(4)}° · {selectedCamera.type.toUpperCase()}
          </p>
          <a href={selectedCamera.streamUrl} target="_blank" rel="noopener noreferrer"
            className="text-[9px] font-mono text-slate-500 hover:text-white transition-colors">
            OPEN SOURCE ↗
          </a>
        </div>
      </div>
    </div>
  );
}
