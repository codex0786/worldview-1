"use client";
import React, { createContext, useContext, useState, useCallback } from "react";
import type { SatellitePosition } from "./satelliteUtils";
import type { Vessel } from "./maritimeUtils";
import type { FireEvent } from "./fireUtils";
import type { Camera } from "./cameraUtils";
import type { WeatherStation } from "./weatherUtils";
import type { SpaceWeather } from "./spaceWeatherUtils";
import type { Earthquake } from "./earthquakeUtils";
import type { LightningStrike } from "./useLightningData";

export interface Flight {
  icao24: string; callsign: string | null; origin_country: string;
  longitude: number; latitude: number; baro_altitude: number | null;
  velocity: number | null; true_track: number | null; vertical_rate: number | null;
  squawk: string | null; on_ground: boolean;
}
export interface JammingZone { lat: number; lng: number; intensity: number; level: string; color: string; }
export interface GlobalAlert { id: string; type: string; title: string; lat: number; lng: number; severity: "green"|"orange"|"red"; description: string; url: string; time: number; color: string; affectedPop?: number; }
export interface ISSData {
  position: { lat: number; lng: number; alt: number; velocity: number };
  crew: { name: string; role: string; nationality: string; flag: string; daysInSpace: number; mission: string }[];
  nextPass: { risetime: number; duration: number; maxElevation: number } | null;
  telemetry: { cabinTemp: number; co2Level: number; o2Level: number; solarPower: number; batteryLevel: number; altitude: number; velocity: number; orbitsCompleted: number; daysInOrbit: number; };
  streamUrl: string;
}
export interface FlyToTarget { lat: number; lng: number; alt: number; }

export interface LayerConfig {
  airTraffic: boolean; satellites: boolean; maritime: boolean;
  weather: boolean; fires: boolean; cctv: boolean;
  jamming: boolean; spaceWeather: boolean;
  earthquakes: boolean; lightning: boolean; alerts: boolean;
}

export interface HoverTooltip { x: number; y: number; label: string; sublabel: string; icon: string; type: string; }

export interface WorldViewState {
  flights: Flight[]; setFlights: (f: Flight[]) => void;
  selectedFlight: Flight | null; setSelectedFlight: (f: Flight | null) => void;
  totalFlights: number; setTotalFlights: (n: number) => void;
  satellites: SatellitePosition[]; setSatellites: (s: SatellitePosition[]) => void;
  selectedSatellite: SatellitePosition | null; setSelectedSatellite: (s: SatellitePosition | null) => void;
  totalSatellites: number; setTotalSatellites: (n: number) => void;
  vessels: Vessel[]; setVessels: (v: Vessel[]) => void;
  selectedVessel: Vessel | null; setSelectedVessel: (v: Vessel | null) => void;
  totalVessels: number; setTotalVessels: (n: number) => void;
  fires: FireEvent[]; setFires: (f: FireEvent[]) => void;
  selectedFire: FireEvent | null; setSelectedFire: (f: FireEvent | null) => void;
  totalFires: number; setTotalFires: (n: number) => void;
  cameras: Camera[]; setCameras: (c: Camera[]) => void;
  selectedCamera: Camera | null; setSelectedCamera: (c: Camera | null) => void;
  totalCameras: number; setTotalCameras: (n: number) => void;
  weatherStations: WeatherStation[]; setWeatherStations: (w: WeatherStation[]) => void;
  selectedWeather: WeatherStation | null; setSelectedWeather: (w: WeatherStation | null) => void;
  totalWeather: number; setTotalWeather: (n: number) => void;
  jammingZones: JammingZone[]; setJammingZones: (j: JammingZone[]) => void;
  spaceWeather: SpaceWeather | null; setSpaceWeather: (s: SpaceWeather | null) => void;
  issData: ISSData | null; setISSData: (d: ISSData | null) => void;
  earthquakes: Earthquake[]; setEarthquakes: (e: Earthquake[]) => void;
  selectedQuake: Earthquake | null; setSelectedQuake: (q: Earthquake | null) => void;
  totalQuakes: number; setTotalQuakes: (n: number) => void;
  lightningStrikes: LightningStrike[]; setLightningStrikes: (l: LightningStrike[]) => void;
  globalAlerts: GlobalAlert[]; setGlobalAlerts: (a: GlobalAlert[]) => void;
  layers: LayerConfig; toggleLayer: (layer: keyof LayerConfig) => void;
  cameraFlyTo: FlyToTarget | null; setCameraFlyTo: (t: FlyToTarget | null) => void;
  isLoading: boolean; setIsLoading: (b: boolean) => void;
  cameraPosition: { lat: number; lng: number; alt: number };
  setCameraPosition: (pos: { lat: number; lng: number; alt: number }) => void;
  layerLastUpdate: Partial<Record<keyof LayerConfig, number>>;
  setLayerLastUpdate: (layer: keyof LayerConfig, ts: number) => void;
  layerErrors: Partial<Record<keyof LayerConfig, string>>;
  setLayerError: (layer: keyof LayerConfig, err: string | null) => void;
  hoverTooltip: HoverTooltip | null;
  setHoverTooltip: (t: HoverTooltip | null) => void;
  lastUpdate: Date | null; setLastUpdate: (d: Date) => void;
}

const Ctx = createContext<WorldViewState | null>(null);

export function WorldViewProvider({ children }: { children: React.ReactNode }) {
  const [flights, setFlights] = useState<Flight[]>([]);
  const [selectedFlight, setSelectedFlight] = useState<Flight | null>(null);
  const [totalFlights, setTotalFlights] = useState(0);
  const [satellites, setSatellites] = useState<SatellitePosition[]>([]);
  const [selectedSatellite, setSelectedSatellite] = useState<SatellitePosition | null>(null);
  const [totalSatellites, setTotalSatellites] = useState(0);
  const [vessels, setVessels] = useState<Vessel[]>([]);
  const [selectedVessel, setSelectedVessel] = useState<Vessel | null>(null);
  const [totalVessels, setTotalVessels] = useState(0);
  const [fires, setFires] = useState<FireEvent[]>([]);
  const [selectedFire, setSelectedFire] = useState<FireEvent | null>(null);
  const [totalFires, setTotalFires] = useState(0);
  const [cameras, setCameras] = useState<Camera[]>([]);
  const [selectedCamera, setSelectedCamera] = useState<Camera | null>(null);
  const [totalCameras, setTotalCameras] = useState(0);
  const [weatherStations, setWeatherStations] = useState<WeatherStation[]>([]);
  const [selectedWeather, setSelectedWeather] = useState<WeatherStation | null>(null);
  const [totalWeather, setTotalWeather] = useState(0);
  const [jammingZones, setJammingZones] = useState<JammingZone[]>([]);
  const [spaceWeather, setSpaceWeather] = useState<SpaceWeather | null>(null);
  const [issData, setISSData] = useState<ISSData | null>(null);
  const [earthquakes, setEarthquakes] = useState<Earthquake[]>([]);
  const [selectedQuake, setSelectedQuake] = useState<Earthquake | null>(null);
  const [totalQuakes, setTotalQuakes] = useState(0);
  const [lightningStrikes, setLightningStrikes] = useState<LightningStrike[]>([]);
  const [globalAlerts, setGlobalAlerts] = useState<GlobalAlert[]>([]);
  const [layers, setLayers] = useState<LayerConfig>({
    airTraffic: true, satellites: false, maritime: false,
    weather: false, fires: false, cctv: false,
    jamming: false, spaceWeather: false,
    earthquakes: false, lightning: false, alerts: false,
  });
  const [cameraFlyTo, setCameraFlyTo] = useState<FlyToTarget | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [cameraPosition, setCameraPosition] = useState({ lat: 20, lng: 0, alt: 20000000 });
  const [layerLastUpdate, setLayerLastUpdateState] = useState<Partial<Record<keyof LayerConfig, number>>>({});
  const [layerErrors, setLayerErrorsState] = useState<Partial<Record<keyof LayerConfig, string>>>({});
  const [hoverTooltip, setHoverTooltip] = useState<HoverTooltip | null>(null);
  const [lastUpdate, setLastUpdate] = useState<Date | null>(null);
  const toggleLayer = useCallback((layer: keyof LayerConfig) => setLayers((p) => ({ ...p, [layer]: !p[layer] })), []);
  const setLayerLastUpdate = useCallback((layer: keyof LayerConfig, ts: number) => setLayerLastUpdateState(p => ({ ...p, [layer]: ts })), []);
  const setLayerError = useCallback((layer: keyof LayerConfig, err: string | null) => setLayerErrorsState(p => { const n = { ...p }; if (err === null) delete n[layer]; else n[layer] = err; return n; }), []);

  return (
    <Ctx.Provider value={{
      flights, setFlights, selectedFlight, setSelectedFlight, totalFlights, setTotalFlights,
      satellites, setSatellites, selectedSatellite, setSelectedSatellite, totalSatellites, setTotalSatellites,
      vessels, setVessels, selectedVessel, setSelectedVessel, totalVessels, setTotalVessels,
      fires, setFires, selectedFire, setSelectedFire, totalFires, setTotalFires,
      cameras, setCameras, selectedCamera, setSelectedCamera, totalCameras, setTotalCameras,
      weatherStations, setWeatherStations, selectedWeather, setSelectedWeather, totalWeather, setTotalWeather,
      jammingZones, setJammingZones, spaceWeather, setSpaceWeather, issData, setISSData,
      earthquakes, setEarthquakes, selectedQuake, setSelectedQuake, totalQuakes, setTotalQuakes,
      lightningStrikes, setLightningStrikes, globalAlerts, setGlobalAlerts,
      layers, toggleLayer, cameraFlyTo, setCameraFlyTo,
      isLoading, setIsLoading, cameraPosition, setCameraPosition,
      layerLastUpdate, setLayerLastUpdate, layerErrors, setLayerError,
      hoverTooltip, setHoverTooltip, lastUpdate, setLastUpdate,
    }}>
      {children}
    </Ctx.Provider>
  );
}

export function useWorldView() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useWorldView must be within WorldViewProvider");
  return ctx;
}
