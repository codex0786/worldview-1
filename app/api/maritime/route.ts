import { NextResponse } from "next/server";

export const runtime = "nodejs";

export interface Vessel {
  mmsi: string;
  name: string | null;
  lat: number;
  lng: number;
  speed: number | null;
  course: number | null;
  heading: number | null;
  shipType: number | null;
  shipTypeLabel: string;
  status: string;
  flag: string | null;
  length: number | null;
  destination: string | null;
  draught: number | null;
  color: string;
}

function getShipTypeLabel(type: number | null): string {
  if (type === null) return "Unknown";
  if (type >= 70 && type <= 79) return "Cargo";
  if (type >= 80 && type <= 89) return "Tanker";
  if (type >= 60 && type <= 69) return "Passenger";
  if (type >= 30 && type <= 39) return "Fishing";
  if (type === 51) return "SAR";
  if (type === 55) return "Military";
  if (type >= 40 && type <= 49) return "High Speed";
  return "Unknown";
}

function getShipColor(type: number | null): string {
  if (type === null) return "#64748b";
  if (type >= 70 && type <= 79) return "#ffb800";
  if (type >= 80 && type <= 89) return "#ff6b35";
  if (type >= 60 && type <= 69) return "#00f5ff";
  if (type >= 30 && type <= 39) return "#00ff88";
  if (type === 55) return "#ff3b3b";
  if (type === 51) return "#ffffff";
  return "#64748b";
}

// Try AISHub with optional username from env
async function fetchAISHub(): Promise<Vessel[]> {
  const user = process.env.AISHUB_USER || "0";
  const url = `https://data.aishub.net/vessels.json?username=${user}&format=1&output=json&compress=0`;
  const res = await fetch(url, {
    headers: { "User-Agent": "WorldView/4.0" },
    next: { revalidate: 30 },
  });
  if (!res.ok) throw new Error(`AISHub ${res.status}`);
  const raw = await res.json();
  const arr = Array.isArray(raw) && raw.length > 1 ? raw[1] : (Array.isArray(raw) ? raw : []);
  if (!arr.length) throw new Error("Empty AISHub response");
  return arr
    .filter((v: any) => v.LATITUDE && v.LONGITUDE)
    .slice(0, 5000)
    .map((v: any): Vessel => ({
      mmsi: String(v.MMSI),
      name: v.NAME?.trim() || null,
      lat: parseFloat(v.LATITUDE),
      lng: parseFloat(v.LONGITUDE),
      speed: v.SPEED ? parseFloat(v.SPEED) / 10 : null,
      course: v.COURSE ? parseFloat(v.COURSE) : null,
      heading: v.HEADING !== 511 ? parseFloat(v.HEADING) : null,
      shipType: v.TYPE_AND_CARGO ? parseInt(v.TYPE_AND_CARGO) : null,
      shipTypeLabel: getShipTypeLabel(v.TYPE_AND_CARGO ? parseInt(v.TYPE_AND_CARGO) : null),
      status: navStatus(v.NAVSTAT),
      flag: v.COUNTRY || null,
      length: v.LENGTH ? parseInt(v.LENGTH) : null,
      destination: v.DESTINATION?.trim() || null,
      draught: v.DRAUGHT ? parseFloat(v.DRAUGHT) / 10 : null,
      color: getShipColor(v.TYPE_AND_CARGO ? parseInt(v.TYPE_AND_CARGO) : null),
    }));
}

// MarineTraffic free expected ships API (no key needed for basic)
async function fetchMarineTrafficFree(): Promise<Vessel[]> {
  // Use their public vessel finder which doesn't need auth for sampling
  const url = "https://www.marinetraffic.com/getData/get_data_json_4/z:3/X:0/Y:0/station:0";
  const res = await fetch(url, {
    headers: {
      "User-Agent": "Mozilla/5.0 (compatible; WorldView/4.0)",
      "Referer": "https://www.marinetraffic.com/",
      "X-Requested-With": "XMLHttpRequest",
    },
    next: { revalidate: 60 },
  });
  if (!res.ok) throw new Error(`MT ${res.status}`);
  const data = await res.json();
  const rows = data?.data?.rows || [];
  return rows.slice(0, 2000).map((v: any): Vessel => {
    const typeNum = v[13] ? parseInt(v[13]) : null;
    return {
      mmsi: String(v[0] || ""),
      name: v[7]?.trim() || null,
      lat: parseFloat(v[1]) / 600000,
      lng: parseFloat(v[2]) / 600000,
      speed: v[9] ? parseInt(v[9]) / 10 : null,
      course: v[10] ? parseInt(v[10]) : null,
      heading: v[11] && v[11] !== 511 ? parseInt(v[11]) : null,
      shipType: typeNum,
      shipTypeLabel: getShipTypeLabel(typeNum),
      status: navStatus(v[12]),
      flag: v[14] || null,
      length: null, destination: null, draught: null,
      color: getShipColor(typeNum),
    };
  }).filter((v: Vessel) => v.lat !== 0 && v.lng !== 0 && !isNaN(v.lat) && !isNaN(v.lng));
}

// VesselFinder public API
async function fetchVesselFinder(): Promise<Vessel[]> {
  const res = await fetch("https://www.vesselfinder.com/api/pub/vlh/ALL", {
    headers: { "User-Agent": "Mozilla/5.0", "Referer": "https://www.vesselfinder.com/" },
    next: { revalidate: 60 },
  });
  if (!res.ok) throw new Error(`VF ${res.status}`);
  const data = await res.json();
  return (data || []).slice(0, 2000).map((v: any): Vessel => {
    const typeNum = v[16] ? parseInt(v[16]) : null;
    return {
      mmsi: String(v[0] || ""),
      name: v[7]?.trim() || null,
      lat: parseFloat(v[1]),
      lng: parseFloat(v[2]),
      speed: v[9] ? parseInt(v[9]) / 10 : null,
      course: v[10] ? parseInt(v[10]) : null,
      heading: v[11] && parseInt(v[11]) !== 511 ? parseInt(v[11]) : null,
      shipType: typeNum,
      shipTypeLabel: getShipTypeLabel(typeNum),
      status: "Unknown",
      flag: null, length: null, destination: null, draught: null,
      color: getShipColor(typeNum),
    };
  }).filter((v: Vessel) => v.lat !== 0 && v.lng !== 0 && !isNaN(v.lat) && !isNaN(v.lng));
}

function navStatus(code: any): string {
  const s: Record<number, string> = { 0:"Underway",1:"At Anchor",2:"Not Under Command",3:"Restricted",5:"Moored",7:"Fishing",8:"Sailing",15:"Unknown" };
  return s[parseInt(code)] || "Unknown";
}

export async function GET() {
  const sources = [fetchAISHub, fetchMarineTrafficFree, fetchVesselFinder];

  for (const source of sources) {
    try {
      const vessels = await source();
      if (vessels.length >= 50) {
        console.log(`✅ Maritime: ${vessels.length} vessels from ${source.name}`);
        return NextResponse.json({ vessels, total: vessels.length, source: source.name });
      }
    } catch (err) {
      console.warn(`Maritime source ${source.name} failed:`, err);
    }
  }

  // All sources failed — return rich demo data
  console.warn("All maritime sources failed — using demo data");
  return NextResponse.json({ vessels: getDemoVessels(), total: getDemoVessels().length, fallback: true });
}

function getDemoVessels(): Vessel[] {
  return [
    { mmsi:"235102827", name:"QUEEN MARY 2",    lat:51.507,  lng:-0.128,  speed:0,    course:0,   heading:null, shipType:60, shipTypeLabel:"Passenger", status:"Moored",   flag:"GB", length:345, destination:"NEW YORK",   draught:10.2, color:"#00f5ff" },
    { mmsi:"311000434", name:"EVER GIVEN",       lat:30.682,  lng:32.348,  speed:8.5,  course:180, heading:180,  shipType:71, shipTypeLabel:"Cargo",     status:"Underway", flag:"PA", length:400, destination:"ROTTERDAM",  draught:14.5, color:"#ffb800" },
    { mmsi:"636092834", name:"STENA EMPIRE",     lat:57.706,  lng:11.966,  speed:14.2, course:265, heading:268,  shipType:80, shipTypeLabel:"Tanker",    status:"Underway", flag:"LR", length:183, destination:"GOTHENBURG", draught:8.1,  color:"#ff6b35" },
    { mmsi:"215747000", name:"MSC OSCAR",        lat:35.689,  lng:139.692, speed:12.0, course:90,  heading:92,   shipType:71, shipTypeLabel:"Cargo",     status:"Underway", flag:"PA", length:395, destination:"YOKOHAMA",   draught:16.0, color:"#ffb800" },
    { mmsi:"311000190", name:"CARNIVAL VISTA",   lat:25.774,  lng:-80.190, speed:0,    course:0,   heading:null, shipType:60, shipTypeLabel:"Passenger", status:"Moored",   flag:"PA", length:323, destination:"NASSAU",     draught:8.2,  color:"#00f5ff" },
    { mmsi:"257196000", name:"VIKING SKY",       lat:62.733,  lng:7.165,   speed:16.5, course:315, heading:318,  shipType:60, shipTypeLabel:"Passenger", status:"Underway", flag:"BS", length:228, destination:"BERGEN",     draught:6.3,  color:"#00f5ff" },
    { mmsi:"235067706", name:"ATLANTIC NAVIGATOR",lat:40.712, lng:-74.006, speed:0,    course:0,   heading:null, shipType:71, shipTypeLabel:"Cargo",     status:"At Anchor",flag:"GB", length:180, destination:"LE HAVRE",   draught:9.1,  color:"#ffb800" },
    { mmsi:"566823000", name:"PACIFIC HIGHWAY",  lat:1.352,   lng:103.820, speed:10.0, course:200, heading:202,  shipType:71, shipTypeLabel:"Cargo",     status:"Underway", flag:"SG", length:199, destination:"SINGAPORE",  draught:11.2, color:"#ffb800" },
    { mmsi:"657992800", name:"OCEAN EXPLORER",   lat:-33.869, lng:151.209, speed:0,    course:0,   heading:null, shipType:60, shipTypeLabel:"Passenger", status:"Moored",   flag:"BS", length:163, destination:"SYDNEY",     draught:5.1,  color:"#00f5ff" },
    { mmsi:"304858000", name:"THOR SPIRIT",      lat:25.205,  lng:55.271,  speed:5.5,  course:45,  heading:48,   shipType:80, shipTypeLabel:"Tanker",    status:"Underway", flag:"AG", length:249, destination:"JEBEL ALI",  draught:12.4, color:"#ff6b35" },
    { mmsi:"219655000", name:"MAERSK MC-KINNEY", lat:55.676,  lng:12.568,  speed:0,    course:0,   heading:null, shipType:71, shipTypeLabel:"Cargo",     status:"Moored",   flag:"DK", length:400, destination:"COPENHAGEN", draught:15.5, color:"#ffb800" },
    { mmsi:"636015826", name:"DALI",             lat:39.285,  lng:-76.615, speed:0,    course:0,   heading:null, shipType:71, shipTypeLabel:"Cargo",     status:"At Anchor",flag:"SG", length:300, destination:"BALTIMORE",  draught:13.2, color:"#ffb800" },
    { mmsi:"477307900", name:"CSCL GLOBE",       lat:22.302,  lng:114.157, speed:9.0,  course:135, heading:137,  shipType:71, shipTypeLabel:"Cargo",     status:"Underway", flag:"HK", length:400, destination:"HONG KONG",  draught:15.0, color:"#ffb800" },
    { mmsi:"235091522", name:"RRS SIR DAVID",    lat:-60.720, lng:-45.550, speed:8.2,  course:225, heading:228,  shipType:50, shipTypeLabel:"SAR",       status:"Underway", flag:"GB", length:129, destination:"RESEARCH",   draught:6.7,  color:"#ffffff" },
    { mmsi:"311042600", name:"INDEPENDENCE OF SEAS",lat:18.467,lng:-66.117,speed:0,  course:0,   heading:null, shipType:60, shipTypeLabel:"Passenger", status:"Moored",   flag:"BS", length:339, destination:"SAN JUAN",   draught:8.5,  color:"#00f5ff" },
    { mmsi:"219025847", name:"ESTELLE MAERSK",   lat:55.850,  lng:9.850,   speed:11.2, course:280, heading:283,  shipType:71, shipTypeLabel:"Cargo",     status:"Underway", flag:"DK", length:397, destination:"AARHUS",     draught:13.0, color:"#ffb800" },
    { mmsi:"205448000", name:"EUROCARGO PALERMO",lat:41.900,  lng:12.488,  speed:18.0, course:180, heading:182,  shipType:60, shipTypeLabel:"Passenger", status:"Underway", flag:"IT", length:214, destination:"PALERMO",    draught:5.8,  color:"#00f5ff" },
    { mmsi:"574123456", name:"PACIFIC SEAGULL",  lat:10.823,  lng:106.629, speed:7.5,  course:90,  heading:93,   shipType:71, shipTypeLabel:"Cargo",     status:"Underway", flag:"VN", length:145, destination:"HO CHI MINH",draught:7.5,  color:"#ffb800" },
    { mmsi:"370334000", name:"SANTA ISABEL",     lat:-23.550, lng:-46.633, speed:0,    course:0,   heading:null, shipType:71, shipTypeLabel:"Cargo",     status:"Moored",   flag:"PA", length:156, destination:"SAO PAULO",  draught:9.3,  color:"#ffb800" },
    { mmsi:"248220000", name:"OLYMPIC CHAMPION", lat:37.938,  lng:23.619,  speed:0,    course:0,   heading:null, shipType:60, shipTypeLabel:"Passenger", status:"Moored",   flag:"MT", length:148, destination:"PIRAEUS",    draught:5.4,  color:"#00f5ff" },
    { mmsi:"636091825", name:"SUEZ RAJAN",       lat:26.218,  lng:50.588,  speed:12.0, course:330, heading:332,  shipType:80, shipTypeLabel:"Tanker",    status:"Underway", flag:"LR", length:333, destination:"BAHRAIN",    draught:19.5, color:"#ff6b35" },
    { mmsi:"244780000", name:"EENDRACHT",        lat:52.370,  lng:4.896,   speed:0,    course:0,   heading:null, shipType:60, shipTypeLabel:"Passenger", status:"Moored",   flag:"NL", length:72,  destination:"AMSTERDAM",  draught:3.5,  color:"#00f5ff" },
    { mmsi:"477295600", name:"COSCO SHIPPING UNIVERSE",lat:31.231,lng:121.474,speed:0,course:0, heading:null, shipType:71, shipTypeLabel:"Cargo",     status:"At Anchor",flag:"HK", length:400, destination:"SHANGHAI",   draught:16.0, color:"#ffb800" },
    { mmsi:"356984000", name:"PACIFIC CHAMPION", lat:-34.614, lng:-58.369, speed:8.1,  course:100, heading:103,  shipType:71, shipTypeLabel:"Cargo",     status:"Underway", flag:"PA", length:180, destination:"BUENOS AIRES",draught:9.2, color:"#ffb800" },
    { mmsi:"636017036", name:"ATLANTIC SUN",     lat:48.858,  lng:2.348,   speed:0,    course:0,   heading:null, shipType:71, shipTypeLabel:"Cargo",     status:"Moored",   flag:"LR", length:199, destination:"LE HAVRE",   draught:8.5,  color:"#ffb800" },
    { mmsi:"305731000", name:"CRYSTAL SYMPHONY", lat:19.120,  lng:72.878,  speed:14.5, course:270, heading:273,  shipType:60, shipTypeLabel:"Passenger", status:"Underway", flag:"BS", length:238, destination:"MUMBAI",     draught:7.8,  color:"#00f5ff" },
    { mmsi:"431400217", name:"KAGOSHIMA MARU",   lat:35.180,  lng:136.906, speed:0,    course:0,   heading:null, shipType:30, shipTypeLabel:"Fishing",   status:"Moored",   flag:"JP", length:45,  destination:"NAGOYA",     draught:3.2,  color:"#00ff88" },
    { mmsi:"257154000", name:"NORMAND CLIPPER",  lat:60.391,  lng:5.322,   speed:9.5,  course:200, heading:203,  shipType:50, shipTypeLabel:"SAR",       status:"Underway", flag:"NO", length:93,  destination:"BERGEN",     draught:5.6,  color:"#ffffff" },
    { mmsi:"636091234", name:"LIBERTY GRACE",    lat:6.524,   lng:3.379,   speed:11.0, course:270, heading:272,  shipType:80, shipTypeLabel:"Tanker",    status:"Underway", flag:"LR", length:274, destination:"LAGOS",      draught:13.0, color:"#ff6b35" },
    { mmsi:"636018752", name:"OCEAN DIAMOND",    lat:64.135,  lng:-21.895, speed:0,    course:0,   heading:null, shipType:60, shipTypeLabel:"Passenger", status:"Moored",   flag:"LR", length:125, destination:"REYKJAVIK",  draught:5.0,  color:"#00f5ff" },
  ];
}
