"use client";

import { useWorldView } from "@/lib/WorldViewContext";
import {
  msToKnots,
  mToFeet,
  countryToFlag,
  squawkAlert,
  verticalRateLabel,
  altitudeColor,
} from "@/lib/flightUtils";

interface FlightInfoCardProps {
  onFlyTo: (lat: number, lng: number, alt?: number) => void;
}

export default function FlightInfoCard({ onFlyTo }: FlightInfoCardProps) {
  const { selectedFlight, setSelectedFlight } = useWorldView();

  if (!selectedFlight) return null;

  const alt = selectedFlight.baro_altitude;
  const speed = selectedFlight.velocity;
  const squawkInfo = squawkAlert(selectedFlight.squawk);
  const altColor = altitudeColor(alt);

  return (
    <aside
      className="fixed right-4 top-1/2 -translate-y-1/2 z-50 glass-panel rounded-lg w-72 overflow-hidden"
      style={{
        animation: "slideIn 0.25s cubic-bezier(0.4, 0, 0.2, 1)",
        boxShadow: `0 0 40px rgba(0, 245, 255, 0.08), 0 0 1px ${altColor}44`,
        borderColor: altColor + "22",
      }}
    >
      {/* Header */}
      <div
        className="px-4 py-3 flex items-center justify-between border-b border-panel-border"
        style={{ borderBottomColor: altColor + "22" }}
      >
        <div>
          <div className="flex items-center gap-2">
            <span className="text-lg">✈</span>
            <h2
              className="text-base font-mono font-bold tracking-widest"
              style={{ color: altColor, textShadow: `0 0 10px ${altColor}88` }}
            >
              {selectedFlight.callsign?.trim() || selectedFlight.icao24.toUpperCase()}
            </h2>
          </div>
          <p className="text-[9px] font-mono text-slate-500 mt-0.5">
            ICAO: {selectedFlight.icao24.toUpperCase()}
          </p>
        </div>
        <button
          onClick={() => setSelectedFlight(null)}
          className="text-slate-500 hover:text-white text-lg leading-none transition-colors"
        >
          ×
        </button>
      </div>

      {/* Squawk alert */}
      {squawkInfo && (
        <div
          className="mx-3 mt-3 px-3 py-2 rounded text-xs font-mono font-bold tracking-widest text-center"
          style={{
            background: squawkInfo.color + "22",
            border: `1px solid ${squawkInfo.color}44`,
            color: squawkInfo.color,
            boxShadow: `0 0 12px ${squawkInfo.color}33`,
            animation: "blink 0.8s step-end infinite",
          }}
        >
          ⚠ SQUAWK {selectedFlight.squawk} — {squawkInfo.label}
        </div>
      )}

      {/* Data grid */}
      <div className="px-4 py-3 grid grid-cols-2 gap-3">
        <DataCell
          label="ALTITUDE"
          value={alt ? `${mToFeet(alt).toLocaleString()} ft` : "—"}
          sub={alt ? `${Math.round(alt).toLocaleString()} m` : ""}
          color={altColor}
        />
        <DataCell
          label="SPEED"
          value={speed ? `${msToKnots(speed)} kts` : "—"}
          sub={speed ? `${Math.round(speed * 3.6)} km/h` : ""}
          color="#00ff88"
        />
        <DataCell
          label="HEADING"
          value={
            selectedFlight.true_track !== null
              ? `${Math.round(selectedFlight.true_track)}°`
              : "—"
          }
          sub={headingLabel(selectedFlight.true_track)}
          color="#ffb800"
        />
        <DataCell
          label="VERTICAL"
          value={verticalRateLabel(selectedFlight.vertical_rate)}
          sub="rate"
          color={
            (selectedFlight.vertical_rate || 0) > 2
              ? "#00ff88"
              : (selectedFlight.vertical_rate || 0) < -2
              ? "#ff3b3b"
              : "#94a3b8"
          }
        />
        <DataCell
          label="POSITION"
          value={`${selectedFlight.latitude.toFixed(3)}°`}
          sub={`${selectedFlight.longitude.toFixed(3)}°`}
          color="#a78bfa"
        />
        <DataCell
          label="SQUAWK"
          value={selectedFlight.squawk || "—"}
          sub="transponder"
          color={squawkInfo ? squawkInfo.color : "#94a3b8"}
        />
      </div>

      {/* Origin */}
      <div className="px-4 py-3 border-t border-panel-border">
        <p className="text-[8px] font-mono text-slate-500 tracking-widest mb-1">
          ORIGIN COUNTRY
        </p>
        <p className="text-sm font-body text-slate-200">
          {countryToFlag(selectedFlight.origin_country)}{" "}
          {selectedFlight.origin_country}
        </p>
      </div>

      {/* Track on map button */}
      <div className="px-4 pb-4">
        <button
          className="w-full py-2 text-[10px] font-mono tracking-widest rounded transition-all"
          style={{
            background: "rgba(0, 245, 255, 0.06)",
            border: "1px solid rgba(0, 245, 255, 0.2)",
            color: "#00f5ff",
          }}
          onClick={() => onFlyTo(selectedFlight.latitude, selectedFlight.longitude, alt ?? undefined)}
          onMouseEnter={(e) => {
            (e.target as HTMLButtonElement).style.background =
              "rgba(0, 245, 255, 0.12)";
          }}
          onMouseLeave={(e) => {
            (e.target as HTMLButtonElement).style.background =
              "rgba(0, 245, 255, 0.06)";
          }}
        >
          ⊕ CENTER & TRACK AIRCRAFT
        </button>
      </div>
    </aside>
  );
}

function DataCell({
  label,
  value,
  sub,
  color,
}: {
  label: string;
  value: string;
  sub: string;
  color: string;
}) {
  return (
    <div className="bg-white/[0.03] rounded p-2 border border-white/5">
      <p className="text-[7px] font-mono text-slate-500 tracking-widest mb-1">
        {label}
      </p>
      <p
        className="text-sm font-mono font-medium leading-tight"
        style={{ color, textShadow: `0 0 8px ${color}66` }}
      >
        {value}
      </p>
      {sub && (
        <p className="text-[8px] font-mono text-slate-600 mt-0.5">{sub}</p>
      )}
    </div>
  );
}

function headingLabel(track: number | null): string {
  if (track === null) return "";
  const dirs = ["N", "NE", "E", "SE", "S", "SW", "W", "NW", "N"];
  return dirs[Math.round(track / 45)] || "N";
}
