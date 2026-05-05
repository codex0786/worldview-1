"use client";
import { useState, useRef, useCallback, useEffect } from "react";
import { useWorldView } from "@/lib/WorldViewContext";

const PLAYBACK_SPEEDS = [0.5, 1, 2, 5, 10, 30];

export default function Timeline() {
  const { layers } = useWorldView();
  const [open, setOpen] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [position, setPosition] = useState(1); // 0-1, 1 = now
  const [isLive, setIsLive] = useState(true);
  const scrubRef = useRef<HTMLDivElement>(null);
  const isDragging = useRef(false);
  const animRef = useRef<number>();

  // Time window: 24 hours back from now
  const now = Date.now();
  const windowMs = 24 * 60 * 60 * 1000;
  const currentTime = new Date(now - (1 - position) * windowMs);

  const formatTime = (d: Date) => d.toISOString().slice(11, 16) + " UTC";
  const formatDate = (d: Date) => d.toISOString().slice(0, 10);

  const handleScrubClick = useCallback((e: React.MouseEvent) => {
    if (!scrubRef.current) return;
    const rect = scrubRef.current.getBoundingClientRect();
    const p = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    setPosition(p);
    setIsLive(p >= 0.98);
    if (p >= 0.98) setIsPlaying(false);
  }, []);

  const handleMouseDown = useCallback((e: React.MouseEvent) => {
    isDragging.current = true;
    handleScrubClick(e);
  }, [handleScrubClick]);

  useEffect(() => {
    const handleMove = (e: MouseEvent) => {
      if (!isDragging.current || !scrubRef.current) return;
      const rect = scrubRef.current.getBoundingClientRect();
      const p = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
      setPosition(p);
      setIsLive(p >= 0.98);
    };
    const handleUp = () => { isDragging.current = false; };
    window.addEventListener("mousemove", handleMove);
    window.addEventListener("mouseup", handleUp);
    return () => { window.removeEventListener("mousemove", handleMove); window.removeEventListener("mouseup", handleUp); };
  }, []);

  // Playback animation
  useEffect(() => {
    if (!isPlaying) { cancelAnimationFrame(animRef.current!); return; }
    let last = performance.now();
    const tick = (now: number) => {
      const dt = now - last; last = now;
      setPosition(p => {
        const next = p + (dt / windowMs) * speed * 60;
        if (next >= 1) { setIsPlaying(false); setIsLive(true); return 1; }
        return next;
      });
      animRef.current = requestAnimationFrame(tick);
    };
    animRef.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(animRef.current!);
  }, [isPlaying, speed, windowMs]);

  // Tick marks: every 2 hours = 12 ticks
  const ticks = Array.from({ length: 13 }, (_, i) => i / 12);

  if (!open) {
    return (
      <button
        onClick={() => setOpen(true)}
        className="fixed bottom-10 left-1/2 -translate-x-1/2 z-50 flex items-center gap-2 glass-panel rounded-full px-4 py-1.5 hover:bg-white/5 transition-all group"
        style={{ border: "1px solid rgba(255,255,255,0.08)", marginBottom: 28 }}
        title="Open timeline"
      >
        <span className="text-[9px] font-mono text-slate-500 group-hover:text-slate-300">⏱ TIMELINE</span>
        <div className="w-1.5 h-1.5 rounded-full bg-neon-green" style={{ boxShadow: "0 0 4px #00ff88" }} />
        <span className="text-[8px] font-mono text-neon-green">LIVE</span>
      </button>
    );
  }

  return (
    <div
      className="fixed bottom-10 left-1/2 -translate-x-1/2 z-50 glass-panel rounded-2xl overflow-hidden"
      style={{
        width: "min(680px, 94vw)",
        border: "1px solid rgba(0,245,255,0.15)",
        boxShadow: "0 8px 40px rgba(0,0,0,0.6)",
        marginBottom: 28,
        animation: "searchDrop 0.2s cubic-bezier(0.16,1,0.3,1)",
      }}
    >
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-2 border-b border-panel-border">
        <div className="flex items-center gap-3">
          <span className="text-[9px] font-mono text-slate-500 tracking-widest">TIMELINE REPLAY</span>
          {isLive ? (
            <div className="flex items-center gap-1.5">
              <div className="w-1.5 h-1.5 rounded-full bg-neon-green" style={{ boxShadow: "0 0 4px #00ff88", animation: "ping-neon 1.5s infinite" }} />
              <span className="text-[8px] font-mono text-neon-green">LIVE</span>
            </div>
          ) : (
            <div className="flex items-center gap-1.5">
              <div className="w-1.5 h-1.5 rounded-full bg-amber-400" />
              <span className="text-[8px] font-mono text-amber-400">HISTORICAL</span>
            </div>
          )}
        </div>
        <div className="flex items-center gap-2">
          <span className="text-[10px] font-mono text-neon-cyan">{formatTime(currentTime)}</span>
          <span className="text-[9px] font-mono text-slate-500">{formatDate(currentTime)}</span>
          <button onClick={() => setOpen(false)} className="text-slate-500 hover:text-white ml-2 text-xs">×</button>
        </div>
      </div>

      {/* Scrubber track */}
      <div className="px-4 py-3">
        <div
          ref={scrubRef}
          className="relative h-8 cursor-pointer select-none"
          onMouseDown={handleMouseDown}
          onClick={handleScrubClick}
        >
          {/* Track background */}
          <div className="absolute top-1/2 -translate-y-1/2 left-0 right-0 h-1 rounded-full"
            style={{ background: "rgba(255,255,255,0.06)" }} />

          {/* Filled portion */}
          <div className="absolute top-1/2 -translate-y-1/2 left-0 h-1 rounded-full"
            style={{
              width: `${position * 100}%`,
              background: isLive
                ? "linear-gradient(90deg, rgba(0,245,255,0.3), #00f5ff)"
                : "linear-gradient(90deg, rgba(255,184,0,0.3), #ffb800)",
              boxShadow: isLive ? "0 0 6px rgba(0,245,255,0.4)" : "0 0 6px rgba(255,184,0,0.4)",
            }}
          />

          {/* Tick marks + labels */}
          {ticks.map((t, i) => {
            const tickTime = new Date(now - (1 - t) * windowMs);
            const label = i % 2 === 0 ? tickTime.toISOString().slice(11, 16) : "";
            return (
              <div key={t} className="absolute top-0 bottom-0 flex flex-col items-center" style={{ left: `${t * 100}%` }}>
                <div className="h-2 w-px mt-0.5" style={{ background: i % 2 === 0 ? "rgba(255,255,255,0.2)" : "rgba(255,255,255,0.08)" }} />
                {label && (
                  <span className="text-[7px] font-mono text-slate-600 mt-auto translate-x-[-50%]">{label}</span>
                )}
              </div>
            );
          })}

          {/* Thumb handle */}
          <div
            className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-3 h-3 rounded-full border-2 cursor-grab active:cursor-grabbing"
            style={{
              left: `${position * 100}%`,
              background: isLive ? "#00f5ff" : "#ffb800",
              borderColor: "rgba(0,0,0,0.4)",
              boxShadow: isLive ? "0 0 10px #00f5ff, 0 0 4px rgba(0,0,0,0.8)" : "0 0 10px #ffb800, 0 0 4px rgba(0,0,0,0.8)",
              zIndex: 10,
            }}
          />
        </div>

        {/* Labels */}
        <div className="flex justify-between mt-1">
          <span className="text-[7px] font-mono text-slate-700">−24h</span>
          <span className="text-[7px] font-mono text-slate-700">NOW</span>
        </div>
      </div>

      {/* Controls */}
      <div className="flex items-center justify-between px-4 pb-3">
        <div className="flex items-center gap-1">
          {/* Jump to start */}
          <button onClick={() => { setPosition(0); setIsLive(false); setIsPlaying(false); }}
            className="w-7 h-7 flex items-center justify-center rounded-lg hover:bg-white/5 text-slate-500 hover:text-white transition-colors text-xs"
            title="Jump to -24h">⏮</button>

          {/* Play/Pause */}
          <button
            onClick={() => { if (isLive) return; setIsPlaying(p => !p); }}
            className="w-8 h-8 flex items-center justify-center rounded-lg transition-all text-sm"
            style={{
              background: isLive ? "rgba(255,255,255,0.03)" : isPlaying ? "rgba(0,245,255,0.1)" : "rgba(255,255,255,0.06)",
              border: isPlaying ? "1px solid rgba(0,245,255,0.3)" : "1px solid rgba(255,255,255,0.08)",
              opacity: isLive ? 0.3 : 1,
              cursor: isLive ? "default" : "pointer",
            }}
            title={isLive ? "Scrub to replay" : isPlaying ? "Pause" : "Play"}
          >
            {isPlaying ? "⏸" : "▶"}
          </button>

          {/* Jump to now */}
          <button onClick={() => { setPosition(1); setIsLive(true); setIsPlaying(false); }}
            className="w-7 h-7 flex items-center justify-center rounded-lg hover:bg-white/5 text-slate-500 hover:text-white transition-colors text-xs"
            title="Jump to live">⏭</button>
        </div>

        {/* Speed selector */}
        <div className="flex items-center gap-1">
          <span className="text-[8px] font-mono text-slate-600 mr-1">SPEED</span>
          {PLAYBACK_SPEEDS.map(s => (
            <button
              key={s}
              onClick={() => setSpeed(s)}
              className="px-2 py-1 rounded text-[8px] font-mono transition-all"
              style={{
                background: speed === s ? "rgba(0,245,255,0.15)" : "rgba(255,255,255,0.04)",
                color: speed === s ? "#00f5ff" : "#475569",
                border: speed === s ? "1px solid rgba(0,245,255,0.3)" : "1px solid transparent",
              }}
            >
              {s}×
            </button>
          ))}
        </div>

        {/* Data note */}
        <div className="flex items-center gap-1.5">
          <span className="text-[7px] font-mono text-slate-700">Historical replay</span>
          <span className="text-[7px] font-mono text-slate-800">coming soon</span>
        </div>
      </div>

      {/* Layer availability note */}
      {!isLive && (
        <div className="px-4 pb-2.5">
          <div className="rounded-lg px-3 py-1.5 flex items-center gap-2"
            style={{ background: "rgba(255,184,0,0.05)", border: "1px solid rgba(255,184,0,0.15)" }}>
            <span className="text-amber-400 text-xs">⚠</span>
            <span className="text-[8px] font-mono text-amber-400/70">
              Historical replay is coming soon. Currently showing live data. Full playback with archived OpenSky, FIRMS, and USGS data is planned.
            </span>
          </div>
        </div>
      )}
    </div>
  );
}
