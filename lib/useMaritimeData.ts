"use client";

import { useEffect, useRef, useCallback } from "react";
import { useWorldView } from "./WorldViewContext";

const REFRESH_INTERVAL = 30000; // AIS updates every 30s

export function useMaritimeData() {
  const { layers, setVessels, setTotalVessels, setLayerLastUpdate } = useWorldView();
  const isMountedRef = useRef(true);
  const intervalRef = useRef<NodeJS.Timeout | null>(null);

  const fetchVessels = useCallback(async () => {
    if (!layers.maritime) return;
    try {
      const res = await fetch("/api/maritime");
      if (!res.ok) throw new Error(`API ${res.status}`);
      const data = await res.json();
      if (!isMountedRef.current) return;
      setVessels(data.vessels || []);
      setTotalVessels(data.total || 0);
      setLayerLastUpdate("maritime", Date.now());
    } catch (err) {
      console.error("Maritime fetch error:", err);
    }
  }, [layers.maritime, setVessels, setTotalVessels]);

  useEffect(() => {
    isMountedRef.current = true;
    if (layers.maritime) {
      fetchVessels();
      intervalRef.current = setInterval(fetchVessels, REFRESH_INTERVAL);
    } else {
      setVessels([]);
    }
    return () => {
      isMountedRef.current = false;
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [layers.maritime, fetchVessels, setVessels]);
}
