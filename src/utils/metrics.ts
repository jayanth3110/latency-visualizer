import type { LinkData, NodeLocation } from "./data";

export type Frame = { time: number; links: LinkData[] };
export type Check = { time: number; ms: number | null };
export const routeId = (l: LinkData) => l.source + "/" + l.target;
export const status = (ms: number) =>
  ms > 150 ? "critical" : ms > 100 ? "warning" : "normal";

export function simulate(routes: LinkData[], random = Math.random): LinkData[] {
  return routes.map((route) => {
    const latency = Math.max(
      5,
      route.latency +
        Math.round(20 * random() - 10) +
        (random() < 0.02 ? 120 : 0),
    );
    const lostPackets = random() < 0.08 ? Math.ceil(random() * 5) : 0;
    return { ...route, lostPackets, latency, status: status(latency) };
  });
}

export function filterRoutes(
  routes: LinkData[],
  nodes: NodeLocation[],
  provider: string,
) {
  return routes.filter(
    (l) =>
      provider === "All" ||
      nodes.some((n) => n.id === l.target && n.provider === provider),
  );
}

export function mean(values: number[]) {
  return values.length
    ? Math.round(values.reduce((a, b) => a + b, 0) / values.length)
    : null;
}

export function stats(samples: (number | null)[]) {
  const sorted = samples.filter((x) => x !== null).sort((a, b) => a - b);
  const percentile = (p: number) =>
    sorted[Math.ceil(sorted.length * p) - 1] ?? null;
  const differences: number[] = [];
  samples.forEach((x, i) => {
    const prev = samples[i - 1];
    if (x != null && prev != null) differences.push(Math.abs(x - prev));
  });
  return {
    p50: percentile(0.5),
    p95: percentile(0.95),
    p99: percentile(0.99),
    jitter: mean(differences),
    failures: samples.length - sorted.length,
  };
}
