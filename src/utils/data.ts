import * as THREE from "three";

// --- Types ---
export type Provider = "AWS" | "GCP" | "Azure";

export interface NodeLocation {
  id: string;
  name: string;
  lat: number;
  lng: number;
  provider: Provider;
  type: "Exchange" | "Region";
}

export interface LinkData {
  source: string;
  target: string;
  latency: number;
  lostPackets?: number;
  status: "normal" | "warning" | "critical";
}

// --- Math Utility ---
export const GLOBE_RADIUS = 2;

export function latLngToVector3(
  lat: number,
  lng: number,
  radius: number = GLOBE_RADIUS,
) {
  const phi = (90 - lat) * (Math.PI / 180);
  const theta = (lng + 180) * (Math.PI / 180);
  const x = -(radius * Math.sin(phi) * Math.cos(theta));
  const z = radius * Math.sin(phi) * Math.sin(theta);
  const y = radius * Math.cos(phi);
  return new THREE.Vector3(x, y, z);
}

// --- Mock Data ---
export const NODES: NodeLocation[] = [
  {
    id: "binance",
    name: "Binance",
    lat: 35.6895,
    lng: 139.6917,
    provider: "AWS",
    type: "Exchange",
  }, // Tokyo
  {
    id: "coinbase",
    name: "Coinbase",
    lat: 37.7749,
    lng: -122.4194,
    provider: "AWS",
    type: "Exchange",
  }, // SF
  {
    id: "kraken",
    name: "Kraken",
    lat: 51.5074,
    lng: -0.1278,
    provider: "GCP",
    type: "Exchange",
  }, // London
  {
    id: "aws-use1",
    name: "AWS US-East",
    lat: 38.0336,
    lng: -78.508,
    provider: "AWS",
    type: "Region",
  },
  {
    id: "gcp-euw1",
    name: "GCP Europe",
    lat: 50.8503,
    lng: 4.3517,
    provider: "GCP",
    type: "Region",
  },
  {
    id: "azure-sg",
    name: "Azure SG",
    lat: 1.3521,
    lng: 103.8198,
    provider: "Azure",
    type: "Region",
  },
];

export const INITIAL_LINKS: LinkData[] = [
  { source: "binance", target: "aws-use1", latency: 145, status: "warning" },
  { source: "coinbase", target: "aws-use1", latency: 24, status: "normal" },
  { source: "kraken", target: "gcp-euw1", latency: 12, status: "normal" },
  { source: "kraken", target: "aws-use1", latency: 88, status: "normal" },
  { source: "binance", target: "azure-sg", latency: 35, status: "normal" },
];
