import type { Metadata } from "next";
import "@/styles/globals.css";

export const metadata: Metadata = {
  title: "WORLDVIEW — Global Intelligence Platform",
  description: "Real-time 3D geospatial intelligence platform.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        {/* Cesium — 3D globe renderer */}
        <script src="https://cesium.com/downloads/cesiumjs/releases/1.116/Build/Cesium/Cesium.js" />
        <link rel="stylesheet" href="https://cesium.com/downloads/cesiumjs/releases/1.116/Build/Cesium/Widgets/widgets.css" />
        {/* satellite.js — SGP4 orbital propagator */}
        <script src="https://cdn.jsdelivr.net/npm/satellite.js@5.0.0/dist/satellite.min.js" />
      </head>
      <body>{children}</body>
    </html>
  );
}
