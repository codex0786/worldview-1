"use client";

import { useEffect, useRef, useCallback } from "react";
import { useWorldView } from "./WorldViewContext";

export function useSpaceWeatherData() {
  const { layers, setSpaceWeather, setLayerLastUpdate } = useWorldView();
  const isMountedRef = useRef(true);

  const fetch_ = useCallback(async () => {
    if (!layers.spaceWeather) return;
    try {
      const res = await fetch("/api/spaceweather");
      if (!res.ok) throw new Error(`${res.status}`);
      const data = await res.json();
      if (isMountedRef.current) setLayerLastUpdate("spaceWeather", Date.now());
      setSpaceWeather(data);
    } catch (err) {
      console.error("Space weather fetch error:", err);
    }
  }, [layers.spaceWeather, setSpaceWeather]);

  useEffect(() => {
    isMountedRef.current = true;
    if (layers.spaceWeather) {
      fetch_();
      const interval = setInterval(fetch_, 60000); // update every 60s
      return () => { isMountedRef.current = false; clearInterval(interval); };
    } else {
      setLayerLastUpdate("spaceWeather", Date.now());
      setSpaceWeather(null);
    }
    return () => { isMountedRef.current = false; };
  }, [layers.spaceWeather, fetch_, setSpaceWeather]);
}
