"use client";
import dynamic from "next/dynamic";
import { useState } from "react";
import {
  Moon,
  Sun,
  Download,
  Pause,
  Play,
  ArrowRight,
  Radio,
  RotateCcw,
  X,
} from "lucide-react";
import Atlas from "../components/Atlas";
import { INITIAL_LINKS, NODES } from "../utils/data";
import { filterRoutes, mean, routeId } from "../utils/metrics";
import { useTelemetry } from "../utils/useTelemetry";
import Trend, { clock, type Point } from "../components/Trend";

const Globe = dynamic(() => import("../components/GlobeScene"), { ssr: false });
const providers = ["AWS", "GCP", "Azure"];
const node = (id: string) => NODES.find((n) => n.id === id)!;
function download(points: Point[], scope: string) {
  const rows = points.map((p) =>
    [new Date(p.time).toISOString(), scope, p.ms ?? "failed"].join(","),
  );
  const a = document.createElement("a");
  a.href = URL.createObjectURL(
    new Blob([["UTC,series,latency_ms", ...rows].join("\n")], {
      type: "text/csv",
    }),
  );
  a.download = "latency.csv";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

export default function Dashboard() {
  const [provider, setProvider] = useState("All");
  const [selected, setSelected] = useState("");
  const [heat, setHeat] = useState(false);
  const [regions, setRegions] = useState(true);
  const [light, setLight] = useState(true);
  const [flat, setFlat] = useState(true);
  const [cursor, setCursor] = useState<number | null>(null);
  const [monitor, setMonitor] = useState(false);
  const history = useTelemetry(cursor !== null, monitor);
  const frames = history?.frames ?? [];
  const frame = frames[cursor ?? frames.length - 1];
  const routes = filterRoutes(frame?.links ?? INITIAL_LINKS, NODES, provider);
  const visible = routes.filter(
    (l) => !selected || [l.source, l.target, routeId(l)].includes(selected),
  );
  const ids = new Set(visible.map(routeId));
  const packetSamples = visible.filter((l) => l.lostPackets != null);
  const points = frames
    .slice(0, cursor === null ? undefined : cursor + 1)
    .map((f) => ({
      time: f.time,
      ms: mean(
        f.links.filter((l) => ids.has(routeId(l))).map((l) => l.latency),
      ),
    }));
  const focus = NODES.find((n) => n.id === selected);
  const checks = history?.checks ?? [];

  const samples = frames
    .slice(0, cursor === null ? undefined : cursor + 1)
    .slice(-32);
  const averages = providers.map((p) => ({
    name: p,
    ms:
      mean(
        filterRoutes(frame?.links ?? INITIAL_LINKS, NODES, p).map(
          (l) => l.latency,
        ),
      ) ?? 0,
  }));
  return (
    <main className={light ? "" : "dark"}>
      <header>
        <h1>
          <span className="mark" aria-hidden="true">
            <i />
            <i />
            <i />
            <i />
          </span>
          Latency Visualizer
        </h1>
        <span className="mode">
          <i />
          {cursor === null ? "Simulation" : "Replay"}
        </span>
        <time>
          {frame && new Date(frame.time).toISOString().slice(11, 19)} UTC
        </time>
        <button
          className="export"
          aria-label="Export CSV"
          disabled={!points.length}
          onClick={() => download(points, "simulation " + [...ids].join(" "))}
        >
          <Download /> Export CSV
        </button>
        <button onClick={() => setLight(!light)} aria-label="Switch theme">
          {light ? <Moon /> : <Sun />}
        </button>
      </header>
      <div className="workspace">
        <aside>
          <div className="title">
            <h2>Routes</h2>
            <small>
              {routes.length} of {INITIAL_LINKS.length}
            </small>
          </div>
          <nav>
            {["All", ...providers].map((p) => (
              <button
                key={p}
                aria-pressed={provider === p}
                onClick={() => {
                  setProvider(p);
                  setSelected("");
                }}
              >
                {p}
              </button>
            ))}
          </nav>

          <div className="labels">
            <small>Exchange / region</small>
            <small>RTT</small>
          </div>
          {routes.map((l) => {
            const values = samples.map(
              (f) => f.links.find((r) => routeId(l) === routeId(r))!.latency,
            );
            const lo = Math.min(...values),
              span = Math.max(18, Math.max(...values) - lo);
            return (
              <button
                key={routeId(l)}
                className="route"
                aria-pressed={ids.has(routeId(l)) && !!selected}
                onClick={() =>
                  setSelected(selected === routeId(l) ? "" : routeId(l))
                }
              >
                <span>
                  <b>{node(l.source).name}</b>
                  <span className="dest">
                    <ArrowRight />
                    {node(l.target).name}
                  </span>
                </span>
                <svg viewBox="0 0 68 24" aria-hidden="true">
                  <polyline
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.5"
                    points={values
                      .map((v, i) =>
                        [
                          (i * 67) / Math.max(1, values.length - 1),
                          22 - (20 * (v - lo)) / span,
                        ].join(","),
                      )
                      .join(" ")}
                  />
                </svg>
                <b className={l.status}>
                  {l.latency}
                  <small> ms</small>
                </b>
              </button>
            );
          })}
          {selected && (
            <button className="clear" onClick={() => setSelected("")}>
              <X />
              {focus
                ? focus.name + " · " + focus.lat + "°, " + focus.lng + "°"
                : "Clear selection"}
            </button>
          )}
          <div className="providers">
            <h3>Provider averages</h3>
            {averages.map((a) => (
              <div className="compare" key={a.name}>
                <span>{a.name}</span>
                <div>
                  <i
                    style={{
                      width:
                        (a.ms / Math.max(...averages.map((v) => v.ms))) * 100 +
                        "%",
                    }}
                  />
                </div>
                <b>{a.ms} ms</b>
              </div>
            ))}
          </div>
          <div className="loss">
            Packet loss{" "}
            <b>
              {packetSamples.length
                ? (
                    packetSamples.reduce(
                      (sum, l) => sum + (l.lostPackets ?? 0),
                      0,
                    ) / packetSamples.length
                  ).toFixed(1) + "%"
                : "—"}
            </b>
          </div>
        </aside>
        <article>
          <div className="toolbar">
            <div className="switch">
              <button aria-pressed={flat} onClick={() => setFlat(true)}>
                Map
              </button>
              <button aria-pressed={!flat} onClick={() => setFlat(false)}>
                Globe
              </button>
            </div>
            <button aria-pressed={heat} onClick={() => setHeat(!heat)}>
              Heatmap
            </button>
            <button
              aria-pressed={regions}
              onClick={() => {
                setRegions(!regions);
                if (focus?.type === "Region") setSelected("");
              }}
            >
              Regions
            </button>
          </div>
          <div className="plot">
            {flat ? (
              <Atlas
                links={visible}
                regions={regions}
                heat={heat}
                select={setSelected}
              />
            ) : (
              <Globe
                links={visible}
                theme={light ? "light" : "dark"}
                heatmapMode={heat}
                showRegions={regions}
                onNodeClick={setSelected}
              />
            )}
          </div>
          <div className="legend">
            <span>● Exchange</span>
            <span>□ Region</span>
            {heat ? (
              <span>
                0 ms <i /> 160+ ms
              </span>
            ) : (
              <span>Simulated routes</span>
            )}
          </div>
          {visible.some((l) => l.status === "critical") && (
            <p className="critical" role="alert">
              Simulated spike ·{" "}
              {visible
                .filter((l) => l.status === "critical")
                .map((l) => node(l.source).name + " → " + node(l.target).name)
                .join(", ")}
            </p>
          )}
        </article>
        <div className="timeline">
          <Trend
            points={points}
            title={visible.length === 1 ? "Route latency" : "Mean latency"}
          />
          <div className="row replay">
            <button
              aria-label={cursor === null ? "Pause" : "Resume"}
              disabled={!frame}
              onClick={() =>
                setCursor(cursor === null ? frames.length - 1 : null)
              }
            >
              {cursor === null ? <Pause /> : <Play />}
            </button>
            <input
              type="range"
              aria-label="Replay simulated history"
              min={0}
              max={Math.max(0, frames.length - 1)}
              value={cursor ?? Math.max(0, frames.length - 1)}
              onChange={(e) => setCursor(Number(e.target.value))}
            />
            <small>
              {cursor === null ? "Now" : frame && clock(frame.time)}
            </small>
            {cursor !== null && (
              <button
                aria-label="Return to latest"
                onClick={() => setCursor(null)}
              >
                <RotateCcw />
              </button>
            )}
          </div>
        </div>
      </div>
      <footer>
        <section>
          <div className="row">
            <h2>
              <Radio /> HTTP probe
            </h2>
            <button aria-pressed={monitor} onClick={() => setMonitor(!monitor)}>
              {monitor ? "Stop" : "Start probe"}
            </button>
          </div>
          <small>
            Browser → app · every 5 s ·{" "}
            {cursor !== null
              ? "Paused during replay"
              : monitor
                ? "Monitoring"
                : "Stopped"}
          </small>
        </section>
        {!!checks.length && (
          <>
            <Trend points={checks} title="HTTP history · ms" />
            <button onClick={() => download(checks, "HTTP")}>
              Export HTTP
            </button>
          </>
        )}
      </footer>
    </main>
  );
}
