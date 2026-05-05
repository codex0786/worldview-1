"use client";
import { useEffect, useRef, useCallback } from "react";
import { useWorldView } from "./WorldViewContext";

export function useEarthquakeData() {
  const { layers, setEarthquakes, setTotalQuakes, setLayerLastUpdate } = useWorldView();
  const mounted = useRef(true);

  const fetch_ = useCallback(async () => {
    if (!layers.earthquakes) return;
    try {
      const res = await fetch("/api/earthquakes");
      if (!res.ok) throw new Error(`${res.status}`);
      const data = await res.json();
      if (mounted.current) {
        setLayerLastUpdate("earthquakes", Date.now());
      setEarthquakes(data.quakes || []);
        setTotalQuakes(data.total || 0);
      }
    } catch (err) { console.error("Earthquake fetch:", err); }
  }, [layers.earthquakes, setEarthquakes, setTotalQuakes]);

  useEffect(() => {
    mounted.current = true;
    if (layers.earthquakes) {
      fetch_();
      const t = setInterval(fetch_, 60000);
      return () => { mounted.current = false; clearInterval(t); };
    } else {
      setLayerLastUpdate("earthquakes", Date.now());
      setEarthquakes([]);
    }
    return () => { mounted.current = false; };
  }, [layers.earthquakes, fetch_, setEarthquakes]);
}
