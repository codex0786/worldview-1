"use client";
import { useEffect, useRef, useCallback, useState } from "react";
import { useWorldView } from "./WorldViewContext";

export interface LightningStrike {
  id: string;
  lat: number;
  lng: number;
  time: number;
  age: number; // ms since strike
}

const MAX_STRIKES = 500;
const STRIKE_TTL = 30000; // 30s display lifetime
// Blitzortung regional servers — try each until one connects
const WS_SERVERS = [
  "wss://ws1.blitzortung.org/",
  "wss://ws7.blitzortung.org/",
  "wss://ws8.blitzortung.org/",
];

export function useLightningData() {
  const { layers, setLightningStrikes } = useWorldView();
  const wsRef = useRef<WebSocket | null>(null);
  const strikesRef = useRef<LightningStrike[]>([]);
  const animRef = useRef<number | null>(null);
  const mounted = useRef(true);
  const serverIdx = useRef(0);
  const [connected, setConnected] = useState(false);

  const pushStrikes = useCallback(() => {
    if (!mounted.current) return;
    const now = Date.now();
    // Age and cull old strikes
    strikesRef.current = strikesRef.current
      .map((s) => ({ ...s, age: now - s.time }))
      .filter((s) => s.age < STRIKE_TTL);
    setLightningStrikes([...strikesRef.current]);
    animRef.current = requestAnimationFrame(pushStrikes);
  }, [setLightningStrikes]);

  const connect = useCallback(() => {
    if (!mounted.current) return;
    const url = WS_SERVERS[serverIdx.current % WS_SERVERS.length];
    serverIdx.current++;

    try {
      const ws = new WebSocket(url);
      wsRef.current = ws;

      ws.onopen = () => {
        setConnected(true);
        console.log(`⚡ Lightning WebSocket connected: ${url}`);
        // Subscribe to global feed
        ws.send(JSON.stringify({ west: -180, east: 180, north: 90, south: -90 }));
      };

      ws.onmessage = (evt) => {
        if (!mounted.current) return;
        try {
          const data = JSON.parse(evt.data);
          // Blitzortung format: { time, lat, lon, alt, ... }
          const lat = data.lat !== undefined ? data.lat : (data.y !== undefined ? data.y / 1e6 : null);
          const lng = data.lon !== undefined ? data.lon : (data.x !== undefined ? data.x / 1e6 : null);
          if (lat === null || lng === null) return;
          if (Math.abs(lat) > 90 || Math.abs(lng) > 180) return;

          const strike: LightningStrike = {
            id: `${Date.now()}_${Math.random()}`,
            lat, lng,
            time: Date.now(),
            age: 0,
          };

          strikesRef.current = [strike, ...strikesRef.current].slice(0, MAX_STRIKES);
        } catch { /* ignore malformed */ }
      };

      ws.onclose = () => {
        setConnected(false);
        if (mounted.current && layers.lightning) {
          // Reconnect after 3s
          setTimeout(connect, 3000);
        }
      };

      ws.onerror = () => {
        ws.close();
      };
    } catch (err) {
      console.warn("Lightning WS error:", err);
      if (mounted.current && layers.lightning) setTimeout(connect, 5000);
    }
  }, [layers.lightning]);

  useEffect(() => {
    mounted.current = true;

    if (layers.lightning) {
      connect();
      animRef.current = requestAnimationFrame(pushStrikes);
    } else {
      wsRef.current?.close();
      wsRef.current = null;
      strikesRef.current = [];
      setLightningStrikes([]);
      if (animRef.current) cancelAnimationFrame(animRef.current);
      setConnected(false);
    }

    return () => {
      mounted.current = false;
      wsRef.current?.close();
      if (animRef.current) cancelAnimationFrame(animRef.current);
    };
  }, [layers.lightning]); // eslint-disable-line

  return { connected };
}
