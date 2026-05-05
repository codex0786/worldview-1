"use client";

import { useEffect, useRef, useCallback } from "react";
import { useWorldView } from "./WorldViewContext";

export function useJammingData() {
  const { layers, setJammingZones, setLayerLastUpdate } = useWorldView();
  const isMountedRef = useRef(true);

  const fetch_ = useCallback(async () => {
    if (!layers.jamming) return;
    try {
      const res = await fetch("/api/jamming");
      if (!res.ok) throw new Error(`${res.status}`);
      const data = await res.json();
      if (isMountedRef.current) setLayerLastUpdate("jamming", Date.now());
      setJammingZones(data.zones || []);
    } catch (err) {
      console.error("Jamming fetch error:", err);
    }
  }, [layers.jamming, setJammingZones]);

  useEffect(() => {
    isMountedRef.current = true;
    if (layers.jamming) {
      fetch_();
      const interval = setInterval(fetch_, 3600000); // hourly
      return () => { isMountedRef.current = false; clearInterval(interval); };
    } else {
      setLayerLastUpdate("jamming", Date.now());
      setJammingZones([]);
    }
    return () => { isMountedRef.current = false; };
  }, [layers.jamming, fetch_, setJammingZones]);
}
