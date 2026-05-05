"use client";
import { useWorldView } from "@/lib/WorldViewContext";
import { useEffect, useState, useRef, useCallback } from "react";

interface SearchResult {
  id: string; label: string; sublabel: string; icon: string;
  type: "flight"|"satellite"|"vessel"|"city"|"quake"|"alert"|"layer";
  action: () => void;
}

const CITIES: [string, number, number][] = [
  ["New York",40.71,-74.01],["London",51.51,-0.13],["Tokyo",35.68,139.69],
  ["Dubai",25.20,55.27],["Sydney",-33.87,151.21],["Paris",48.86,2.35],
  ["Mumbai",19.08,72.88],["Singapore",1.35,103.82],["Beijing",39.90,116.41],
  ["Cairo",30.04,31.24],["Moscow",55.76,37.62],["São Paulo",-23.55,-46.63],
  ["Los Angeles",34.05,-118.24],["Chicago",41.88,-87.63],["Istanbul",41.01,28.98],
  ["Lagos",6.52,3.38],["Seoul",37.57,126.98],["Berlin",52.52,13.41],
  ["Hong Kong",22.30,114.18],["Reykjavik",64.14,-21.90],["Nairobi",-1.29,36.82],
];

export default function SearchBar() {
  const { flights, satellites, vessels, earthquakes, globalAlerts, setSelectedFlight, setSelectedSatellite, setSelectedVessel, setSelectedQuake, setCameraFlyTo, toggleLayer, layers } = useWorldView();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SearchResult[]>([]);
  const [cursor, setCursor] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      if ((e.metaKey||e.ctrlKey) && e.key==="k") { e.preventDefault(); setOpen(true); }
      if (e.key==="Escape") setOpen(false);
    };
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, []);

  useEffect(() => { if (open) { setTimeout(() => inputRef.current?.focus(), 50); setQuery(""); } }, [open]);

  const search = useCallback((q: string) => {
    if (!q.trim()) { setResults([]); return; }
    const lq = q.toLowerCase();
    const res: SearchResult[] = [];

    flights.filter((f) => f.callsign?.toLowerCase().includes(lq) || f.icao24.toLowerCase().includes(lq) || f.origin_country?.toLowerCase().includes(lq) || (["7700","7600","7500"].includes(lq) && f.squawk===lq) || (lq==="emergency" && ["7700","7600","7500"].includes(f.squawk||"")))
      .slice(0,5).forEach((f) => res.push({ id:f.icao24, icon:"✈", type:"flight", label:f.callsign?.trim()||f.icao24, sublabel:`${f.origin_country} · ${f.baro_altitude?Math.round(f.baro_altitude)+"m":"ground"}`, action:()=>{ setSelectedFlight(f); setCameraFlyTo({lat:f.latitude,lng:f.longitude,alt:500000}); } }));

    satellites.filter((s) => s.name.toLowerCase().includes(lq)||s.group.toLowerCase().includes(lq))
      .slice(0,5).forEach((s) => res.push({ id:s.name, icon:"🛰", type:"satellite", label:s.name, sublabel:`${s.group} · ${Math.round(s.alt)}km`, action:()=>{ setSelectedSatellite(s); setCameraFlyTo({lat:s.lat,lng:s.lng,alt:Math.max(s.alt*3000,500000)}); } }));

    vessels.filter((v) => v.name?.toLowerCase().includes(lq)||v.mmsi.includes(lq)||v.destination?.toLowerCase().includes(lq))
      .slice(0,5).forEach((v) => res.push({ id:v.mmsi, icon:"🚢", type:"vessel", label:v.name||v.mmsi, sublabel:`${v.shipTypeLabel} · ${v.status}`, action:()=>{ setSelectedVessel(v); setCameraFlyTo({lat:v.lat,lng:v.lng,alt:200000}); } }));

    earthquakes.filter((q_) => q_.place.toLowerCase().includes(lq)||("earthquake seismic quake".includes(lq)&&lq.length>2)||(lq.startsWith("m")&&!isNaN(parseFloat(lq.slice(1)))&&q_.magnitude>=parseFloat(lq.slice(1))))
      .slice(0,3).forEach((q_) => res.push({ id:q_.id, icon:"🌍", type:"quake", label:`M${q_.magnitude.toFixed(1)} — ${q_.place}`, sublabel:`Depth ${q_.depth}km · ${q_.magType}`, action:()=>{ setSelectedQuake(q_); setCameraFlyTo({lat:q_.lat,lng:q_.lng,alt:500000}); } }));

    CITIES.filter(([n]) => n.toLowerCase().includes(lq)).slice(0,5).forEach(([n,lat,lng]) =>
      res.push({ id:n, icon:"🌆", type:"city", label:n, sublabel:`${lat.toFixed(2)}°N ${lng.toFixed(2)}°E`, action:()=>setCameraFlyTo({lat,lng,alt:800000}) }));

    const layerMap:[string,keyof typeof layers,string][]=[
      ["air traffic flights","airTraffic","✈"],["satellites orbit","satellites","🛰"],
      ["maritime ships vessels","maritime","🚢"],["weather temperature","weather","🌡"],
      ["fires wildfire","fires","🔥"],["cctv cameras webcam","cctv","📷"],
      ["jamming gps interference","jamming","📡"],["space weather aurora kp","spaceWeather","☀️"],
      ["earthquakes seismic","earthquakes","🌍"],["lightning storm bolts","lightning","⚡"],
      ["alerts disasters gdacs","alerts","🚨"],
    ];
    layerMap.filter(([kw]) => kw.split(" ").some((k)=>k.startsWith(lq))).slice(0,3)
      .forEach(([,key,icon]) => res.push({ id:`layer_${key}`, icon, type:"layer", label:`Toggle ${String(key)}`, sublabel:layers[key as keyof typeof layers]?"Currently ON — click to disable":"Currently OFF — click to enable", action:()=>toggleLayer(key as keyof typeof layers) }));

    setResults(res.slice(0,12)); setCursor(0);
  }, [flights,satellites,vessels,earthquakes,globalAlerts,layers,setSelectedFlight,setSelectedSatellite,setSelectedVessel,setSelectedQuake,setCameraFlyTo,toggleLayer]);

  useEffect(() => { search(query); }, [query, search]);
  const execute = (r: SearchResult) => { r.action(); setOpen(false); };

  if (!open) return (
    <button onClick={() => setOpen(true)} className="fixed top-4 left-1/2 -translate-x-1/2 z-50 glass-panel rounded-full px-5 py-1.5 flex items-center gap-2 hover:bg-white/5 transition-all group" style={{ border:"1px solid rgba(255,255,255,0.08)" }}>
      <span className="text-slate-500 text-sm">🔍</span>
      <span className="text-[10px] font-mono text-slate-500 group-hover:text-slate-300">Search everything...</span>
      <kbd className="text-[8px] font-mono text-slate-700 bg-white/5 px-1.5 py-0.5 rounded border border-white/10">⌘K</kbd>
    </button>
  );

  return (
    <div className="fixed inset-0 z-[200] flex items-start justify-center pt-16 bg-black/40 backdrop-blur-sm" onClick={() => setOpen(false)}>
      <div className="glass-panel rounded-2xl overflow-hidden w-[580px] max-w-[95vw]"
        style={{ border:"1px solid rgba(255,255,255,0.15)", boxShadow:"0 30px 80px rgba(0,0,0,0.9)" }}
        onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center gap-3 px-5 py-4 border-b border-panel-border">
          <span className="text-slate-400">🔍</span>
          <input ref={inputRef} value={query} onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key==="ArrowDown") setCursor((c)=>Math.min(c+1,results.length-1));
              if (e.key==="ArrowUp") setCursor((c)=>Math.max(c-1,0));
              if (e.key==="Enter"&&results[cursor]) execute(results[cursor]);
              if (e.key==="Escape") setOpen(false);
            }}
            placeholder="Search flights, satellites, ships, cities, earthquakes, layers..."
            className="flex-1 bg-transparent font-mono text-sm text-white placeholder-slate-600 outline-none" />
          <kbd className="text-[9px] font-mono text-slate-600 bg-white/5 px-1.5 py-0.5 rounded border border-white/10 flex-shrink-0">esc</kbd>
        </div>
        {results.length > 0 ? (
          <div className="max-h-96 overflow-y-auto">
            {results.map((r, i) => (
              <div key={r.id} onClick={() => execute(r)} onMouseEnter={() => setCursor(i)}
                className="flex items-center gap-3 px-5 py-3 cursor-pointer transition-colors border-b border-white/[0.03]"
                style={{ background: i===cursor ? "rgba(0,245,255,0.05)" : "transparent" }}>
                <span className="text-xl flex-shrink-0">{r.icon}</span>
                <div className="min-w-0 flex-1">
                  <p className="text-[11px] font-mono font-semibold text-white truncate">{r.label}</p>
                  <p className="text-[9px] font-mono text-slate-500 truncate">{r.sublabel}</p>
                </div>
                <span className="text-[8px] font-mono text-slate-700 uppercase flex-shrink-0 bg-white/5 px-1.5 py-0.5 rounded">{r.type}</span>
              </div>
            ))}
          </div>
        ) : (
          <div className="px-5 py-4">
            <p className="text-[9px] font-mono text-slate-600 mb-3 tracking-widest">QUICK SEARCHES</p>
            <div className="grid grid-cols-2 gap-2">
              {[["7700","Find emergency squawks"],["ISS","Fly to Space Station"],["M5","Earthquakes M5+"],["STARLINK","All Starlink sats"],["London","Fly to city"],["hurricane","Find storms"]].map(([k,v]) => (
                <button key={k} onClick={() => setQuery(k)} className="flex items-center gap-2 text-left p-2 rounded hover:bg-white/5 transition-colors">
                  <kbd className="bg-white/5 px-1.5 py-0.5 rounded border border-white/10 text-slate-400 font-mono text-[9px] flex-shrink-0">{k}</kbd>
                  <span className="text-[9px] font-mono text-slate-600">{v}</span>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
