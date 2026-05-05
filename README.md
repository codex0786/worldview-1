# 🌍 WORLDVIEW — Global Intelligence Platform

A real-time 3D geospatial intelligence dashboard built with Next.js, CesiumJS, and live data from OpenSky Network.

Inspired by Bilawal Sidhu's WorldView project, built for maximum extensibility.

---

## ✨ Features (v1.0 — Air Traffic Module)

- **3D Photorealistic Globe** — CesiumJS with Cesium World Terrain
- **Live Air Traffic** — 7,000–10,000 aircraft updated every 15 seconds via OpenSky Network
- **ADS-B Unfiltered** — includes aircraft hidden by other trackers
- **Click-to-inspect** — altitude, speed, heading, vertical rate, squawk codes
- **Emergency Squawk Detection** — 7700 (emergency), 7600 (radio fail), 7500 (hijack), 7777 (military intercept)
- **Altitude Color Coding** — cyan (cruise) → amber (approach) → red (low)
- **Dark Globe Aesthetic** — CartoDB Dark tileset, neon HUD, scanline overlay
- **Live Stats HUD** — total aircraft, camera altitude, position, sync time

---

## 🚀 Quick Start

### 1. Install dependencies

```bash
npm install
```

### 2. Get a free Cesium Ion token

1. Go to [ion.cesium.com](https://ion.cesium.com) → Create free account
2. Copy your default access token from the dashboard
3. Create `.env.local`:

```bash
cp .env.example .env.local
# Edit .env.local and paste your token
```

### 3. (Optional) OpenSky credentials

Register free at [opensky-network.org](https://opensky-network.org) to get 100 req/min instead of 10/min.

### 4. Run development server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000)

---

## 🏗️ Project Structure

```
worldview/
├── app/
│   ├── api/
│   │   └── flights/route.ts    # OpenSky API proxy (avoids CORS + caches)
│   ├── layout.tsx               # Root layout + fonts
│   └── page.tsx                 # Main page composition
├── components/
│   ├── GlobeViewer.tsx          # CesiumJS 3D globe + aircraft entities
│   ├── HUD.tsx                  # Top bar with live stats
│   ├── LayerPanel.tsx           # Left sidebar layer controls
│   ├── FlightInfoCard.tsx       # Right panel flight details
│   └── StatusBar.tsx            # Bottom bar with country stats
├── lib/
│   ├── WorldViewContext.tsx     # Global state management
│   ├── useFlightData.ts         # Flight polling hook
│   └── flightUtils.ts           # Unit conversions + helpers
└── styles/
    └── globals.css              # Global styles + CSS variables
```

---

## 🗺️ Roadmap

### Phase 1 ✅ — Air Traffic
- [x] CesiumJS globe with terrain
- [x] OpenSky real-time aircraft
- [x] Click-to-inspect panel
- [x] Emergency squawk detection
- [x] Layer toggle system

### Phase 2 — Satellite Orbits
- [ ] CelesTrak TLE data integration
- [ ] satellite.js SGP4 propagation
- [ ] Animated orbital paths
- [ ] ISS live tracking
- [ ] LEO constellation visualization (Starlink, OneWeb)

### Phase 3 — Maritime AIS
- [ ] AISHub WebSocket integration
- [ ] Ship type classification
- [ ] Port + shipping lane overlays
- [ ] Dark vessel detection (AIS off)

### Phase 4 — Global CCTV
- [ ] EarthCam public API
- [ ] Windy webcams aggregation
- [ ] HLS stream embed modal
- [ ] Camera cluster management

### Phase 5 — Intelligence Layer
- [ ] Anomaly detection (ML)
- [ ] Geofence alerts
- [ ] Cross-layer correlation
- [ ] Historical playback
- [ ] Export / share view

---

## ⚠️ Notes on Military Aircraft

True military transponders use encrypted Mode 5 IFF and are invisible to civilian ADS-B receivers.

**What IS visible:**
- Military aircraft that choose to squawk civilian Mode-S codes (training flights, transport aircraft like C-17, KC-135)
- Aircraft with SQUAWK 7777 (military intercept code) occasionally appear on ADS-B Exchange feeds
- Special callsigns like `RCH` (Air Mobility Command), `REACH`, `FORTE`, `INTEL`, `SPAR` can indicate military ops

**To maximize coverage:** The OpenSky endpoint at `/api/flights` uses their unfiltered feed. For even more coverage, consider subscribing to [ADS-B Exchange](https://www.adsbexchange.com/) which explicitly does not filter any aircraft.

---

## 📡 Data Sources

| Layer | Source | Update Rate | Cost |
|-------|--------|-------------|------|
| Air Traffic | OpenSky Network | 10-15s | Free (with limits) |
| Terrain | Cesium World Terrain | Static | Free (Ion token) |
| Map Tiles | CartoDB Dark | Static | Free |
| Satellites | CelesTrak (Phase 2) | 6h TLE | Free |
| Maritime | AISHub (Phase 3) | Real-time | Free (community) |

---

## 🔧 Performance Tips

- OpenSky free tier: 400 API calls/day anonymous, 4000/day authenticated
- The `/api/flights` route caches for 10s to prevent duplicate calls
- Cesium uses GPU instancing — 10,000 entities is well within performance budget
- For production, consider adding Redis caching on the API route

---

Built with ❤️ — Next.js · TypeScript · CesiumJS · Tailwind CSS · OpenSky Network
