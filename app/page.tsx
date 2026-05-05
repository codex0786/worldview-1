"use client";
import dynamic from "next/dynamic";
import { Suspense, useRef, useState, useEffect, useCallback } from "react";
import HUD from "@/components/HUD";
import LayerPanel from "@/components/LayerPanel";
import FlightInfoCard from "@/components/FlightInfoCard";
import SatelliteInfoCard from "@/components/SatelliteInfoCard";
import VesselInfoCard from "@/components/VesselInfoCard";
import FireInfoCard from "@/components/FireInfoCard";
import CameraModal from "@/components/CameraModal";
import WeatherInfoCard from "@/components/WeatherInfoCard";
import EarthquakeInfoCard from "@/components/EarthquakeInfoCard";
import AlertsPanel from "@/components/AlertsPanel";
import ISSPanel from "@/components/ISSPanel";
import SpaceWeatherPanel from "@/components/SpaceWeatherPanel";
import StatusBar from "@/components/StatusBar";
import SearchBar from "@/components/SearchBar";
import KeyboardShortcuts from "@/components/KeyboardShortcuts";
import ExportShare from "@/components/ExportShare";
import ControlBar from "@/components/ControlBar";
import IntelligencePanel from "@/components/IntelligencePanel";
import { WorldViewProvider, useWorldView } from "@/lib/WorldViewContext";
import type { GlobeHandle } from "@/components/GlobeViewer";
import TimelapseControl from '@/components/TimelapseControl';
const GlobeViewer = dynamic(() => import("@/components/GlobeViewer"), {
  ssr: false,
  loading: () => <GlobeLoader />,
});

function GlobeLoader() {
  const [step, setStep] = useState(0);
  const steps = ["LOADING CESIUM ENGINE...","CONNECTING DATA FEEDS...","INITIALIZING GLOBE RENDERER...","READY"];
  useEffect(() => {
    const t = setInterval(() => setStep((s) => Math.min(s + 1, steps.length - 1)), 800);
    return () => clearInterval(t);
  }, []);
  return (
    <div className="fixed inset-0 flex flex-col items-center justify-center bg-void z-50 grid-bg">
      <div className="relative mb-10">
        {[0,1,2,3].map((i) => (
          <div key={i} className="absolute rounded-full border border-neon-cyan/10"
            style={{width:`${(i+1)*100}px`,height:`${(i+1)*100}px`,top:`${-(i*50)}px`,left:`${-(i*50)}px`,animation:`ping-neon ${1.8+i*0.5}s ease-out infinite`,animationDelay:`${i*0.4}s`}} />
        ))}
        <div className="w-24 h-24 rounded-full border border-neon-cyan/30 flex items-center justify-center relative">
          <div className="absolute inset-0 rounded-full border border-neon-cyan/10" style={{animation:"followRing 8s linear infinite"}}/>
          <div className="w-14 h-14 rounded-full border border-neon-cyan/60 flex items-center justify-center">
            <div className="w-4 h-4 rounded-full bg-neon-cyan" style={{boxShadow:"0 0 16px #00f5ff, 0 0 32px #00f5ff44"}}/>
          </div>
        </div>
      </div>
      <p className="font-mono text-2xl tracking-[0.5em] uppercase glow-cyan mb-3">WORLDVIEW</p>
      <p className="font-mono text-[10px] text-slate-500 tracking-[0.4em] mb-8">GLOBAL INTELLIGENCE PLATFORM · v7.0</p>
      <div className="flex flex-col items-center gap-2 mb-6">
        {steps.map((s, i) => (
          <div key={s} className="flex items-center gap-3">
            <div className="w-1.5 h-1.5 rounded-full flex-shrink-0" style={{background:i<=step?"#00f5ff":"#1e293b",boxShadow:i===step?"0 0 8px #00f5ff":"none",transition:"all 0.3s"}}/>
            <span className="text-[9px] font-mono tracking-widest" style={{color:i<step?"#334155":i===step?"#00f5ff":"#1e293b",transition:"color 0.3s"}}>{s}</span>
          </div>
        ))}
      </div>
      <div className="text-center space-y-1">
        <p className="text-[9px] font-mono text-slate-700">✈ Air Traffic · 🛰 Satellites · 🚢 Maritime · 🌡 Weather · 🔥 Wildfires</p>
        <p className="text-[9px] font-mono text-slate-700">📷 CCTV · 📡 GPS Jamming · ☀️ Space Weather · 🌍 Earthquakes · ⚡ Lightning · 🚨 Alerts</p>
      </div>
    </div>
  );
}

function WorldViewApp() {
  const globeRef = useRef<GlobeHandle>(null);
  const [isPaused, setIsPaused] = useState(false);
  const [isFollowing, setIsFollowing] = useState(false);
  const [isDayNight, setIsDayNight] = useState(true);
  const [toast, setToast] = useState<string | null>(null);
  const { selectedFlight, selectedSatellite, selectedVessel, selectedFire, selectedCamera, selectedWeather, selectedQuake, cameraPosition, layers } = useWorldView();
  const showISS = selectedSatellite?.name?.includes("ISS") || selectedSatellite?.name?.includes("ZARYA");

  const showToast = useCallback((msg: string) => {
    setToast(msg); setTimeout(() => setToast(null), 2200);
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const hash = window.location.hash;
    if (!hash) return;
    try {
      const m = hash.match(/view=([^&]+)/);
      if (m) {
        const [lat, lng, alt] = m[1].split(",").map(Number);
        if (!isNaN(lat) && !isNaN(lng) && !isNaN(alt))
          setTimeout(() => globeRef.current?.flyTo(lat, lng, alt), 2500);
      }
    } catch { }
  }, []);

  useEffect(() => {
    const t = setTimeout(() => {
      if (typeof window === "undefined") return;
      const active = Object.entries(layers).filter(([,v])=>v).map(([k])=>k).join(",");
      const hash = `#view=${cameraPosition.lat.toFixed(3)},${cameraPosition.lng.toFixed(3)},${Math.round(cameraPosition.alt)}&layers=${active}`;
      window.history.replaceState(null, "", hash);
    }, 1500);
    return () => clearTimeout(t);
  }, [cameraPosition, layers]);

  const handlePauseToggle = useCallback(() => {
    setIsPaused(p => { showToast(!p ? "⏸ Data feed paused" : "▶ Data feed resumed"); return !p; });
  }, [showToast]);
  const handleFollowSelected = useCallback(() => {
    globeRef.current?.followSelected();
    setIsFollowing(f => { showToast(!f ? "🎯 Following selected entity" : "✋ Follow mode off"); return !f; });
  }, [showToast]);
  const handleToggleDayNight = useCallback(() => {
    globeRef.current?.toggleDayNight();
    setIsDayNight(d => { showToast(!d ? "🌞 Real-time lighting on" : "🌙 Static lighting"); return !d; });
  }, [showToast]);
  const handleScreenshot = useCallback(async () => {
    showToast("📸 Capturing...");
    const dataUrl = await globeRef.current?.screenshot();
    if (dataUrl) {
      const a = document.createElement("a"); a.href = dataUrl;
      a.download = `worldview-${new Date().toISOString().replace(/[:.]/g,"-").slice(0,19)}.png`;
      a.click(); showToast("✅ Screenshot saved");
    } else showToast("❌ Screenshot failed");
  }, [showToast]);
  const handleResetView = useCallback(() => {
    globeRef.current?.resetView(); setIsFollowing(false); showToast("🌍 View reset");
  }, [showToast]);

  const handleTimelapseSpeed = useCallback((speed: number) => {
    globeRef.current?.setTimelapseSpeed(speed);
    showToast(speed === 1 ? "● Live mode" : `⚡ Timelapse ${speed >= 86400 ? "1 day/s" : speed >= 3600 ? "1 hr/s" : speed >= 60 ? "1 min/s" : speed + "×"}`);
  }, [showToast]);
  const handleFlyTo = useCallback((lat: number, lng: number, alt?: number) => {
    globeRef.current?.flyTo(lat, lng, alt);
  }, []);

  return (
    <main className="relative w-screen h-screen overflow-hidden bg-void">
      <Suspense fallback={<GlobeLoader />}>
        <GlobeViewer ref={globeRef} isPaused={isPaused} />
      </Suspense>

      <HUD isDayNight={isDayNight} isFollowing={isFollowing} />
      <LayerPanel />
      <SearchBar />
      <SpaceWeatherPanel />
      <AlertsPanel />

      {showISS ? <ISSPanel /> : selectedSatellite && <SatelliteInfoCard />}
      {selectedFlight && !selectedSatellite && !selectedVessel && !selectedFire && !selectedWeather && !selectedQuake && <FlightInfoCard onFlyTo={handleFlyTo} />}
      {selectedVessel && <VesselInfoCard onFlyTo={handleFlyTo} />}
      {selectedFire && <FireInfoCard />}
      {selectedWeather && <WeatherInfoCard />}
      {selectedQuake && <EarthquakeInfoCard />}
      {selectedCamera && <CameraModal />}

      <ControlBar
        isDayNight={isDayNight} isFollowing={isFollowing} isPaused={isPaused}
        onToggleDayNight={handleToggleDayNight} onFollowSelected={handleFollowSelected}
        onResetView={handleResetView} onScreenshot={handleScreenshot} onPauseToggle={handlePauseToggle}
      />
      <TimelapseControl onSetSpeed={handleTimelapseSpeed} />
      <ExportShare onScreenshot={handleScreenshot} />
      <IntelligencePanel />
      <StatusBar />
      <KeyboardShortcuts
        onFlyTo={handleFlyTo} onPauseToggle={handlePauseToggle} onFollowSelected={handleFollowSelected}
        onScreenshot={handleScreenshot} onResetView={handleResetView} onToggleDayNight={handleToggleDayNight}
        isPaused={isPaused}
      />

      {isFollowing && (
        <div className="fixed top-16 left-1/2 -translate-x-1/2 z-[60] pointer-events-none">
          <div className="flex items-center gap-2 px-4 py-1.5 rounded-full glass-panel"
            style={{border:"1px solid rgba(0,245,255,0.3)",boxShadow:"0 0 20px rgba(0,245,255,0.15)"}}>
            <div className="w-2 h-2 rounded-full bg-neon-cyan" style={{animation:"ping-neon 1s ease-out infinite",boxShadow:"0 0 6px #00f5ff"}}/>
            <span className="text-[9px] font-mono text-neon-cyan tracking-widest">TRACKING ENTITY · PRESS F TO RELEASE</span>
          </div>
        </div>
      )}

      {toast && (
        <div className="fixed bottom-20 left-1/2 -translate-x-1/2 z-[200] pointer-events-none" style={{animation:"toastSlide 0.2s cubic-bezier(0.16,1,0.3,1)"}}>
          <div className="glass-panel rounded-full px-5 py-2" style={{border:"1px solid rgba(0,245,255,0.2)",boxShadow:"0 8px 32px rgba(0,0,0,0.5)"}}>
            <span className="text-[10px] font-mono text-slate-200">{toast}</span>
          </div>
        </div>
      )}
    </main>
  );
}

export default function Home() {
  return <WorldViewProvider><WorldViewApp /></WorldViewProvider>;
}
