"use client";

import { useEffect, useRef, useCallback } from "react";
import { useWorldView } from "./WorldViewContext";

export function useISSData() {
  const { layers, satellites, setISSData } = useWorldView();
  const isMountedRef = useRef(true);

  const fetch_ = useCallback(async () => {
    if (!layers.satellites) return;
    try {
      const res = await fetch("/api/iss");
      if (!res.ok) throw new Error(`${res.status}`);
      const data = await res.json();
      if (isMountedRef.current) setISSData(data);
    } catch (err) {
      console.error("ISS data error:", err);
    }
  }, [layers.satellites, setISSData]);

  useEffect(() => {
    isMountedRef.current = true;
    if (layers.satellites) {
      fetch_();
      const interval = setInterval(fetch_, 5000); // ISS moves fast — update every 5s
      return () => { isMountedRef.current = false; clearInterval(interval); };
    } else {
      setISSData(null);
    }
    return () => { isMountedRef.current = false; };
  }, [layers.satellites, fetch_, setISSData]);
}
