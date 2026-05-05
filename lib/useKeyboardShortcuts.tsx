"use client";

import { useEffect, useState } from "react";
import { useWorldView } from "@/lib/WorldViewContext";

declare global { interface Window { __cesiumViewer: any; Cesium: any; } }

export function useKeyboardShortcuts() {
  const { layers, toggleLayer, setSelectedFlight, setSelectedSatellite, setSelectedVessel, setSelectedFire, setSelectedCamera, setSelectedWeather } = useWorldView();

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      // Don't fire when typing in inputs
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      const v = window.__cesiumViewer;
      const C = window.Cesium;

      switch (e.key) {
        case "1": toggleLayer("airTraffic"); break;
        case "2": toggleLayer("satellites"); break;
        case "3": toggleLayer("maritime"); break;
        case "4": toggleLayer("weather"); break;
        case "5": toggleLayer("fires"); break;
        case "6": toggleLayer("cctv"); break;
        case "7": toggleLayer("jamming"); break;
        case "8": toggleLayer("spaceWeather"); break;

        case "Escape":
          setSelectedFlight(null); setSelectedSatellite(null); setSelectedVessel(null);
          setSelectedFire(null); setSelectedCamera(null); setSelectedWeather(null);
          break;

        case "r": case "R":
          if (!v || !C) break;
          v.camera.flyTo({
            destination: C.Cartesian3.fromDegrees(0, 20, 22000000),
            orientation: { heading: 0, pitch: C.Math.toRadians(-90), roll: 0 },
            duration: 2.0,
          });
          break;

        case "n": case "N":
          if (!v || !C) break;
          v.camera.flyTo({
            destination: C.Cartesian3.fromDegrees(0, 89, 8000000),
            duration: 2.5,
          });
          break;

        case "s": case "S":
          if (!e.metaKey && !e.ctrlKey) {
            if (!v || !C) break;
            v.camera.flyTo({
              destination: C.Cartesian3.fromDegrees(0, -89, 8000000),
              duration: 2.5,
            });
          }
          break;

        // Zoom in/out with +/-
        case "+": case "=":
          if (!v || !C) break;
          v.camera.zoomIn(v.camera.positionCartographic.height * 0.3);
          break;
        case "-":
          if (!v || !C) break;
          v.camera.zoomOut(v.camera.positionCartographic.height * 0.4);
          break;
      }
    };

    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [layers, toggleLayer, setSelectedFlight, setSelectedSatellite, setSelectedVessel, setSelectedFire, setSelectedCamera, setSelectedWeather]);
}

export function KeyboardShortcutsHelp() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === "?" || (e.key === "/" && e.shiftKey)) setVisible(v => !v);
      if (e.key === "Escape") setVisible(false);
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, []);

  const groups = [
    { label: "LAYER TOGGLES", items: [
      ["1","Air Traffic"],["2","Satellites"],["3","Maritime"],["4","Weather"],
      ["5","Wildfires"],["6","CCTV"],["7","GPS Jamming"],["8","Space Weather"],
    ]},
    { label: "NAVIGATION", items: [
      ["R","Reset view"],["N","Fly to North Pole"],["S","Fly to South Pole"],
      ["+","Zoom in"],["-","Zoom out"],
    ]},
    { label: "INTERFACE", items: [
      ["⌘K","Open search"],["Esc","Deselect / close"],["?","Toggle this help"],
    ]},
  ];

  if (!visible) return (
    <button onClick={() => setVisible(true)}
      className="fixed bottom-10 right-4 z-50 glass-panel rounded-full w-8 h-8 flex items-center justify-center text-slate-500 hover:text-slate-300 transition-colors text-sm font-mono"
      title="Keyboard shortcuts (?)">
      ?
    </button>
  );

  return (
    <div className="fixed inset-0 z-[200] flex items-center justify-center" onClick={() => setVisible(false)}>
      <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" />
      <div className="relative z-10 glass-panel rounded-2xl overflow-hidden p-6 w-[520px] max-w-[95vw]"
        style={{ border: "1px solid rgba(0,245,255,0.2)", boxShadow: "0 0 60px rgba(0,245,255,0.06)" }}
        onClick={e => e.stopPropagation()}>
        <div className="flex items-center justify-between mb-5">
          <div>
            <h2 className="text-sm font-mono font-bold text-neon-cyan tracking-wider">KEYBOARD SHORTCUTS</h2>
            <p className="text-[9px] font-mono text-slate-500 mt-0.5">WorldView v5 · Mission Control Interface</p>
          </div>
          <button onClick={() => setVisible(false)} className="text-slate-500 hover:text-white text-xl transition-colors">×</button>
        </div>
        <div className="grid grid-cols-3 gap-6">
          {groups.map(g => (
            <div key={g.label}>
              <p className="text-[7px] font-mono text-slate-600 tracking-[0.2em] mb-2">{g.label}</p>
              <div className="space-y-1.5">
                {g.items.map(([key, desc]) => (
                  <div key={key} className="flex items-center justify-between gap-3">
                    <kbd className="text-[9px] font-mono text-neon-cyan bg-neon-cyan/10 px-2 py-0.5 rounded border border-neon-cyan/20 flex-shrink-0 min-w-[28px] text-center">
                      {key}
                    </kbd>
                    <span className="text-[9px] font-mono text-slate-400 text-right">{desc}</span>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
        <p className="text-[8px] font-mono text-slate-700 text-center mt-5">Press <kbd className="text-slate-500">?</kbd> to toggle · <kbd className="text-slate-500">Esc</kbd> to close</p>
      </div>
    </div>
  );
}
