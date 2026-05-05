"use client";

import { useEffect, useRef, useCallback } from "react";
import { useWorldView } from "./WorldViewContext";

const REFRESH_INTERVAL = 3600000; // Fires update hourly

export function useFireData() {
  const { layers, setFires, setTotalFires, setLayerLastUpdate } = useWorldView();
  const isMountedRef = useRef(true);

  const fetchFires = useCallback(async () => {
    if (!layers.fires) return;
    try {
      const res = await fetch("/api/fires");
      if (!res.ok) throw new Error(`API ${res.status}`);
      const data = await res.json();
      if (!isMountedRef.current) return;
      setLayerLastUpdate("fires", Date.now());
      setFires(data.fires || []);
      setTotalFires(data.total || 0);
    } catch (err) {
      console.error("Fire fetch error:", err);
    }
  }, [layers.fires, setFires, setTotalFires]);

  useEffect(() => {
    isMountedRef.current = true;
    if (layers.fires) {
      fetchFires();
      const interval = setInterval(fetchFires, REFRESH_INTERVAL);
      return () => { isMountedRef.current = false; clearInterval(interval); };
    } else {
      setLayerLastUpdate("fires", Date.now());
      setFires([]);
    }
    return () => { isMountedRef.current = false; };
  }, [layers.fires, fetchFires, setFires]);
}
