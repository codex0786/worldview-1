"use client";
// Cross-Layer Correlation Engine
// Finds relationships between simultaneous events across different data layers
// e.g. "Aircraft flying through active GPS jamming zone"
// e.g. "Wildfire + strong wind + nearby airport"
// e.g. "Earthquake near nuclear facility"

import { useWorldView } from "./WorldViewContext";
import type { Flight, JammingZone } from "./WorldViewContext";
import { useEffect, useState } from "react";

export interface Correlation {
  id: string;
  title: string;
  description: string;
  severity: "info" | "warning" | "alert" | "critical";
  icon: string;
  lat: number;
  lng: number;
  entities: string[];  // entity names involved
  layers: string[];
  detectedAt: number;
  color: string;
}

// Haversine distance in km
function distKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a = Math.sin(dLat / 2) ** 2 + Math.cos((lat1 * Math.PI) / 180) * Math.cos((lat2 * Math.PI) / 180) * Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.asin(Math.sqrt(a));
}

// Infrastructure for nuclear/dam/airport proximity checks (simplified major ones)
const NUCLEAR_PLANTS = [
  { name: "Zaporizhzhia NPP", lat: 47.51, lng: 34.58 },
  { name: "Fukushima Daiichi", lat: 37.42, lng: 141.03 },
  { name: "Cattenom NPP", lat: 49.40, lng: 6.22 },
  { name: "Palo Verde NPP", lat: 33.39, lng: -112.86 },
  { name: "Bruce Nuclear", lat: 44.33, lng: -81.60 },
  { name: "Hinkley Point C", lat: 51.21, lng: -3.13 },
  { name: "Tihange NPP", lat: 50.53, lng: 5.27 },
];

export function useCorrelationEngine() {
  const { flights, fires, earthquakes, jammingZones, weatherStations, layers, spaceWeather } = useWorldView();
  const [correlations, setCorrelations] = useState<Correlation[]>([]);

  useEffect(() => {
    const now = Date.now();
    const found: Correlation[] = [];

    // ── 1. Aircraft in active GPS jamming zone ──────────────────────
    if (layers.airTraffic && layers.jamming && jammingZones.length && flights.length) {
      jammingZones.filter((z) => z.intensity > 0.4).forEach((zone) => {
        const affected = flights.filter(
          (f) => f.latitude && f.longitude && distKm(f.latitude, f.longitude, zone.lat, zone.lng) < 150
        );
        if (affected.length >= 2) {
          found.push({
            id: `jam_flight_${zone.lat.toFixed(1)}_${zone.lng.toFixed(1)}`,
            title: "Aircraft in Jamming Zone",
            description: `${affected.length} aircraft operating through GPS jamming (${zone.level} intensity). Navigation may be degraded.`,
            severity: zone.intensity > 0.7 ? "alert" : "warning",
            icon: "📡✈",
            lat: zone.lat, lng: zone.lng,
            entities: affected.slice(0, 3).map((f) => f.callsign?.trim() || f.icao24),
            layers: ["airTraffic", "jamming"],
            detectedAt: now,
            color: "#ff6b35",
          });
        }
      });
    }

    // ── 2. Earthquake near nuclear plant ───────────────────────────
    if (layers.earthquakes && earthquakes.length) {
      earthquakes.filter((q) => q.magnitude >= 4.5).forEach((quake) => {
        NUCLEAR_PLANTS.forEach((plant) => {
          const d = distKm(quake.lat, quake.lng, plant.lat, plant.lng);
          if (d < 200) {
            found.push({
              id: `quake_nuclear_${quake.id}_${plant.name}`,
              title: "Seismic Activity Near Nuclear Facility",
              description: `M${quake.magnitude.toFixed(1)} earthquake ${d.toFixed(0)}km from ${plant.name}. Depth: ${quake.depth}km.`,
              severity: quake.magnitude >= 6.0 ? "critical" : quake.magnitude >= 5.0 ? "alert" : "warning",
              icon: "🌍☢️",
              lat: plant.lat, lng: plant.lng,
              entities: [plant.name, `M${quake.magnitude.toFixed(1)} quake`],
              layers: ["earthquakes"],
              detectedAt: now,
              color: quake.magnitude >= 6 ? "#ff0066" : "#ff3b3b",
            });
          }
        });
      });
    }

    // ── 3. Wildfire + nearby airport + wind ──────────────────────────
    if (layers.fires && fires.length && layers.weather && weatherStations.length) {
      fires.filter((f) => f.intensity === "extreme" || f.intensity === "high").slice(0, 10).forEach((fire) => {
        const nearbyWx = weatherStations.find((w) => distKm(fire.lat, fire.lng, w.lat, w.lng) < 300);
        if (nearbyWx && nearbyWx.windSpeed > 8) {
          found.push({
            id: `fire_wind_${fire.lat.toFixed(2)}_${fire.lng.toFixed(2)}`,
            title: "Fire Spread Risk: High Wind",
            description: `${fire.intensity.toUpperCase()} wildfire with ${Math.round(nearbyWx.windSpeed)} m/s winds near ${nearbyWx.name}. Rapid spread possible.`,
            severity: nearbyWx.windSpeed > 15 ? "critical" : "alert",
            icon: "🔥💨",
            lat: fire.lat, lng: fire.lng,
            entities: [`Wildfire (FRP: ${fire.frp.toFixed(0)})`, `${nearbyWx.name} wind ${Math.round(nearbyWx.windSpeed)}m/s`],
            layers: ["fires", "weather"],
            detectedAt: now,
            color: "#ff3b3b",
          });
        }
      });
    }

    // ── 4. Geomagnetic storm + satellite risk ─────────────────────────
    if (layers.spaceWeather && spaceWeather && spaceWeather.kpIndex >= 6) {
      found.push({
        id: `kp_storm_${Math.floor(spaceWeather.kpIndex)}`,
        title: "Geomagnetic Storm — Satellite Risk",
        description: `Kp ${spaceWeather.kpIndex.toFixed(1)} storm active. Increased drag on LEO satellites. GPS accuracy degraded globally. HF comms disrupted.`,
        severity: spaceWeather.kpIndex >= 8 ? "critical" : spaceWeather.kpIndex >= 7 ? "alert" : "warning",
        icon: "☀️🛰",
        lat: 70, lng: 0,
        entities: [`Kp ${spaceWeather.kpIndex.toFixed(1)}`, `Storm level: ${spaceWeather.alertLevel}`],
        layers: ["spaceWeather", "satellites"],
        detectedAt: now,
        color: "#fbbf24",
      });
    }

    // ── 5. Emergency squawk in bad weather ────────────────────────────
    if (layers.airTraffic && layers.weather) {
      const severeWx = weatherStations.filter((w) => w.severity === "severe");
      const emergencyFlights = flights.filter((f) => ["7700", "7600"].includes(f.squawk || ""));
      emergencyFlights.forEach((f) => {
        if (!f.latitude || !f.longitude) return;
        const nearWx = severeWx.find((w) => distKm(f.latitude, f.longitude, w.lat, w.lng) < 200);
        if (nearWx) {
          found.push({
            id: `emerg_wx_${f.icao24}`,
            title: "Emergency Aircraft in Severe Weather",
            description: `${f.callsign || f.icao24} squawking ${f.squawk} near severe weather at ${nearWx.name} (${nearWx.condition}).`,
            severity: "critical",
            icon: "🚨🌩️",
            lat: f.latitude, lng: f.longitude,
            entities: [f.callsign || f.icao24, nearWx.name],
            layers: ["airTraffic", "weather"],
            detectedAt: now,
            color: "#ff0066",
          });
        }
      });
    }

    // ── 6. Major earthquake + tsunami-prone zone ──────────────────────
    if (layers.earthquakes) {
      earthquakes.filter((q) => q.tsunami === 1 && q.magnitude >= 6.0).forEach((q) => {
        found.push({
          id: `tsunami_risk_${q.id}`,
          title: "Tsunami Warning Issued",
          description: `M${q.magnitude.toFixed(1)} earthquake at ${q.place} with tsunami potential. USGS significance: ${q.sig}. Alert: ${q.alert?.toUpperCase() || "monitoring"}.`,
          severity: "critical",
          icon: "🌊🌍",
          lat: q.lat, lng: q.lng,
          entities: [`M${q.magnitude.toFixed(1)} ${q.place}`, "Tsunami warning"],
          layers: ["earthquakes"],
          detectedAt: now,
          color: "#ff0066",
        });
      });
    }

    // Deduplicate by id, sort by severity
    const sevOrder = { critical: 0, alert: 1, warning: 2, info: 3 };
    const unique = [...new Map(found.map((c) => [c.id, c])).values()];
    unique.sort((a, b) => sevOrder[a.severity] - sevOrder[b.severity]);
    setCorrelations(unique.slice(0, 12));
  }, [flights, fires, earthquakes, jammingZones, weatherStations, spaceWeather, layers]);

  return { correlations };
}
