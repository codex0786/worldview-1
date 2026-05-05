"use client";

import { useEffect, useRef, useCallback } from "react";
import { useWorldView } from "./WorldViewContext";
import type { Flight } from "./WorldViewContext";

const REFRESH_INTERVAL = 30000; // OpenSky updates every 30s

export function useFlightData() {
  const { setFlights, setTotalFlights, setLastUpdate, setIsLoading, setLayerLastUpdate, layers } =
    useWorldView();
  const intervalRef = useRef<NodeJS.Timeout | null>(null);
  const isMountedRef = useRef(true);

  const fetchFlights = useCallback(async () => {
    if (!layers.airTraffic) return;

    try {
      const res = await fetch("/api/flights");

      if (!res.ok) {
        if (res.status === 429) {
          console.warn("OpenSky rate limited — backing off");
          return;
        }
        throw new Error(`API error ${res.status}`);
      }

      const data = await res.json();

      if (!isMountedRef.current) return;

      const flights: Flight[] = (data.states || []).filter(
        (f: Flight) => f.longitude !== null && f.latitude !== null
      );

      setFlights(flights);
      setTotalFlights(data.total || flights.length);
      setLastUpdate(new Date());
      setLayerLastUpdate("airTraffic", Date.now());
      setIsLoading(false);
    } catch (err) {
      console.error("Flight fetch error:", err);
      setIsLoading(false);
    }
  }, [layers.airTraffic, setFlights, setTotalFlights, setLastUpdate, setIsLoading, setLayerLastUpdate]);

  useEffect(() => {
    isMountedRef.current = true;

    // Initial fetch
    fetchFlights();

    // Poll every 15s
    intervalRef.current = setInterval(fetchFlights, REFRESH_INTERVAL);

    return () => {
      isMountedRef.current = false;
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [fetchFlights]);

  return { refetch: fetchFlights };
}
