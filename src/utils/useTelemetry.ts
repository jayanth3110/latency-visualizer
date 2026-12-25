import { useEffect, useState } from "react";
import { INITIAL_LINKS } from "./data";
import { simulate, type Frame, type Check } from "./metrics";

const key = "latency-history-v1";

function restore() {
  try {
    const data = JSON.parse(localStorage.getItem(key) || "null");
    if (
      Array.isArray(data?.frames) &&
      Array.isArray(data?.checks) &&
      data.frames.every(
        (f: Frame) =>
          Number.isFinite(f.time) &&
          Array.isArray(f.links) &&
          f.links.length === INITIAL_LINKS.length &&
          f.links.every(
            (l, i) =>
              l.source === INITIAL_LINKS[i].source &&
              l.target === INITIAL_LINKS[i].target &&
              Number.isFinite(l.latency),
          ),
      ) &&
      data.checks.every(
        (c: Check) =>
          Number.isFinite(c.time) && (c.ms === null || Number.isFinite(c.ms)),
      )
    ) {
      return {
        frames: data.frames.slice(-300) as Frame[],
        checks: data.checks.slice(-120) as Check[],
      };
    }
  } catch {
    /* Storage may be disabled. */
  }
  return { frames: [], checks: [] };
}

export function useTelemetry(paused: boolean, monitoring: boolean) {
  const [history, setHistory] = useState<ReturnType<typeof restore> | null>(
    null,
  );
  useEffect(() => {
    const saved = restore();
    const first = { time: Date.now(), links: INITIAL_LINKS };
    queueMicrotask(() =>
      setHistory({ ...saved, frames: [...saved.frames, first].slice(-300) }),
    );
  }, []);
  useEffect(() => {
    if (!history) return;
    function save() {
      try {
        localStorage.setItem(key, JSON.stringify(history));
      } catch {
        /* Keep in memory. */
      }
    }
    window.addEventListener("pagehide", save);
    save();
    return () => window.removeEventListener("pagehide", save);
  }, [history, paused]);

  useEffect(() => {
    if (paused) return;
    const timer = setInterval(() => {
      if (document.hidden) return;
      const frame = { time: Date.now(), links: simulate(INITIAL_LINKS) };
      setHistory(
        (h) => h && { ...h, frames: [...h.frames, frame].slice(-300) },
      );
    }, 2000);
    return () => clearInterval(timer);
  }, [paused]);

  useEffect(() => {
    if (!monitoring || paused) return;
    const controller = new AbortController();
    async function probe() {
      if (document.hidden) return;
      const start = performance.now();
      let ms = null;
      try {
        const response = await fetch("/api/probe", {
          cache: "no-store",
          signal: AbortSignal.any([
            controller.signal,
            AbortSignal.timeout(4000),
          ]),
        });
        if (response.status === 204) ms = Math.round(performance.now() - start);
      } catch {
        /* Record failed requests as gaps. */
      }
      if (controller.signal.aborted) return;
      const check = { time: Date.now(), ms };
      setHistory(
        (h) => h && { ...h, checks: [...h.checks, check].slice(-120) },
      );
    }
    void probe();
    const timer = setInterval(probe, 5000);
    return () => {
      clearInterval(timer);
      controller.abort();
    };
  }, [monitoring, paused]);
  return history;
}
