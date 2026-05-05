"use client";
import { useEffect, useRef, forwardRef, useImperativeHandle } from "react";
import { useWorldView } from "@/lib/WorldViewContext";
import { useFlightData }       from "@/lib/useFlightData";
import { useSatelliteData }    from "@/lib/useSatelliteData";
import { useMaritimeData }     from "@/lib/useMaritimeData";
import { useFireData }         from "@/lib/useFireData";
import { useCameraData }       from "@/lib/useCameraData";
import { useWeatherData }      from "@/lib/useWeatherData";
import { useSpaceWeatherData } from "@/lib/useSpaceWeatherData";
import { useJammingData }      from "@/lib/useJammingData";
import { useISSData }          from "@/lib/useISSData";
import { altitudeColor, trackToHeading } from "@/lib/flightUtils";
import { createSatIcon, satIconSize, computeGroundTrack } from "@/lib/satelliteUtils";
import { createShipIcon }      from "@/lib/maritimeUtils";
import { createFireIcon, firePixelSize } from "@/lib/fireUtils";
import { createCameraIcon, CAMERA_TYPE_COLORS } from "@/lib/cameraUtils";
import { createWeatherIcon, createStormIcon } from "@/lib/weatherUtils";
import { createJammingIcon, createAuroraIcon } from "@/lib/spaceWeatherUtils";
import type { SatellitePosition } from "@/lib/satelliteUtils";

declare global {
  interface Window { Cesium: any; satellite: any; CESIUM_BASE_URL: string; __cesiumViewer: any; }
}

export interface GlobeHandle {
  flyTo: (lat: number, lng: number, alt?: number) => void;
  screenshot: () => Promise<string | null>;
  toggleDayNight: () => void;
  followSelected: () => void;
  resetView: () => void;
  setTimelapseSpeed: (speed: number) => void;
}

const TOKEN = process.env.NEXT_PUBLIC_CESIUM_ION_TOKEN ||
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJqdGkiOiJlNmQ1OGY5ZC05MzAzLTQ5MDYtYjE5OS04NTgwZTcxNzNlMGIiLCJpZCI6MjU5LCJpYXQiOjE1MjgwNTYzNjl9.LtjKVDMxaLFd2VQs4cYKFZ97EVTPF-JyMKKx1FkP1Z4";

const flightTrails = new Map<string, { positions: any[]; entity: any }>();
const vesselTrails = new Map<string, { positions: any[]; entity: any }>();
const satOrbits    = new Map<string, any[]>();
const groundTrackEntities: any[] = [];
const MAX_TRAIL = 18;

const GlobeViewer = forwardRef<GlobeHandle, { isPaused?: boolean }>(({ isPaused = false }, ref) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const viewerRef    = useRef<any>(null);
  const isInit       = useRef(false);
  const dayNightRef  = useRef(true);
  const followRef    = useRef<any>(null);
  const clockRef     = useRef<any>(null);
  const imgRef       = useRef<{ sat: any; night: any; clouds: any; labels: any }>({ sat: null, night: null, clouds: null, labels: null });

  const eRefs = {
    flights: useRef<Map<string,any>>(new Map()),
    sats:    useRef<Map<string,any>>(new Map()),
    vessels: useRef<Map<string,any>>(new Map()),
    fires:   useRef<Map<string,any>>(new Map()),
    cameras: useRef<Map<string,any>>(new Map()),
    weather: useRef<Map<string,any>>(new Map()),
    jamming: useRef<Map<string,any>>(new Map()),
    aurora:  useRef<any[]>([]),
    goes:    useRef<any>(null),
  };

  const {
    flights, layers, selectedFlight, setSelectedFlight,
    satellites, selectedSatellite, setSelectedSatellite,
    vessels, setSelectedVessel, fires, setSelectedFire,
    cameras, setSelectedCamera, weatherStations, setSelectedWeather,
    jammingZones, spaceWeather, setCameraPosition, setIsLoading,
    setHoverTooltip,
  } = useWorldView();

  useFlightData(); useSatelliteData(); useMaritimeData();
  useFireData(); useCameraData(); useWeatherData();
  useSpaceWeatherData(); useJammingData(); useISSData();

  useEffect(() => {
    const v = viewerRef.current; if (!v) return;
    v.clock.shouldAnimate = !isPaused && dayNightRef.current;
  }, [isPaused]);

  useImperativeHandle(ref, () => ({
    flyTo: (lat, lng, alt = 1_500_000) => {
      const v = viewerRef.current; if (!v || !window.Cesium) return;
      v.camera.flyTo({ destination: window.Cesium.Cartesian3.fromDegrees(lng, lat, alt), orientation: { heading: 0, pitch: window.Cesium.Math.toRadians(-45), roll: 0 }, duration: 2.0, easingFunction: window.Cesium.EasingFunction.CUBIC_IN_OUT });
    },
    screenshot: async () => {
      const v = viewerRef.current; if (!v) return null;
      return new Promise(resolve => { v.scene.postRender.addEventListener(function cap() { v.scene.postRender.removeEventListener(cap); try { resolve(v.scene.canvas.toDataURL("image/png")); } catch { resolve(null); } }); v.scene.requestRender(); });
    },
    toggleDayNight: () => {
      const v = viewerRef.current; if (!v || !window.Cesium) return;
      dayNightRef.current = !dayNightRef.current;
      v.scene.globe.enableLighting = dayNightRef.current;
      if (dayNightRef.current) { v.clock.currentTime = window.Cesium.JulianDate.fromDate(new Date()); v.clock.shouldAnimate = true; }
      else v.clock.shouldAnimate = false;
    },
    followSelected: () => {
      const v = viewerRef.current; if (!v || !window.Cesium) return;
      if (followRef.current) { clearInterval(followRef.current); followRef.current = null; return; }
      followRef.current = setInterval(() => {
        const C = window.Cesium; let lat: number|null=null, lng: number|null=null, alt=800_000;
        if (selectedFlight) { lat=selectedFlight.latitude; lng=selectedFlight.longitude; alt=400_000; }
        else if (selectedSatellite) { lat=selectedSatellite.lat; lng=selectedSatellite.lng; alt=selectedSatellite.alt*1000+500_000; }
        if (lat!==null && lng!==null) v.camera.setView({ destination: C.Cartesian3.fromDegrees(lng!, lat, alt), orientation: { heading:0, pitch:C.Math.toRadians(-38), roll:0 } });
      }, 1500);
    },
    resetView: () => {
      const v = viewerRef.current; if (!v || !window.Cesium) return;
      if (followRef.current) { clearInterval(followRef.current); followRef.current = null; }
      v.camera.flyTo({ destination: window.Cesium.Cartesian3.fromDegrees(0, 20, 22_000_000), orientation: { heading:0, pitch:window.Cesium.Math.toRadians(-90), roll:0 }, duration: 2.5 });
    },
    setTimelapseSpeed: (speed: number) => {
      const v = viewerRef.current; if (!v) return;
      v.clock.multiplier = speed;
      v.clock.shouldAnimate = speed !== 0;
      if (imgRef.current.night) imgRef.current.night.alpha = speed > 100 ? 0.65 : 0.0;
    },
  }));

  // ── Init ───────────────────────────────────────────────────────────────────
  useEffect(() => {
    if (isInit.current || !containerRef.current) return;
    const boot = async () => {
      if (!window.Cesium) { setTimeout(boot, 200); return; }
      isInit.current = true;
      const C = window.Cesium;
      window.CESIUM_BASE_URL = "https://cesium.com/downloads/cesiumjs/releases/1.116/Build/Cesium/";
      C.Ion.defaultAccessToken = TOKEN;
      try {
        const viewer = new C.Viewer(containerRef.current, {
          baseLayerPicker: false, geocoder: false, homeButton: false, sceneModePicker: false,
          navigationHelpButton: false, animation: false, timeline: false, fullscreenButton: false,
          infoBox: false, selectionIndicator: false,
          terrainProvider: C.createWorldTerrain
            ? C.createWorldTerrain({ requestWaterMask: true, requestVertexNormals: true })
            : new C.EllipsoidTerrainProvider(),
        });
        viewerRef.current = viewer; window.__cesiumViewer = viewer;

        // Globe settings
        viewer.scene.globe.enableLighting = true;
        viewer.scene.globe.dynamicAtmosphereLighting = true;
        viewer.scene.globe.dynamicAtmosphereLightingFromSun = true;
        viewer.scene.globe.showGroundAtmosphere = true;
        viewer.scene.globe.depthTestAgainstTerrain = false;
        viewer.scene.globe.atmosphereLightIntensity = 12;
        viewer.scene.skyAtmosphere.hueShift = -0.97;
        viewer.scene.skyAtmosphere.saturationShift = 0.25;
        viewer.scene.skyAtmosphere.brightnessShift = -0.5;
        viewer.scene.fog.enabled = true;
        viewer.scene.fog.density = 0.000015;
        if (viewer.scene.msaaSamples !== undefined) viewer.scene.msaaSamples = 4;

        // Clock
        viewer.clock.currentTime = C.JulianDate.fromDate(new Date());
        viewer.clock.shouldAnimate = true;
        viewer.clock.multiplier = 1;
        clockRef.current = setInterval(() => {
          if (viewer && !viewer.isDestroyed() && dayNightRef.current && viewer.clock.multiplier === 1)
            viewer.clock.currentTime = C.JulianDate.fromDate(new Date());
        }, 1000);

        // ── Imagery stack ─────────────────────────────────────────────────
        viewer.imageryLayers.removeAll();

        // 1. ESRI World Imagery — satellite base
        const satLayer = viewer.imageryLayers.addImageryProvider(
          new C.UrlTemplateImageryProvider({
            url: "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",
            credit: "© Esri · Maxar · Earthstar Geographics",
            maximumLevel: 19,
          })
        );
        satLayer.brightness = 1.05;
        satLayer.contrast   = 1.08;
        imgRef.current.sat  = satLayer;

        // 2. Night lights
        let nightLayer: any = null;
        try {
          const nightProvider = await C.IonImageryProvider.fromAssetId(3);
          nightLayer = viewer.imageryLayers.addImageryProvider(nightProvider);
          nightLayer.alpha = 0.0;
          nightLayer.brightness = 2.5;
        } catch(e) { console.warn("Night lights unavailable:", e); }
        imgRef.current.night = nightLayer;

        // 3. CONTINENT + COUNTRY labels — visible from space (zoom 0-5)
        //    ESRI World Reference Overlay: clean white labels on transparent bg
        const continentLabels = viewer.imageryLayers.addImageryProvider(
          new C.UrlTemplateImageryProvider({
            url: "https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Reference_Overlay/MapServer/tile/{z}/{y}/{x}",
            credit: "© Esri",
            minimumLevel: 0,
            maximumLevel: 8,
          })
        );
        continentLabels.alpha = 0.0;
        imgRef.current.clouds = continentLabels; // reuse clouds slot

        // 4. CITY + REGION labels — visible when zoomed into country/city (zoom 5+)
        //    CartoDB light_only_labels: crisp white text, borders, roads
        const cityLabels = viewer.imageryLayers.addImageryProvider(
          new C.UrlTemplateImageryProvider({
            url: "https://basemaps.cartocdn.com/light_only_labels/{z}/{x}/{y}.png",
            credit: "© CartoDB © OpenStreetMap",
            minimumLevel: 3,
            maximumLevel: 18,
          })
        );
        cityLabels.alpha = 0.0;
        imgRef.current.labels = cityLabels;

        // ── Dynamic label opacity based on camera altitude ─────────────
        // Continent/country labels: visible from very high (space → 3000km)
        // City/region labels: visible when zoomed in below 3000km
        viewer.camera.changed.addEventListener(() => {
          const pos  = viewer.camera.positionCartographic;
          const altM = Math.round(pos.height);
          setCameraPosition({ lat: C.Math.toDegrees(pos.latitude), lng: C.Math.toDegrees(pos.longitude), alt: altM });

          // Continent labels: full opacity from 22M down to 3M, then fade out
          if (imgRef.current.clouds) {
            if      (altM > 22_000_000) imgRef.current.clouds.alpha = 0.0;
            else if (altM > 8_000_000)  imgRef.current.clouds.alpha = 0.75;
            else if (altM > 3_000_000)  imgRef.current.clouds.alpha = 0.65;
            else                        imgRef.current.clouds.alpha = 0.0; // city labels take over
          }

          // City/region labels: fade in below 3000km, full strength below 500km
          if (imgRef.current.labels) {
            if      (altM > 3_000_000)  imgRef.current.labels.alpha = 0.0;
            else if (altM > 1_000_000)  imgRef.current.labels.alpha = Math.min(0.85, (3_000_000 - altM) / 2_000_000 * 0.85);
            else if (altM > 200_000)    imgRef.current.labels.alpha = 0.90;
            else                        imgRef.current.labels.alpha = 1.0;
          }
        });

        // Initial camera
        viewer.camera.setView({ destination: C.Cartesian3.fromDegrees(0, 20, 22_000_000), orientation: { heading:0, pitch:C.Math.toRadians(-90), roll:0 } });

        // ── Click handler ────────────────────────────────────────────────
        const h = new C.ScreenSpaceEventHandler(viewer.scene.canvas);
        h.setInputAction((click: any) => {
          const picked = viewer.scene.pick(click.position);
          [setSelectedFlight, setSelectedSatellite, setSelectedVessel, setSelectedFire, setSelectedCamera, setSelectedWeather].forEach((fn:any) => fn(null));
          clearGroundTrack(viewer);
          if (!picked?.id?.properties) return;
          const p = picked.id.properties; const type = p.entityType?.getValue();
          if (type==="flight") setSelectedFlight({ icao24:p.icao24?.getValue()||"", callsign:p.callsign?.getValue()||null, origin_country:p.origin_country?.getValue()||"", longitude:p.longitude?.getValue()||0, latitude:p.latitude?.getValue()||0, baro_altitude:p.baro_altitude?.getValue()||null, velocity:p.velocity?.getValue()||null, true_track:p.true_track?.getValue()||null, vertical_rate:p.vertical_rate?.getValue()||null, squawk:p.squawk?.getValue()||null, on_ground:p.on_ground?.getValue()||false });
          else if (type==="satellite") { const s: SatellitePosition={name:p.name?.getValue()||"",lat:p.lat?.getValue()||0,lng:p.lng?.getValue()||0,alt:p.alt?.getValue()||0,velocity:7.8,color:p.color?.getValue()||"#00f5ff",type:p.satType?.getValue()||"active",group:p.group?.getValue()||"",tle1:p.tle1?.getValue()||"",tle2:p.tle2?.getValue()||""}; setSelectedSatellite(s); drawGroundTrack(viewer,C,s); }
          else if (type==="vessel") setSelectedVessel({ mmsi:p.mmsi?.getValue()||"", name:p.name?.getValue()||null, lat:p.lat?.getValue()||0, lng:p.lng?.getValue()||0, speed:p.speed?.getValue()||null, course:p.course?.getValue()||null, heading:p.heading?.getValue()||null, shipType:p.shipType?.getValue()||null, shipTypeLabel:p.shipTypeLabel?.getValue()||"Unknown", status:p.status?.getValue()||"Unknown", flag:p.flag?.getValue()||null, length:p.length?.getValue()||null, destination:p.destination?.getValue()||null, draught:p.draught?.getValue()||null, color:p.color?.getValue()||"#ffb800" });
          else if (type==="fire") setSelectedFire({ lat:p.lat?.getValue()||0, lng:p.lng?.getValue()||0, brightness:p.brightness?.getValue()||300, frp:p.frp?.getValue()||0, confidence:p.confidence?.getValue()||"nominal", satellite:p.satellite?.getValue()||"MODIS", acqDate:p.acqDate?.getValue()||"", acqTime:p.acqTime?.getValue()||"", intensity:p.intensity?.getValue()||"low", color:p.color?.getValue()||"#ffb800" });
          else if (type==="camera") setSelectedCamera({ id:p.id?.getValue()||"", name:p.name?.getValue()||"", lat:p.lat?.getValue()||0, lng:p.lng?.getValue()||0, city:p.city?.getValue()||"", country:p.country?.getValue()||"", type:p.camType?.getValue()||"city", streamUrl:p.streamUrl?.getValue()||"", embedType:p.embedType?.getValue()||"iframe", isLive:true, timezone:p.timezone?.getValue()||"UTC" });
          else if (type==="weather") setSelectedWeather({ id:p.id?.getValue()||"", name:p.name?.getValue()||"", lat:p.lat?.getValue()||0, lng:p.lng?.getValue()||0, temp:p.temp?.getValue()||0, feelsLike:p.feelsLike?.getValue()||0, humidity:p.humidity?.getValue()||0, pressure:p.pressure?.getValue()||1013, windSpeed:p.windSpeed?.getValue()||0, windDir:p.windDir?.getValue()||0, condition:p.condition?.getValue()||"", conditionCode:p.conditionCode?.getValue()||800, visibility:p.visibility?.getValue()||10000, cloudCover:p.cloudCover?.getValue()||0, type:p.stationType?.getValue()||"normal", severity:p.severity?.getValue()||"low", icon:p.icon?.getValue()||"🌡", color:p.color?.getValue()||"#60a5fa" });
        }, C.ScreenSpaceEventType.LEFT_CLICK);

        // ── Hover handler ────────────────────────────────────────────────
        h.setInputAction((move: any) => {
          const picked = viewer.scene.pick(move.endPosition);
          if (!picked?.id?.properties) { setHoverTooltip(null); viewer.scene.canvas.style.cursor="default"; return; }
          const p = picked.id.properties; const type = p.entityType?.getValue();
          if (!type) { setHoverTooltip(null); return; }
          viewer.scene.canvas.style.cursor = "pointer";
          const ICONS: Record<string,string> = { flight:"✈", satellite:"🛰", vessel:"🚢", fire:"🔥", camera:"📷", weather:"🌡" };
          let label="", sublabel="";
          if      (type==="flight")    { label=p.callsign?.getValue()?.trim()||p.icao24?.getValue()||"Flight"; sublabel=`${p.origin_country?.getValue()||""} · ${p.baro_altitude?.getValue()?Math.round(p.baro_altitude.getValue())+"m":"ground"}`; }
          else if (type==="satellite") { label=p.name?.getValue()||"Satellite"; sublabel=`${p.group?.getValue()||""} · ${Math.round(p.alt?.getValue()||0)}km`; }
          else if (type==="vessel")    { label=p.name?.getValue()||p.mmsi?.getValue()||"Vessel"; sublabel=`${p.shipTypeLabel?.getValue()||"Ship"}`; }
          else if (type==="fire")      { label=`Fire · ${p.intensity?.getValue()||""}`.trim(); sublabel=`FRP ${Math.round(p.frp?.getValue()||0)} MW`; }
          else if (type==="camera")    { label=p.name?.getValue()||"Camera"; sublabel=`${p.city?.getValue()||""}`; }
          else if (type==="weather")   { label=p.name?.getValue()||"Station"; sublabel=`${Math.round(p.temp?.getValue()||0)}°C`; }
          else { setHoverTooltip(null); return; }
          setHoverTooltip({ x:move.endPosition.x, y:move.endPosition.y, label, sublabel, icon:ICONS[type]||"•", type });
        }, C.ScreenSpaceEventType.MOUSE_MOVE);

        setTimeout(() => setIsLoading(false), 2200);
        console.log("✅ WorldView v7 — Cesium Ion 3830186 imagery + trails + timelapse");
      } catch(err) { console.error("Cesium init error:", err); setIsLoading(false); }
    };
    boot();
    return () => {
      if (clockRef.current) clearInterval(clockRef.current);
      if (followRef.current) clearInterval(followRef.current);
      flightTrails.clear(); vesselTrails.clear(); satOrbits.clear();
      if (viewerRef.current && !viewerRef.current.isDestroyed()) { viewerRef.current.destroy(); viewerRef.current=null; window.__cesiumViewer=null; }
    };
  }, []); // eslint-disable-line

  // ── ✈ FLIGHTS + PREDICTED TRAJECTORY + HISTORY TRAIL ────────────────────
  useEffect(() => {
    const v=viewerRef.current; if(!v||!window.Cesium) return; const C=window.Cesium;
    if(!layers.airTraffic) {
      eRefs.flights.current.forEach(e=>v.entities.remove(e)); eRefs.flights.current.clear();
      flightTrails.forEach(t=>{
        if(t.entity) v.entities.remove(t.entity);
        if((t as any).predEntity) v.entities.remove((t as any).predEntity);
      });
      flightTrails.clear(); return;
    }
    const altM=v.camera.positionCartographic.height;
    const maxF=altM>10_000_000?400:altM>5_000_000?1500:5000;
    const vis=flights.slice(0,maxF);
    const ids=new Set(vis.map(f=>f.icao24));

    // Remove stale entities
    eRefs.flights.current.forEach((e,id)=>{
      if(!ids.has(id)){
        v.entities.remove(e); eRefs.flights.current.delete(id);
        const t=flightTrails.get(id) as any;
        if(t?.entity) v.entities.remove(t.entity);
        if(t?.predEntity) v.entities.remove(t.predEntity);
        flightTrails.delete(id);
      }
    });

    vis.forEach(f=>{
      if(!f.longitude||!f.latitude) return;
      const alt=Math.max(f.baro_altitude||1000, 500);
      const track=f.true_track||0;
      const speed=f.velocity||250; // m/s fallback

      // ── Color: neon scheme, always visible against globe ──────────────
      const col=flightColor(alt, f.vertical_rate);
      const cc=C.Color.fromCssColorString(col);
      const hdg=C.Math.toRadians(trackToHeading(track));
      const pos=C.Cartesian3.fromDegrees(f.longitude, f.latitude, alt);
      const isSel=selectedFlight?.icao24===f.icao24;
      const isEmergency=["7700","7600","7500"].includes(f.squawk||"");

      // Scale: zoom-adaptive, always legible
      const sc=isSel?0.12:altM>8_000_000?0.040:0.065;

      // ── Plane icon ────────────────────────────────────────────────────
      if(eRefs.flights.current.has(f.icao24)){
        const e=eRefs.flights.current.get(f.icao24);
        e.position=new C.ConstantPositionProperty(pos);
        if(e.billboard){
          e.billboard.rotation=new C.ConstantProperty(-hdg);
          e.billboard.color=new C.ConstantProperty(isEmergency?C.Color.RED:isSel?C.Color.YELLOW:cc);
          e.billboard.scale=new C.ConstantProperty(sc);
        }
        if(e.label) e.label.show=new C.ConstantProperty(altM<4_000_000);
      } else {
        const icon=isEmergency?createEmergencyPlaneIcon():createPlaneIcon(col);
        const e=v.entities.add({
          id:f.icao24, position:pos,
          properties:{entityType:"flight",icao24:f.icao24,callsign:f.callsign,
            origin_country:f.origin_country,longitude:f.longitude,latitude:f.latitude,
            baro_altitude:f.baro_altitude,velocity:f.velocity,true_track:f.true_track,
            vertical_rate:f.vertical_rate,squawk:f.squawk,on_ground:f.on_ground},
          billboard:{
            image:icon, rotation:-hdg, alignedAxis:C.Cartesian3.UNIT_Z,
            scale:sc,
            color:isEmergency?C.Color.RED:cc,
            verticalOrigin:C.VerticalOrigin.CENTER, horizontalOrigin:C.HorizontalOrigin.CENTER,
            disableDepthTestDistance:Number.POSITIVE_INFINITY,
            eyeOffset:new C.Cartesian3(0,0,-5000),
          },
          label:f.callsign?.trim()?{
            text:f.callsign.trim(),
            font:"bold 11px monospace",
            fillColor:C.Color.WHITE,
            outlineColor:C.Color.BLACK,
            outlineWidth:3,
            style:C.LabelStyle.FILL_AND_OUTLINE,
            pixelOffset:new C.Cartesian2(0,-24),
            distanceDisplayCondition:new C.DistanceDisplayCondition(0,4_000_000),
            disableDepthTestDistance:Number.POSITIVE_INFINITY,
            backgroundColor:C.Color.fromCssColorString("#000000aa"),
            showBackground:true,
            backgroundPadding:new C.Cartesian2(5,3),
          }:undefined,
        });
        eRefs.flights.current.set(f.icao24, e);
      }

      if(f.on_ground) return;

      const trailData=(flightTrails.get(f.icao24)||{positions:[],entity:null,predEntity:null}) as any;

      // ── History trail (past positions) ───────────────────────────────
      trailData.positions.push(pos);
      if(trailData.positions.length>MAX_TRAIL) trailData.positions.shift();
      if(trailData.positions.length>=2){
        if(trailData.entity) v.entities.remove(trailData.entity);
        trailData.entity=v.entities.add({
          id:`trail_${f.icao24}`,
          polyline:{
            positions:trailData.positions,
            width:isSel?3.0:1.8,
            material:new C.ColorMaterialProperty(
              C.Color.fromCssColorString(col).withAlpha(isSel?0.85:0.55)
            ),
            arcType:C.ArcType.NONE,
            clampToGround:false,
          }
        });
      }

      // ── Predicted trajectory (ahead of plane based on heading+speed) ─
      // Project 3 minutes forward in 4 steps — gives a clear direction line
      if(trailData.predEntity) v.entities.remove(trailData.predEntity);
      const predSecs=isSel?300:180; // 5 min selected, 3 min others
      const predSteps=6;
      const predPositions:any[]=[pos];
      const RAD=Math.PI/180;
      const R=6371000; // Earth radius m
      let lat=f.latitude, lng=f.longitude;
      for(let i=1;i<=predSteps;i++){
        const dt=(predSecs/predSteps)*i;
        const dist=speed*dt;
        const bearing=(track)*RAD;
        const angDist=dist/R;
        const lat1=lat*RAD, lng1=lng*RAD;
        const lat2=Math.asin(Math.sin(lat1)*Math.cos(angDist)+Math.cos(lat1)*Math.sin(angDist)*Math.cos(bearing));
        const lng2=lng1+Math.atan2(Math.sin(bearing)*Math.sin(angDist)*Math.cos(lat1),Math.cos(angDist)-Math.sin(lat1)*Math.sin(lat2));
        const stepAlt=alt+((f.vertical_rate||0)*(predSecs/predSteps)*i);
        predPositions.push(C.Cartesian3.fromDegrees(lng2/RAD, lat2/RAD, Math.max(stepAlt,500)));
      }
      trailData.predEntity=v.entities.add({
        id:`pred_${f.icao24}`,
        polyline:{
          positions:predPositions,
          width:isSel?2.5:1.2,
          material:new C.PolylineDashMaterialProperty({
            color:C.Color.fromCssColorString(col).withAlpha(isSel?0.9:0.45),
            dashLength:isSel?20:14,
            dashPattern:255,
          }),
          arcType:C.ArcType.NONE,
          clampToGround:false,
        }
      });

      flightTrails.set(f.icao24, trailData);
    });
  },[flights,layers.airTraffic,selectedFlight]); // eslint-disable-line

  // ── 🛰 SATELLITES ─────────────────────────────────────────────────────────
  useEffect(()=>{
    const v=viewerRef.current;if(!v||!window.Cesium)return;const C=window.Cesium;
    if(!layers.satellites){eRefs.sats.current.forEach(e=>v.entities.remove(e));eRefs.sats.current.clear();satOrbits.forEach(lines=>lines.forEach(e=>v.entities.remove(e)));satOrbits.clear();return;}
    const ids=new Set(satellites.map(s=>`sat_${s.name}`));
    eRefs.sats.current.forEach((e,id)=>{if(!ids.has(id)){v.entities.remove(e);eRefs.sats.current.delete(id);const o=satOrbits.get(id);if(o){o.forEach((e2:any)=>v.entities.remove(e2));satOrbits.delete(id);}}});
    satellites.forEach(sat=>{
      const id=`sat_${sat.name}`;const pos=C.Cartesian3.fromDegrees(sat.lng,sat.lat,sat.alt*1000);const cc=C.Color.fromCssColorString(sat.color);const isSel=selectedSatellite?.name===sat.name;
      if(eRefs.sats.current.has(id)){const e=eRefs.sats.current.get(id);e.position=new C.ConstantPositionProperty(pos);if(e.billboard){e.billboard.scale=new C.ConstantProperty(isSel?1.8:1.0);e.billboard.color=new C.ConstantProperty(isSel?C.Color.WHITE:cc);}}
      else{const e=v.entities.add({id,position:pos,properties:{entityType:"satellite",name:sat.name,lat:sat.lat,lng:sat.lng,alt:sat.alt,color:sat.color,satType:sat.type,group:sat.group,tle1:sat.tle1,tle2:sat.tle2},billboard:{image:createSatIcon(sat.color,sat.type,satIconSize(sat.type)),scale:1.0,color:cc,verticalOrigin:C.VerticalOrigin.CENTER,horizontalOrigin:C.HorizontalOrigin.CENTER,disableDepthTestDistance:Number.POSITIVE_INFINITY},label:sat.type==="station"?{text:sat.name,font:"11px monospace",fillColor:C.Color.WHITE,outlineColor:C.Color.BLACK,outlineWidth:2,style:C.LabelStyle.FILL_AND_OUTLINE,pixelOffset:new C.Cartesian2(0,-22),distanceDisplayCondition:new C.DistanceDisplayCondition(0,20_000_000),disableDepthTestDistance:Number.POSITIVE_INFINITY}:undefined});eRefs.sats.current.set(id,e);}
      if((isSel||sat.alt<2000)&&!satOrbits.has(id)&&sat.tle1&&sat.tle2){satOrbits.set(id,drawOrbitArc(v,C,sat,isSel?95:30));}
    });
  },[satellites,layers.satellites,selectedSatellite]); // eslint-disable-line

  // ── 🚢 VESSELS ────────────────────────────────────────────────────────────
  useEffect(()=>{
    const v=viewerRef.current;if(!v||!window.Cesium)return;const C=window.Cesium;
    if(!layers.maritime){eRefs.vessels.current.forEach(e=>v.entities.remove(e));eRefs.vessels.current.clear();vesselTrails.forEach(t=>{if(t.entity)v.entities.remove(t.entity);});vesselTrails.clear();return;}
    const ids=new Set(vessels.map(x=>`vessel_${x.mmsi}`));
    eRefs.vessels.current.forEach((e,id)=>{if(!ids.has(id)){v.entities.remove(e);eRefs.vessels.current.delete(id);const t=vesselTrails.get(id);if(t?.entity)v.entities.remove(t.entity);vesselTrails.delete(id);}});
    vessels.forEach(vsl=>{
      const id=`vessel_${vsl.mmsi}`;const pos=C.Cartesian3.fromDegrees(vsl.lng,vsl.lat,5);const cc=C.Color.fromCssColorString(vsl.color);
      if(!eRefs.vessels.current.has(id)){const e=v.entities.add({id,position:pos,properties:{entityType:"vessel",mmsi:vsl.mmsi,name:vsl.name,lat:vsl.lat,lng:vsl.lng,speed:vsl.speed,course:vsl.course,heading:vsl.heading,shipType:vsl.shipType,shipTypeLabel:vsl.shipTypeLabel,status:vsl.status,flag:vsl.flag,length:vsl.length,destination:vsl.destination,draught:vsl.draught,color:vsl.color},billboard:{image:createShipIcon(vsl.color,vsl.heading||0),scale:1.0,color:cc,verticalOrigin:C.VerticalOrigin.CENTER,horizontalOrigin:C.HorizontalOrigin.CENTER,disableDepthTestDistance:Number.POSITIVE_INFINITY}});eRefs.vessels.current.set(id,e);}
      else{const e=eRefs.vessels.current.get(id);e.position=new C.ConstantPositionProperty(pos);}
      if(vsl.speed&&vsl.speed>0.5){const trail=vesselTrails.get(id)||{positions:[],entity:null};trail.positions.push(pos);if(trail.positions.length>10)trail.positions.shift();if(trail.positions.length>=2){if(trail.entity)v.entities.remove(trail.entity);trail.entity=v.entities.add({id:`wake_${vsl.mmsi}`,polyline:{positions:trail.positions,width:1.5,material:new C.ColorMaterialProperty(C.Color.fromCssColorString(vsl.color).withAlpha(0.28)),arcType:C.ArcType.NONE}});}vesselTrails.set(id,trail);}
    });
  },[vessels,layers.maritime]); // eslint-disable-line

  // ── 🔥 FIRES ──────────────────────────────────────────────────────────────
  useEffect(()=>{const v=viewerRef.current;if(!v||!window.Cesium)return;const C=window.Cesium;if(!layers.fires){eRefs.fires.current.forEach(e=>v.entities.remove(e));eRefs.fires.current.clear();return;}eRefs.fires.current.forEach(e=>v.entities.remove(e));eRefs.fires.current.clear();fires.forEach((fire,i)=>{const e=v.entities.add({id:`fire_${i}`,position:C.Cartesian3.fromDegrees(fire.lng,fire.lat,0),properties:{entityType:"fire",lat:fire.lat,lng:fire.lng,brightness:fire.brightness,frp:fire.frp,confidence:fire.confidence,satellite:fire.satellite,acqDate:fire.acqDate,acqTime:fire.acqTime,intensity:fire.intensity,color:fire.color},billboard:{image:createFireIcon(fire.color,firePixelSize(fire.intensity)),scale:1.0,color:C.Color.fromCssColorString(fire.color),verticalOrigin:C.VerticalOrigin.CENTER,horizontalOrigin:C.HorizontalOrigin.CENTER,disableDepthTestDistance:Number.POSITIVE_INFINITY}});eRefs.fires.current.set(`fire_${i}`,e);});},[fires,layers.fires]);
  useEffect(()=>{const v=viewerRef.current;if(!v||!window.Cesium)return;const C=window.Cesium;if(!layers.cctv){eRefs.cameras.current.forEach(e=>v.entities.remove(e));eRefs.cameras.current.clear();return;}eRefs.cameras.current.forEach(e=>v.entities.remove(e));eRefs.cameras.current.clear();cameras.forEach(cam=>{const color=CAMERA_TYPE_COLORS[cam.type]||"#00f5ff";const cc=C.Color.fromCssColorString(color);const e=v.entities.add({id:`cam_${cam.id}`,position:C.Cartesian3.fromDegrees(cam.lng,cam.lat,100),properties:{entityType:"camera",id:cam.id,name:cam.name,lat:cam.lat,lng:cam.lng,city:cam.city,country:cam.country,camType:cam.type,streamUrl:cam.streamUrl,embedType:cam.embedType,isLive:true,timezone:cam.timezone},billboard:{image:createCameraIcon(color),scale:1.0,color:cc,verticalOrigin:C.VerticalOrigin.CENTER,horizontalOrigin:C.HorizontalOrigin.CENTER,disableDepthTestDistance:Number.POSITIVE_INFINITY},label:{text:cam.name,font:"10px monospace",fillColor:cc,outlineColor:C.Color.BLACK,outlineWidth:2,style:C.LabelStyle.FILL_AND_OUTLINE,pixelOffset:new C.Cartesian2(0,-20),distanceDisplayCondition:new C.DistanceDisplayCondition(0,5_000_000),disableDepthTestDistance:Number.POSITIVE_INFINITY}});eRefs.cameras.current.set(`cam_${cam.id}`,e);});},[cameras,layers.cctv]);
  useEffect(()=>{const v=viewerRef.current;if(!v||!window.Cesium)return;const C=window.Cesium;if(!layers.weather){eRefs.weather.current.forEach(e=>v.entities.remove(e));eRefs.weather.current.clear();return;}eRefs.weather.current.forEach(e=>v.entities.remove(e));eRefs.weather.current.clear();weatherStations.forEach(st=>{const isStorm=st.type==="storm"||st.severity==="severe";const icon=isStorm?createStormIcon(st.color):createWeatherIcon(st.temp,st.color,st.icon);const cc=C.Color.fromCssColorString(st.color);v.entities.add({id:`wx_${st.id}`,position:C.Cartesian3.fromDegrees(st.lng,st.lat,500),properties:{entityType:"weather",id:st.id,name:st.name,lat:st.lat,lng:st.lng,temp:st.temp,feelsLike:st.feelsLike,humidity:st.humidity,pressure:st.pressure,windSpeed:st.windSpeed,windDir:st.windDir,condition:st.condition,conditionCode:st.conditionCode,visibility:st.visibility,cloudCover:st.cloudCover,stationType:st.type,severity:st.severity,icon:st.icon,color:st.color},billboard:{image:icon,scale:1.0,color:cc,verticalOrigin:C.VerticalOrigin.CENTER,horizontalOrigin:C.HorizontalOrigin.CENTER,disableDepthTestDistance:Number.POSITIVE_INFINITY}});eRefs.weather.current.set(`wx_${st.id}`,v.entities.getById(`wx_${st.id}`)!);})},[weatherStations,layers.weather]);
  useEffect(()=>{const v=viewerRef.current;if(!v||!window.Cesium)return;const C=window.Cesium;if(!layers.jamming){eRefs.jamming.current.forEach(e=>v.entities.remove(e));eRefs.jamming.current.clear();return;}eRefs.jamming.current.forEach(e=>v.entities.remove(e));eRefs.jamming.current.clear();jammingZones.forEach((zone,i)=>{const cc=C.Color.fromCssColorString(zone.color).withAlpha(0.8);const e=v.entities.add({id:`jam_${i}`,position:C.Cartesian3.fromDegrees(zone.lng,zone.lat,200),billboard:{image:createJammingIcon(zone.intensity),scale:1.0,color:cc,verticalOrigin:C.VerticalOrigin.CENTER,horizontalOrigin:C.HorizontalOrigin.CENTER,disableDepthTestDistance:Number.POSITIVE_INFINITY}});eRefs.jamming.current.set(`jam_${i}`,e);});},[jammingZones,layers.jamming]);
  useEffect(()=>{const v=viewerRef.current;if(!v||!window.Cesium)return;const C=window.Cesium;eRefs.aurora.current.forEach(e=>v.entities.remove(e));eRefs.aurora.current=[];if(!layers.spaceWeather||!spaceWeather||spaceWeather.kpIndex<2)return;spaceWeather.auroraOval.forEach((pt,i)=>{const e=v.entities.add({id:`aurora_${i}`,position:C.Cartesian3.fromDegrees(pt.lng,pt.lat,110_000),billboard:{image:createAuroraIcon(pt.intensity),scale:1.5,verticalOrigin:C.VerticalOrigin.CENTER,horizontalOrigin:C.HorizontalOrigin.CENTER,disableDepthTestDistance:Number.POSITIVE_INFINITY}});eRefs.aurora.current.push(e);});},[spaceWeather,layers.spaceWeather]);
  useEffect(()=>{const v=viewerRef.current;if(!v)return;if(!layers.spaceWeather){eRefs.aurora.current.forEach(e=>v.entities.remove(e));eRefs.aurora.current=[];if(eRefs.goes.current){v.imageryLayers.remove(eRefs.goes.current);eRefs.goes.current=null;}}},[layers.spaceWeather]);

  return <div ref={containerRef} className="fixed inset-0 w-full h-full" style={{ background:"#020408" }} />;
});

GlobeViewer.displayName = "GlobeViewer";
export default GlobeViewer;

// ── Helper functions ──────────────────────────────────────────────────────────

function drawOrbitArc(v:any,C:any,sat:SatellitePosition,minutes:number):any[]{
  if(!sat.tle1||!sat.tle2)return[];
  const pts=computeGroundTrack(sat.tle1,sat.tle2,new Date(),minutes,1);if(pts.length<2)return[];
  const segs:{lat:number;lng:number}[][]=[];let cur=[pts[0]];
  for(let i=1;i<pts.length;i++){if(Math.abs(pts[i].lng-pts[i-1].lng)>180){segs.push(cur);cur=[pts[i]];}else cur.push(pts[i]);}segs.push(cur);
  const color=C.Color.fromCssColorString(sat.color).withAlpha(0.35);
  const lines:any[]=[];
  segs.filter(s=>s.length>1).forEach(seg=>{lines.push(v.entities.add({id:`orbit_${sat.name}_${Math.random()}`,polyline:{positions:seg.map((p:any)=>C.Cartesian3.fromDegrees(p.lng,p.lat,sat.alt*1000)),width:1.0,material:new C.PolylineDashMaterialProperty({color,dashLength:10}),arcType:C.ArcType.NONE}}));});
  return lines;
}

function drawGroundTrack(v:any,C:any,sat:SatellitePosition){
  clearGroundTrack(v);
  const pts=computeGroundTrack(sat.tle1,sat.tle2,new Date(),95,2);if(pts.length<2)return;
  const segs:{lat:number;lng:number}[][]=[];let cur=[pts[0]];
  for(let i=1;i<pts.length;i++){if(Math.abs(pts[i].lng-pts[i-1].lng)>180){segs.push(cur);cur=[pts[i]];}else cur.push(pts[i]);}segs.push(cur);
  const color=C.Color.fromCssColorString(sat.color).withAlpha(0.6);
  segs.filter(s=>s.length>1).forEach(seg=>{groundTrackEntities.push(v.entities.add({id:`gt_${Math.random()}`,polyline:{positions:seg.map((p:any)=>C.Cartesian3.fromDegrees(p.lng,p.lat,0)),width:2.0,material:new C.PolylineDashMaterialProperty({color,dashLength:16}),clampToGround:true}}));});
}
function clearGroundTrack(v:any){groundTrackEntities.forEach(e=>v.entities.remove(e));groundTrackEntities.length=0;}

// ── Flight color helpers ──────────────────────────────────────────────────────
/**
 * Neon color scheme — maximum contrast against satellite/terrain globe textures.
 * Uses hues that don't appear naturally in earth imagery (cyan, magenta, lime).
 */
function flightColor(alt: number, vr: number | null): string {
  if ((vr||0) > 3)  return "#00ffcc"; // climbing   — neon cyan-green
  if ((vr||0) < -3) return "#ff4dff"; // descending — neon magenta
  if (alt > 10000)  return "#00eeff"; // cruising   — electric cyan
  if (alt > 5000)   return "#aaff00"; // mid        — neon lime
  if (alt > 2000)   return "#ffee00"; // approach   — neon yellow
  return "#ff6600";                   // low        — neon orange
}
/** Trail color — same hue family but distinct enough to contrast with icon */
function flightTrailColor(alt: number): string {
  if (alt > 10000) return "#00eeff"; // cruising  — electric cyan
  if (alt > 5000)  return "#aaff00"; // mid       — neon lime
  if (alt > 2000)  return "#ffee00"; // approach  — neon yellow
  return "#ff6600";                  // low       — neon orange
}

function createPlaneIcon(color: string): HTMLCanvasElement {
  const SIZE = 48;
  const c = document.createElement("canvas"); c.width = SIZE; c.height = SIZE;
  const ctx = c.getContext("2d")!; ctx.clearRect(0, 0, SIZE, SIZE);
  const s = SIZE / 32; // scale factor
  // Outer glow
  ctx.shadowColor = color; ctx.shadowBlur = 12;
  // Black outline pass — makes plane visible on any background
  ctx.fillStyle = "rgba(0,0,0,0.85)";
  ctx.beginPath();
  ctx.moveTo(16*s,2*s);ctx.lineTo(18.5*s,14*s);ctx.lineTo(30*s,20*s);ctx.lineTo(30*s,23*s);
  ctx.lineTo(18.5*s,19*s);ctx.lineTo(19.5*s,29*s);ctx.lineTo(23*s,30*s);ctx.lineTo(23*s,31.5*s);
  ctx.lineTo(16*s,29.5*s);ctx.lineTo(9*s,31.5*s);ctx.lineTo(9*s,30*s);ctx.lineTo(12.5*s,29*s);
  ctx.lineTo(13.5*s,19*s);ctx.lineTo(2*s,23*s);ctx.lineTo(2*s,20*s);ctx.lineTo(13.5*s,14*s);
  ctx.lineTo(16*s,2*s);ctx.closePath(); ctx.fill();
  // Colored fill pass
  ctx.shadowBlur = 8;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(16*s,3*s);ctx.lineTo(18*s,15*s);ctx.lineTo(29*s,21*s);ctx.lineTo(29*s,23*s);
  ctx.lineTo(18*s,19*s);ctx.lineTo(19*s,28*s);ctx.lineTo(22*s,29*s);ctx.lineTo(22*s,30*s);
  ctx.lineTo(16*s,28*s);ctx.lineTo(10*s,30*s);ctx.lineTo(10*s,29*s);ctx.lineTo(13*s,28*s);
  ctx.lineTo(14*s,19*s);ctx.lineTo(3*s,23*s);ctx.lineTo(3*s,21*s);ctx.lineTo(14*s,15*s);
  ctx.lineTo(16*s,3*s);ctx.closePath(); ctx.fill();
  return c;
}

function createEmergencyPlaneIcon(): HTMLCanvasElement {
  const SIZE = 56;
  const c = document.createElement("canvas"); c.width = SIZE; c.height = SIZE;
  const ctx = c.getContext("2d")!; ctx.clearRect(0, 0, SIZE, SIZE);
  // Pulsing red ring
  ctx.shadowColor = "#ff0000"; ctx.shadowBlur = 20;
  ctx.strokeStyle = "#ff0000"; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.arc(SIZE/2, SIZE/2, SIZE/2-4, 0, Math.PI*2); ctx.stroke();
  ctx.strokeStyle = "#ffffff88"; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.arc(SIZE/2, SIZE/2, SIZE/2-8, 0, Math.PI*2); ctx.stroke();
  // Emergency plane — bright red fill, white outline
  const s = SIZE / 40;
  ctx.shadowBlur = 10; ctx.fillStyle = "#000000cc";
  ctx.beginPath();
  ctx.moveTo(20*s,4*s);ctx.lineTo(22.5*s,16*s);ctx.lineTo(34*s,22*s);ctx.lineTo(34*s,25*s);
  ctx.lineTo(22.5*s,21*s);ctx.lineTo(23.5*s,31*s);ctx.lineTo(27*s,32*s);ctx.lineTo(27*s,33*s);
  ctx.lineTo(20*s,31*s);ctx.lineTo(13*s,33*s);ctx.lineTo(13*s,32*s);ctx.lineTo(16.5*s,31*s);
  ctx.lineTo(17.5*s,21*s);ctx.lineTo(6*s,25*s);ctx.lineTo(6*s,22*s);ctx.lineTo(17.5*s,16*s);
  ctx.lineTo(20*s,4*s);ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#ff2222";
  ctx.beginPath();
  ctx.moveTo(20*s,5*s);ctx.lineTo(22*s,17*s);ctx.lineTo(33*s,23*s);ctx.lineTo(33*s,25*s);
  ctx.lineTo(22*s,21*s);ctx.lineTo(23*s,30*s);ctx.lineTo(26*s,31*s);ctx.lineTo(26*s,32*s);
  ctx.lineTo(20*s,30*s);ctx.lineTo(14*s,32*s);ctx.lineTo(14*s,31*s);ctx.lineTo(17*s,30*s);
  ctx.lineTo(18*s,21*s);ctx.lineTo(7*s,25*s);ctx.lineTo(7*s,23*s);ctx.lineTo(18*s,17*s);
  ctx.lineTo(20*s,5*s);ctx.closePath(); ctx.fill();
  return c;
}
