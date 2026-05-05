"use client";
import { useEffect, useState, useCallback } from "react";
import { useWorldView } from "@/lib/WorldViewContext";

interface Props {
  onFlyTo: (lat: number, lng: number, alt?: number) => void;
  onPauseToggle: () => void;
  onFollowSelected: () => void;
  onScreenshot: () => void;
  onResetView: () => void;
  onToggleDayNight: () => void;
  isPaused: boolean;
}

const LAYER_KEYS: Record<string, string> = {
  "1":"airTraffic","2":"satellites","3":"maritime","4":"weather",
  "5":"fires",     "6":"cctv",      "7":"jamming", "8":"spaceWeather",
};

const SHORTCUTS = [
  { keys:["1-8"],   desc:"Toggle data layers" },
  { keys:["⌘K"],   desc:"Open search" },
  { keys:["Space"], desc:"Pause / resume data" },
  { keys:["F"],     desc:"Follow selected entity" },
  { keys:["T"],     desc:"Toggle day/night lighting" },
  { keys:["R"],     desc:"Reset globe view" },
  { keys:["E"],     desc:"Export screenshot" },
  { keys:["?"],     desc:"Show shortcuts" },
  { keys:["Esc"],   desc:"Deselect / close" },
];

export default function KeyboardShortcuts({ onFlyTo: _fly, onPauseToggle, onFollowSelected, onScreenshot, onResetView, onToggleDayNight, isPaused }: Props) {
  const [showHelp, setShowHelp] = useState(false);
  const { toggleLayer, setSelectedFlight, setSelectedSatellite, setSelectedVessel, setSelectedFire, setSelectedWeather, setSelectedCamera } = useWorldView();

  const clearAll = useCallback(() => {
    setSelectedFlight(null); setSelectedSatellite(null); setSelectedVessel(null);
    setSelectedFire(null); setSelectedWeather(null); setSelectedCamera(null);
  }, [setSelectedFlight, setSelectedSatellite, setSelectedVessel, setSelectedFire, setSelectedWeather, setSelectedCamera]);

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.metaKey || e.ctrlKey) return;
      const key = e.key;
      if (LAYER_KEYS[key]) { toggleLayer(LAYER_KEYS[key] as any); return; }
      switch (key) {
        case " ":  e.preventDefault(); onPauseToggle(); break;
        case "f": case "F": onFollowSelected(); break;
        case "t": case "T": onToggleDayNight(); break;
        case "r": case "R": onResetView(); break;
        case "e": case "E": onScreenshot(); break;
        case "?":  setShowHelp(h => !h); break;
        case "Escape": if (showHelp) { setShowHelp(false); return; } clearAll(); break;
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [toggleLayer, onPauseToggle, onFollowSelected, onToggleDayNight, onScreenshot, onResetView, clearAll, showHelp]);

  return (
    <>
      {isPaused && (
        <div className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-[150] pointer-events-none">
          <div className="flex items-center gap-3 px-6 py-3 rounded-xl glass-panel border border-amber-500/30" style={{boxShadow:"0 0 40px rgba(251,191,36,0.12)"}}>
            <span className="text-2xl">⏸</span>
            <div><p className="text-sm font-mono font-bold text-amber-400 tracking-widest">DATA PAUSED</p><p className="text-[9px] font-mono text-slate-500">Press Space to resume</p></div>
          </div>
        </div>
      )}

      <button onClick={() => setShowHelp(h => !h)}
        className="fixed bottom-10 right-4 z-50 w-7 h-7 rounded-full glass-panel border border-panel-border flex items-center justify-center text-slate-500 hover:text-white hover:border-neon-cyan/30 transition-all text-xs font-mono"
        title="Keyboard shortcuts (?)">?</button>

      {showHelp && (
        <div className="fixed inset-0 z-[150] flex items-center justify-center">
          <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={() => setShowHelp(false)} />
          <div className="relative glass-panel rounded-xl p-6 w-80" style={{border:"1px solid rgba(0,245,255,0.15)",boxShadow:"0 0 60px rgba(0,0,0,0.6)"}}>
            <div className="flex items-center justify-between mb-4">
              <p className="text-xs font-mono font-bold text-neon-cyan tracking-widest">KEYBOARD SHORTCUTS</p>
              <button onClick={() => setShowHelp(false)} className="text-slate-500 hover:text-white text-lg">×</button>
            </div>
            <div className="space-y-2.5">
              {SHORTCUTS.map((s, i) => (
                <div key={i} className="flex items-center justify-between">
                  <div className="flex items-center gap-1">
                    {s.keys.map(k => <kbd key={k} className="px-1.5 py-0.5 text-[9px] font-mono text-slate-300 bg-white/5 border border-white/10 rounded">{k}</kbd>)}
                  </div>
                  <span className="text-[9px] font-mono text-slate-400">{s.desc}</span>
                </div>
              ))}
            </div>
            <div className="mt-4 pt-3 border-t border-panel-border grid grid-cols-2 gap-1">
              {Object.entries(LAYER_KEYS).map(([k,v]) => (
                <div key={k} className="flex items-center gap-2">
                  <kbd className="px-1 py-0.5 text-[8px] font-mono text-slate-400 bg-white/5 border border-white/10 rounded w-4 text-center">{k}</kbd>
                  <span className="text-[8px] font-mono text-slate-600 capitalize">{v.replace(/([A-Z])/g," $1").trim()}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
