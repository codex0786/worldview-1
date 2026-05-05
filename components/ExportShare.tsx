"use client";
import { useState, useCallback } from "react";
import { useWorldView } from "@/lib/WorldViewContext";

export default function ExportShare({ onScreenshot }: { onScreenshot: () => void }) {
  const [open, setOpen] = useState(false);
  const [toast, setToast] = useState<string|null>(null);
  const { cameraPosition, layers } = useWorldView();

  const ping = (k: string) => { setToast(k); setTimeout(() => setToast(null), 2000); };

  const shareLink = useCallback(() => {
    const active = Object.entries(layers).filter(([,v])=>v).map(([k])=>k).join(",");
    const hash = `#view=${cameraPosition.lat.toFixed(3)},${cameraPosition.lng.toFixed(3)},${Math.round(cameraPosition.alt)}&layers=${active}`;
    navigator.clipboard.writeText(window.location.origin + hash);
    ping("share"); setOpen(false);
  }, [cameraPosition, layers]);

  const copyCoords = useCallback(() => {
    navigator.clipboard.writeText(`${cameraPosition.lat.toFixed(4)}°N, ${cameraPosition.lng.toFixed(4)}°E · alt ${Math.round(cameraPosition.alt/1000)}km`);
    ping("coords");
  }, [cameraPosition]);

  const actions = [
    { k:"screenshot", icon:"📸", label:"Save Screenshot", sub:"PNG · current view", fn:() => { onScreenshot(); setOpen(false); } },
    { k:"share",      icon:"🔗", label:"Copy Share Link", sub:"Camera + active layers", fn:shareLink },
    { k:"coords",     icon:"📍", label:"Copy Coordinates", sub:`${cameraPosition.lat.toFixed(2)}°, ${cameraPosition.lng.toFixed(2)}°`, fn:copyCoords },
  ];

  return (
    <div className="fixed bottom-10 right-14 z-50">
      {open && (
        <div className="absolute bottom-10 right-0 mb-2 glass-panel rounded-xl overflow-hidden w-52" style={{border:"1px solid rgba(0,245,255,0.18)",boxShadow:"0 20px 40px rgba(0,0,0,0.5)"}}>
          <p className="text-[7px] font-mono text-slate-600 tracking-widest px-4 pt-3 pb-2 border-b border-panel-border">EXPORT & SHARE</p>
          {actions.map(a => (
            <button key={a.k} onClick={a.fn} className="w-full flex items-center gap-3 px-4 py-2.5 hover:bg-white/5 transition-colors">
              <span className="text-base">{toast===a.k ? "✅" : a.icon}</span>
              <div className="text-left"><p className="text-[10px] font-mono text-slate-200">{toast===a.k ? "Done!" : a.label}</p><p className="text-[8px] font-mono text-slate-600">{a.sub}</p></div>
            </button>
          ))}
        </div>
      )}
      <button onClick={() => setOpen(o=>!o)}
        className="glass-panel rounded-full w-8 h-8 flex items-center justify-center text-slate-400 hover:text-neon-cyan transition-all"
        style={{border:open?"1px solid rgba(0,245,255,0.4)":"1px solid rgba(255,255,255,0.1)"}} title="Export & Share (E)">
        <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12"/>
        </svg>
      </button>
    </div>
  );
}
