"use client";

import { useEffect, useRef, useCallback } from "react";
import { useWorldView } from "./WorldViewContext";

export function useCameraData() {
  const { layers, setCameras, setTotalCameras } = useWorldView();
  const isMountedRef = useRef(true);

  const fetchCameras = useCallback(async () => {
    if (!layers.cctv) return;
    try {
      const res = await fetch("/api/cameras");
      if (!res.ok) throw new Error(`API ${res.status}`);
      const data = await res.json();
      if (!isMountedRef.current) return;
      setCameras(data.cameras || []);
      setTotalCameras(data.total || 0);
    } catch (err) {
      console.error("Camera fetch error:", err);
    }
  }, [layers.cctv, setCameras, setTotalCameras]);

  useEffect(() => {
    isMountedRef.current = true;
    if (layers.cctv) {
      fetchCameras();
    } else {
      setCameras([]);
    }
    return () => { isMountedRef.current = false; };
  }, [layers.cctv, fetchCameras, setCameras]);
}
