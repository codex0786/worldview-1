import { NextResponse } from "next/server";

export const runtime = "nodejs";

export interface WeatherStation {
  id: string;
  name: string;
  lat: number;
  lng: number;
  temp: number;        // Celsius
  feelsLike: number;
  humidity: number;
  pressure: number;    // hPa
  windSpeed: number;   // m/s
  windDir: number;     // degrees
  condition: string;
  conditionCode: number;
  visibility: number;  // meters
  cloudCover: number;  // %
  type: "normal" | "storm" | "extreme" | "tropical";
  severity: "low" | "moderate" | "severe" | "extreme";
  icon: string;
  color: string;
}

export interface TropicalStorm {
  id: string;
  name: string;
  lat: number;
  lng: number;
  windSpeed: number;   // km/h
  pressure: number;    // hPa
  category: number;    // 1-5 Saffir-Simpson
  type: "tropical_storm" | "hurricane" | "typhoon" | "cyclone";
  basin: string;
  color: string;
}

function tempToColor(temp: number): string {
  if (temp > 40) return "#ff3b3b";
  if (temp > 30) return "#ff6b35";
  if (temp > 20) return "#ffb800";
  if (temp > 10) return "#00ff88";
  if (temp > 0)  return "#00f5ff";
  if (temp > -10) return "#60a5fa";
  return "#a78bfa";
}

function conditionToIcon(code: number): string {
  if (code >= 200 && code < 300) return "⛈";
  if (code >= 300 && code < 400) return "🌦";
  if (code >= 500 && code < 600) return "🌧";
  if (code >= 600 && code < 700) return "❄";
  if (code >= 700 && code < 800) return "🌫";
  if (code === 800) return "☀";
  if (code === 801) return "🌤";
  if (code >= 802) return "☁";
  return "🌡";
}

function severityFromCondition(code: number, windSpeed: number): WeatherStation["severity"] {
  if (code >= 200 && code < 300 && windSpeed > 15) return "severe";
  if (windSpeed > 20) return "severe";
  if (windSpeed > 12) return "moderate";
  if (code >= 200 && code < 300) return "moderate";
  return "low";
}

function stationColor(severity: WeatherStation["severity"]): string {
  return { low: "#60a5fa", moderate: "#ffb800", severe: "#ff6b35", extreme: "#ff3b3b" }[severity];
}

// Major world cities for weather sampling
const WEATHER_CITIES = [
  { id: "london",     name: "London",        lat: 51.5074,  lng: -0.1278  },
  { id: "newyork",    name: "New York",       lat: 40.7128,  lng: -74.006  },
  { id: "tokyo",      name: "Tokyo",          lat: 35.6762,  lng: 139.6503 },
  { id: "sydney",     name: "Sydney",         lat: -33.8688, lng: 151.2093 },
  { id: "dubai",      name: "Dubai",          lat: 25.2048,  lng: 55.2708  },
  { id: "moscow",     name: "Moscow",         lat: 55.7558,  lng: 37.6176  },
  { id: "beijing",    name: "Beijing",        lat: 39.9042,  lng: 116.4074 },
  { id: "mumbai",     name: "Mumbai",         lat: 19.0760,  lng: 72.8777  },
  { id: "singapore",  name: "Singapore",      lat: 1.3521,   lng: 103.8198 },
  { id: "cairo",      name: "Cairo",          lat: 30.0444,  lng: 31.2357  },
  { id: "saopaulo",   name: "São Paulo",      lat: -23.5505, lng: -46.6333 },
  { id: "losangeles", name: "Los Angeles",    lat: 34.0522,  lng: -118.2437},
  { id: "paris",      name: "Paris",          lat: 48.8566,  lng: 2.3522   },
  { id: "chicago",    name: "Chicago",        lat: 41.8781,  lng: -87.6298 },
  { id: "toronto",    name: "Toronto",        lat: 43.6532,  lng: -79.3832 },
  { id: "berlin",     name: "Berlin",         lat: 52.5200,  lng: 13.4050  },
  { id: "jakarta",    name: "Jakarta",        lat: -6.2088,  lng: 106.8456 },
  { id: "seoul",      name: "Seoul",          lat: 37.5665,  lng: 126.9780 },
  { id: "mexico",     name: "Mexico City",    lat: 19.4326,  lng: -99.1332 },
  { id: "lagos",      name: "Lagos",          lat: 6.5244,   lng: 3.3792   },
  { id: "istanbul",   name: "Istanbul",       lat: 41.0082,  lng: 28.9784  },
  { id: "karachi",    name: "Karachi",        lat: 24.8607,  lng: 67.0011  },
  { id: "dhaka",      name: "Dhaka",          lat: 23.8103,  lng: 90.4125  },
  { id: "lima",       name: "Lima",           lat: -12.0464, lng: -77.0428 },
  { id: "riyadh",     name: "Riyadh",         lat: 24.7136,  lng: 46.6753  },
];

export async function GET() {
  const apiKey = process.env.OPENWEATHER_KEY || "";

  try {
    if (!apiKey || apiKey === "demo") throw new Error("No API key");

    // Fetch all cities in parallel using OpenWeatherMap
    const results = await Promise.allSettled(
      WEATHER_CITIES.map((city) =>
        fetch(
          `https://api.openweathermap.org/data/2.5/weather?lat=${city.lat}&lon=${city.lng}&appid=${apiKey}&units=metric`,
          { next: { revalidate: 600 } } // cache 10 min
        ).then((r) => r.json())
      )
    );

    const stations: WeatherStation[] = [];

    results.forEach((result, i) => {
      if (result.status !== "fulfilled") return;
      const d = result.value;
      if (d.cod !== 200 && d.cod !== "200") return;

      const city = WEATHER_CITIES[i];
      const temp = Math.round(d.main?.temp ?? 20);
      const windSpeed = d.wind?.speed ?? 0;
      const condCode = d.weather?.[0]?.id ?? 800;
      const severity = severityFromCondition(condCode, windSpeed);

      stations.push({
        id: city.id,
        name: city.name,
        lat: city.lat,
        lng: city.lng,
        temp,
        feelsLike: Math.round(d.main?.feels_like ?? temp),
        humidity: d.main?.humidity ?? 0,
        pressure: d.main?.pressure ?? 1013,
        windSpeed,
        windDir: d.wind?.deg ?? 0,
        condition: d.weather?.[0]?.description ?? "Clear",
        conditionCode: condCode,
        visibility: d.visibility ?? 10000,
        cloudCover: d.clouds?.all ?? 0,
        type: severity === "severe" || severity === "extreme" ? "storm" : "normal",
        severity,
        icon: conditionToIcon(condCode),
        color: stationColor(severity),
      });
    });

    return NextResponse.json({ stations, total: stations.length });
  } catch {
    // Return realistic fallback data when no API key
    return NextResponse.json({
      stations: getFallbackStations(),
      total: WEATHER_CITIES.length,
      fallback: true,
      message: "Set OPENWEATHER_KEY in .env.local for live data. Free at openweathermap.org",
    });
  }
}

function getFallbackStations(): WeatherStation[] {
  const data: [string, string, number, number, number, number, string, number][] = [
    ["london",     "London",       51.5074,  -0.1278,   12, 8,   "light rain",      500],
    ["newyork",    "New York",     40.7128,  -74.006,   5,  3,   "few clouds",      801],
    ["tokyo",      "Tokyo",        35.6762,  139.6503,  18, 5,   "clear sky",       800],
    ["sydney",     "Sydney",      -33.8688,  151.2093,  24, 10,  "sunny",           800],
    ["dubai",      "Dubai",        25.2048,  55.2708,   38, 2,   "clear sky",       800],
    ["moscow",     "Moscow",       55.7558,  37.6176,  -5,  12,  "light snow",      600],
    ["beijing",    "Beijing",      39.9042,  116.4074,  8,  6,   "haze",            721],
    ["mumbai",     "Mumbai",       19.0760,  72.8777,   32, 4,   "thunderstorm",    211],
    ["singapore",  "Singapore",    1.3521,   103.8198,  30, 3,   "moderate rain",   501],
    ["cairo",      "Cairo",        30.0444,  31.2357,   28, 1,   "clear sky",       800],
    ["saopaulo",   "São Paulo",   -23.5505, -46.6333,   22, 8,   "scattered clouds",802],
    ["losangeles", "Los Angeles",  34.0522, -118.2437,  20, 3,   "clear sky",       800],
    ["paris",      "Paris",        48.8566,  2.3522,    10, 9,   "overcast",        804],
    ["chicago",    "Chicago",      41.8781, -87.6298,   2,  14,  "heavy snow",      602],
    ["toronto",    "Toronto",      43.6532, -79.3832,   0,  11,  "light snow",      600],
    ["berlin",     "Berlin",       52.5200,  13.4050,   7,  7,   "broken clouds",   803],
    ["jakarta",    "Jakarta",      -6.2088,  106.8456,  31, 5,   "thunderstorm",    202],
    ["seoul",      "Seoul",        37.5665,  126.9780,  6,  9,   "clear sky",       800],
    ["mexico",     "Mexico City",  19.4326, -99.1332,   18, 4,   "partly cloudy",   801],
    ["lagos",      "Lagos",        6.5244,   3.3792,    33, 6,   "moderate rain",   501],
    ["istanbul",   "Istanbul",     41.0082,  28.9784,   14, 10,  "rain",            502],
    ["karachi",    "Karachi",      24.8607,  67.0011,   29, 3,   "clear sky",       800],
    ["dhaka",      "Dhaka",        23.8103,  90.4125,   27, 7,   "haze",            721],
    ["lima",       "Lima",        -12.0464, -77.0428,   20, 2,   "overcast",        804],
    ["riyadh",     "Riyadh",       24.7136,  46.6753,   35, 1,   "clear sky",       800],
  ];

  return data.map(([id, name, lat, lng, temp, windSpeed, condition, condCode]) => {
    const severity = severityFromCondition(condCode as number, windSpeed as number);
    return {
      id: id as string,
      name: name as string,
      lat: lat as number,
      lng: lng as number,
      temp: temp as number,
      feelsLike: (temp as number) - 2,
      humidity: Math.round(40 + Math.random() * 50),
      pressure: Math.round(1000 + Math.random() * 30),
      windSpeed: windSpeed as number,
      windDir: Math.round(Math.random() * 360),
      condition: condition as string,
      conditionCode: condCode as number,
      visibility: 8000,
      cloudCover: Math.round(Math.random() * 100),
      type: (condCode as number) >= 200 && (condCode as number) < 300 ? "storm" : "normal",
      severity,
      icon: conditionToIcon(condCode as number),
      color: stationColor(severity),
    };
  });
}
