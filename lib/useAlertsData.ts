"use client";
import { useEffect, useRef, useCallback } from "react";
import { useWorldView } from "./WorldViewContext";

export function useAlertsData() {
  const { layers, setGlobalAlerts } = useWorldView();
  const mounted = useRef(true);

  const fetch_ = useCallback(async () => {
    if (!layers.alerts) return;
    try {
      const res = await fetch("/api/alerts");
      if (!res.ok) throw new Error(`${res.status}`);
      const data = await res.json();
      if (mounted.current) setGlobalAlerts(data.alerts || []);
    } catch (err) { console.error("Alerts fetch:", err); }
  }, [layers.alerts, setGlobalAlerts]);

  useEffect(() => {
    mounted.current = true;
    if (layers.alerts) {
      fetch_();
      const t = setInterval(fetch_, 900000); // 15min
      return () => { mounted.current = false; clearInterval(t); };
    } else {
      setGlobalAlerts([]);
    }
    return () => { mounted.current = false; };
  }, [layers.alerts, fetch_, setGlobalAlerts]);
}
