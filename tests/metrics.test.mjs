import test from "node:test";
import assert from "node:assert/strict";
import {
  stats,
  mean,
  simulate,
  filterRoutes,
  status,
} from "../src/utils/metrics.ts";
import { NODES, INITIAL_LINKS } from "../src/utils/data.ts";

test("provider filters use destination, retaining cross-cloud routes", () => {
  assert.equal(
    filterRoutes(INITIAL_LINKS, NODES, "Azure")[0].source,
    "binance",
  );
  assert.equal(filterRoutes(INITIAL_LINKS, NODES, "AWS").length, 3);
});
test("nearest ranks and jitter exclude failed checks without bridging gaps", () => {
  assert.deepEqual(stats([10, 20, null, 100, 104]), {
    p50: 20,
    p95: 104,
    p99: 104,
    jitter: 7,
    failures: 1,
  });
  assert.equal(stats([null]).p99, null);
  assert.equal(mean([]), null);
});
test("percentiles differ on 100 samples", () => {
  const result = stats(Array.from({ length: 100 }, (_, i) => 100 - i));
  assert.deepEqual([result.p50, result.p95, result.p99], [50, 95, 99]);
});
test("simulation preserves baseline and derives state from the same sample", () => {
  const sample = simulate(INITIAL_LINKS, () => 0);
  assert.equal(INITIAL_LINKS[0].latency, 145);
  assert.equal(sample[0].status, "critical");
  assert.equal(mean(sample.map((l) => l.latency)), 171);
  assert.deepEqual([100, 101, 150, 151].map(status), [
    "normal",
    "warning",
    "warning",
    "critical",
  ]);
});
