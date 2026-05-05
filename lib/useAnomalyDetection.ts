"use client";
// Anomaly Detection Engine — runs entirely in the browser
// No external calls. Analyzes live flight data for suspicious patterns.

import { useWorldView } from "./WorldViewContext";
import type { Flight } from "./WorldViewContext";
import { useEffect, useRef, useState } from "react";

export type AnomalyType =
  | "emergency_squawk"   // 7700/7600/7500
  | "altitude_drop"      // rapid unplanned descent
  | "route_deviation"    // aircraft not following expected corridor
  | "military_callsign"  // RCH/REACH/JAKE/POLO/DUDE/TOPG callsigns
  | "transponder_loss"   // was visible, now gone — might reappear
  | "unusual_speed"      // outside normal envelope
  | "low_altitude"       // unusually low for area
  | "loitering"          // circling in one area

export interface FlightAnomaly {
  id: string;
  icao24: string;
  callsign: string | null;
  type: AnomalyType;
  severity: "low" | "medium" | "high" | "critical";
  description: string;
  lat: number;
  lng: number;
  detectedAt: number;
  color: string;
}

// Military callsign prefixes
const MILITARY_PREFIXES = [
  "RCH","REACH","JAKE","POLO","DUDE","TOPG","EVIL","GRIM","DOOM","SKULL",
  "VIPER","TIGER","HAWK","EAGLE","COBRA","WOLF","GHOST","SHADOW","STEEL",
  "IRON","STEEL","ATLAS","VENUS","MARS","ZEUS","JEDI","SITH","DARK",
  "USAF","USMC","USNY","ARMY","NAVY","NATO","RAAF","RCAF","RAF",
  "AFSOC","JSOC","SOAR","TALON","KNIFE","SPEAR","LANCE","SWORD",
];

// Emergency squawk codes
const EMERGENCY_SQUAWKS: Record<string, string> = {
  "7700": "General emergency",
  "7600": "Radio failure",
  "7500": "Hijacking",
};

// Speed thresholds (knots / ms⁻¹)
const MAX_NORMAL_SPEED_MS = 350; // ~680 knots, supersonic threshold
const MIN_NORMAL_SPEED_MS = 30;  // suspiciously slow airborne

// Previous state for delta calculations
interface FlightHistory {
  lastAlt: number;
  lastTime: number;
  lastLat: number;
  lastLng: number;
  positions: { lat: number; lng: number; time: number }[];
}

export function useAnomalyDetection() {
  const { flights, layers } = useWorldView();
  const [anomalies, setAnomalies] = useState<FlightAnomaly[]>([]);
  const historyRef = useRef<Map<string, FlightHistory>>(new Map());
  const seenRef = useRef<Set<string>>(new Set()); // dedupe

  useEffect(() => {
    if (!layers.airTraffic || flights.length === 0) { setAnomalies([]); return; }

    const now = Date.now();
    const newAnomalies: FlightAnomaly[] = [];
    const dedupe = new Set<string>();

    flights.forEach((f) => {
      if (!f.latitude || !f.longitude || f.on_ground) return;
      const hist = historyRef.current.get(f.icao24);

      // ── 1. Emergency squawk ─────────────────────────────────────
      if (f.squawk && EMERGENCY_SQUAWKS[f.squawk]) {
        const key = `${f.icao24}_squawk_${f.squawk}`;
        if (!dedupe.has(key)) {
          dedupe.add(key);
          newAnomalies.push({
            id: key,
            icao24: f.icao24,
            callsign: f.callsign,
            type: "emergency_squawk",
            severity: f.squawk === "7500" ? "critical" : "high",
            description: `Squawk ${f.squawk}: ${EMERGENCY_SQUAWKS[f.squawk]}`,
            lat: f.latitude, lng: f.longitude,
            detectedAt: now,
            color: f.squawk === "7500" ? "#ff0066" : "#ff3b3b",
          });
        }
      }

      // ── 2. Military callsign ─────────────────────────────────────
      if (f.callsign) {
        const cs = f.callsign.trim().toUpperCase();
        const isMilitary = MILITARY_PREFIXES.some((p) => cs.startsWith(p));
        if (isMilitary) {
          const key = `${f.icao24}_military`;
          if (!dedupe.has(key)) {
            dedupe.add(key);
            newAnomalies.push({
              id: key,
              icao24: f.icao24,
              callsign: f.callsign,
              type: "military_callsign",
              severity: "medium",
              description: `Military callsign: ${cs} (${f.origin_country})`,
              lat: f.latitude, lng: f.longitude,
              detectedAt: now,
              color: "#ff6b35",
            });
          }
        }
      }

      // ── 3. Unusual speed ─────────────────────────────────────────
      if (f.velocity !== null && f.velocity !== undefined) {
        if (f.velocity > MAX_NORMAL_SPEED_MS) {
          const key = `${f.icao24}_speed_high`;
          if (!dedupe.has(key)) {
            dedupe.add(key);
            newAnomalies.push({
              id: key,
              icao24: f.icao24,
              callsign: f.callsign,
              type: "unusual_speed",
              severity: "medium",
              description: `Supersonic speed: ${Math.round(f.velocity)} m/s (${Math.round(f.velocity * 1.944)} kts)`,
              lat: f.latitude, lng: f.longitude,
              detectedAt: now,
              color: "#ffb800",
            });
          }
        }
      }

      // ── 4. Low altitude (below 300m while not at airport) ───────
      if (f.baro_altitude !== null && f.baro_altitude !== undefined && f.baro_altitude < 300 && f.baro_altitude > 50) {
        const key = `${f.icao24}_low_alt`;
        if (!dedupe.has(key)) {
          dedupe.add(key);
          newAnomalies.push({
            id: key,
            icao24: f.icao24,
            callsign: f.callsign,
            type: "low_altitude",
            severity: "low",
            description: `Very low altitude: ${Math.round(f.baro_altitude)}m (${Math.round(f.baro_altitude * 3.28)}ft)`,
            lat: f.latitude, lng: f.longitude,
            detectedAt: now,
            color: "#ffeb3b",
          });
        }
      }

      // ── History-based checks ─────────────────────────────────────
      if (hist) {
        const dt = (now - hist.lastTime) / 1000; // seconds
        if (dt > 0 && dt < 60) {
          // 5. Rapid altitude drop
          if (f.baro_altitude !== null && hist.lastAlt > 2000) {
            const altDelta = hist.lastAlt - (f.baro_altitude || 0);
            const descentRate = altDelta / dt; // m/s
            if (descentRate > 30) { // >6000 ft/min — emergency descent
              const key = `${f.icao24}_altdrop`;
              if (!dedupe.has(key)) {
                dedupe.add(key);
                newAnomalies.push({
                  id: key,
                  icao24: f.icao24,
                  callsign: f.callsign,
                  type: "altitude_drop",
                  severity: descentRate > 60 ? "critical" : "high",
                  description: `Rapid descent: ${Math.round(descentRate * 197)} ft/min`,
                  lat: f.latitude, lng: f.longitude,
                  detectedAt: now,
                  color: descentRate > 60 ? "#ff0066" : "#ff3b3b",
                });
              }
            }
          }

          // 6. Loitering — check if aircraft has moved less than 50km in last 10 positions
          if (hist.positions.length >= 8) {
            const oldest = hist.positions[0];
            const dLat = f.latitude - oldest.lat;
            const dLng = f.longitude - oldest.lng;
            const distKm = Math.sqrt(dLat * dLat + dLng * dLng) * 111;
            const timeSpan = (now - oldest.time) / 60000; // minutes
            if (distKm < 30 && timeSpan > 8 && (f.velocity || 0) > 50) {
              const key = `${f.icao24}_loiter`;
              if (!dedupe.has(key)) {
                dedupe.add(key);
                newAnomalies.push({
                  id: key,
                  icao24: f.icao24,
                  callsign: f.callsign,
                  type: "loitering",
                  severity: "low",
                  description: `Circling: ${distKm.toFixed(0)}km area for ${timeSpan.toFixed(0)} min`,
                  lat: f.latitude, lng: f.longitude,
                  detectedAt: now,
                  color: "#a78bfa",
                });
              }
            }
          }
        }
      }

      // Update history
      const positions = hist?.positions || [];
      positions.push({ lat: f.latitude, lng: f.longitude, time: now });
      if (positions.length > 10) positions.shift();
      historyRef.current.set(f.icao24, {
        lastAlt: f.baro_altitude || 0,
        lastTime: now,
        lastLat: f.latitude,
        lastLng: f.longitude,
        positions,
      });
    });

    // Deduplicate against already-shown anomalies, keep for 5 minutes
    const freshAnomalies = newAnomalies.filter(
      (a) => now - a.detectedAt < 300000
    );
    setAnomalies(freshAnomalies);
  }, [flights, layers.airTraffic]);

  return { anomalies };
}

export function severityColor(s: FlightAnomaly["severity"]): string {
  return { critical: "#ff0066", high: "#ff3b3b", medium: "#ff6b35", low: "#ffb800" }[s];
}

export function anomalyIcon(type: AnomalyType): string {
  const icons: Record<AnomalyType, string> = {
    emergency_squawk: "🚨",
    altitude_drop: "📉",
    route_deviation: "🔀",
    military_callsign: "🎖",
    transponder_loss: "📡",
    unusual_speed: "⚡",
    low_altitude: "⬇",
    loitering: "🔄",
  };
  return icons[type] || "⚠";
}
