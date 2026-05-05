"use client";
import { useWorldView } from "@/lib/WorldViewContext";
import { useMemo } from "react";

const SIZE = 96;
const CX = SIZE / 2;
const CY = SIZE / 2;
const R = SIZE / 2 - 4;

// Convert lat/lng to x/y on circular minimap
function latLngToXY(lat: number, lng: number, r: number, cx: number, cy: number) {
  const x = cx + (lng / 180) * r;
  const y = cy - (lat / 90) * r;
  return { x: Math.max(cx - r, Math.min(cx + r, x)), y: Math.max(cy - r, Math.min(cy + r, y)) };
}

// Get altitude "zoom level" description
function altToZoomLabel(altM: number): string {
  if (altM > 15_000_000) return "GLOBAL";
  if (altM > 5_000_000) return "CONTINENTAL";
  if (altM > 1_000_000) return "REGIONAL";
  if (altM > 200_000) return "COUNTRY";
  if (altM > 50_000) return "CITY";
  return "STREET";
}

export default function MiniMap() {
  const { cameraPosition, flights, satellites, fires, layers } = useWorldView();

  const { x: cx_, y: cy_ } = useMemo(
    () => latLngToXY(cameraPosition.lat, cameraPosition.lng, R - 8, CX, CY),
    [cameraPosition.lat, cameraPosition.lng]
  );

  // Sample dots for active layers (max 60 each)
  const flightDots = useMemo(() => {
    if (!layers.airTraffic) return [];
    return flights.slice(0, 60).map(f => latLngToXY(f.latitude, f.longitude, R - 6, CX, CY));
  }, [flights, layers.airTraffic]);

  const fireDots = useMemo(() => {
    if (!layers.fires) return [];
    return fires.slice(0, 60).map(f => latLngToXY(f.lat, f.lng, R - 6, CX, CY));
  }, [fires, layers.fires]);

  const satDots = useMemo(() => {
    if (!layers.satellites) return [];
    return satellites.slice(0, 80).map(s => latLngToXY(s.lat, s.lng, R - 6, CX, CY));
  }, [satellites, layers.satellites]);

  // Viewport indicator radius based on altitude
  const viewRadius = Math.max(2, Math.min(R - 2, (cameraPosition.alt / 20_000_000) * (R - 4)));

  const zoomLabel = altToZoomLabel(cameraPosition.alt);

  return (
    <div
      className="fixed bottom-12 right-4 z-50 glass-panel rounded-xl overflow-hidden"
      style={{
        border: "1px solid rgba(0,245,255,0.1)",
        boxShadow: "0 4px 20px rgba(0,0,0,0.4)",
        width: SIZE + 24,
      }}
    >
      {/* Header */}
      <div className="px-2 pt-1.5 pb-1 border-b border-panel-border flex items-center justify-between">
        <span className="text-[7px] font-mono text-slate-600 tracking-widest">OVERVIEW</span>
        <span className="text-[7px] font-mono text-neon-cyan">{zoomLabel}</span>
      </div>

      {/* Globe SVG */}
      <div className="p-2">
        <svg width={SIZE} height={SIZE} viewBox={`0 0 ${SIZE} ${SIZE}`}>
          {/* Globe circle */}
          <circle cx={CX} cy={CY} r={R} fill="rgba(0,10,20,0.8)" stroke="rgba(0,245,255,0.15)" strokeWidth={1} />

          {/* Latitude lines */}
          {[-60, -30, 0, 30, 60].map(lat => {
            const y = CY - (lat / 90) * (R - 2);
            const halfW = Math.sqrt(Math.max(0, (R - 2) ** 2 - (y - CY) ** 2));
            return (
              <line key={lat} x1={CX - halfW} y1={y} x2={CX + halfW} y2={y}
                stroke={lat === 0 ? "rgba(0,245,255,0.2)" : "rgba(255,255,255,0.04)"} strokeWidth={lat === 0 ? 0.8 : 0.5} />
            );
          })}

          {/* Longitude lines */}
          {[-120, -60, 0, 60, 120].map(lng => {
            const x = CX + (lng / 180) * (R - 2);
            return (
              <line key={lng} x1={x} y1={CY - R + 2} x2={x} y2={CY + R - 2}
                stroke={lng === 0 ? "rgba(0,245,255,0.15)" : "rgba(255,255,255,0.04)"} strokeWidth={0.5} />
            );
          })}

          {/* Clip all dots to globe */}
          <defs>
            <clipPath id="globe-clip">
              <circle cx={CX} cy={CY} r={R - 1} />
            </clipPath>
          </defs>

          <g clipPath="url(#globe-clip)">
            {/* Fire dots */}
            {fireDots.map((d, i) => (
              <circle key={`f${i}`} cx={d.x} cy={d.y} r={1.2} fill="#ff6b35" opacity={0.7} />
            ))}

            {/* Satellite dots */}
            {satDots.map((d, i) => (
              <circle key={`s${i}`} cx={d.x} cy={d.y} r={0.8} fill="#ffb800" opacity={0.5} />
            ))}

            {/* Flight dots */}
            {flightDots.map((d, i) => (
              <circle key={`fl${i}`} cx={d.x} cy={d.y} r={0.8} fill="#00f5ff" opacity={0.4} />
            ))}

            {/* Viewport circle */}
            <circle cx={cx_} cy={cy_} r={viewRadius}
              fill="rgba(0,245,255,0.04)" stroke="rgba(0,245,255,0.5)" strokeWidth={0.8}
              strokeDasharray={viewRadius > 4 ? "2,2" : "none"} />

            {/* Current view dot */}
            <circle cx={cx_} cy={cy_} r={2.5} fill="#00f5ff" style={{ filter: "drop-shadow(0 0 3px #00f5ff)" }} />
          </g>

          {/* Compass rose overlay */}
          <text x={CX} y={5} textAnchor="middle" className="font-mono" fontSize={5} fill="rgba(0,245,255,0.6)">N</text>
          <text x={CX} y={SIZE - 1} textAnchor="middle" className="font-mono" fontSize={5} fill="rgba(255,255,255,0.2)">S</text>
          <text x={3} y={CY + 2} textAnchor="middle" className="font-mono" fontSize={5} fill="rgba(255,255,255,0.2)">W</text>
          <text x={SIZE - 3} y={CY + 2} textAnchor="middle" className="font-mono" fontSize={5} fill="rgba(255,255,255,0.2)">E</text>
        </svg>
      </div>

      {/* Coordinates */}
      <div className="px-2 pb-1.5 space-y-0.5">
        <div className="flex justify-between">
          <span className="text-[7px] font-mono text-slate-600">LAT</span>
          <span className="text-[7px] font-mono text-neon-cyan">{cameraPosition.lat.toFixed(2)}°</span>
        </div>
        <div className="flex justify-between">
          <span className="text-[7px] font-mono text-slate-600">LON</span>
          <span className="text-[7px] font-mono text-neon-cyan">{cameraPosition.lng.toFixed(2)}°</span>
        </div>
        <div className="flex justify-between">
          <span className="text-[7px] font-mono text-slate-600">ALT</span>
          <span className="text-[7px] font-mono text-slate-400">{Math.round(cameraPosition.alt / 1000).toLocaleString()} km</span>
        </div>
      </div>

      {/* Active layer dots legend */}
      <div className="px-2 pb-1.5 flex items-center gap-2 border-t border-panel-border pt-1">
        {layers.airTraffic && flightDots.length > 0 && (
          <div className="flex items-center gap-1">
            <div className="w-1.5 h-1.5 rounded-full bg-[#00f5ff]" style={{ opacity: 0.7 }} />
            <span className="text-[6px] font-mono text-slate-700">AC</span>
          </div>
        )}
        {layers.satellites && satDots.length > 0 && (
          <div className="flex items-center gap-1">
            <div className="w-1.5 h-1.5 rounded-full bg-[#ffb800]" style={{ opacity: 0.7 }} />
            <span className="text-[6px] font-mono text-slate-700">SAT</span>
          </div>
        )}
        {layers.fires && fireDots.length > 0 && (
          <div className="flex items-center gap-1">
            <div className="w-1.5 h-1.5 rounded-full bg-[#ff6b35]" style={{ opacity: 0.7 }} />
            <span className="text-[6px] font-mono text-slate-700">FIRE</span>
          </div>
        )}
      </div>
    </div>
  );
}
