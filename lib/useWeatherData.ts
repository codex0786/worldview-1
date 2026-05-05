"use client";

import { useEffect, useRef, useCallback } from "react";
import { useWorldView } from "./WorldViewContext";

const REFRESH_INTERVAL = 600000; // 10 minutes

export function useWeatherData() {
  const { layers, setWeatherStations, setTotalWeather, setLayerLastUpdate } = useWorldView();
  const isMountedRef = useRef(true);

  const fetchWeather = useCallback(async () => {
    if (!layers.weather) return;
    try {
      const res = await fetch("/api/weather");
      if (!res.ok) throw new Error(`API ${res.status}`);
      const data = await res.json();
      if (!isMountedRef.current) return;
      setWeatherStations(data.stations || []);
      setLayerLastUpdate("weather", Date.now());
      setTotalWeather(data.total || 0);
    } catch (err) {
      console.error("Weather fetch error:", err);
    }
  }, [layers.weather, setWeatherStations, setTotalWeather]);

  useEffect(() => {
    isMountedRef.current = true;
    if (layers.weather) {
      fetchWeather();
      const interval = setInterval(fetchWeather, REFRESH_INTERVAL);
      return () => { isMountedRef.current = false; clearInterval(interval); };
    } else {
      setWeatherStations([]);
    }
    return () => { isMountedRef.current = false; };
  }, [layers.weather, fetchWeather, setWeatherStations]);
}
