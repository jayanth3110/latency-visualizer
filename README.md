# Latency Visualizer

[Open the live dashboard](https://latency-visualizer-psi-woad.vercel.app)

Interactive Next.js 16 dashboard with React Three Fiber and Recharts. Use Node 22.16+ or Node 24. Run npm ci, npm test, npm run lint and npm run build. Start locally with npm run dev or serve the production build with npm start.

## Simulated network

Five illustrative routes connect exchanges to cloud destinations. The provider selector matches destinations. Choose a route or click a marker to narrow the chart and export. Hiding region markers keeps the routes visible. The comparison always includes all destinations. The heatmap colors each marker by its slowest visible route.

Every two seconds the simulator adds bounded jitter and occasional spikes to fixed baselines. Packet loss is independently simulated for batches of 100 packets per route. These numbers do not measure exchange infrastructure. Pause to scrub through up to 300 snapshots and resume to return to the newest data.

## HTTP monitoring

Start probe measures browser round-trip time to this deployment's uncached /api/probe every five seconds. This includes server overhead. A timeout after four seconds or any response other than 204 counts as a failed request. Failures are not network packet loss. Monitoring runs only with the page open, pauses during replay and skips hidden tabs. HTTP history stays separate from the replay cursor. The last 120 checks and simulation history persist locally in this browser when storage is available. CSV timestamps use UTC.

Percentiles use nearest rank over successful samples. Jitter is the mean absolute change across adjacent successful samples. The route chart uses the arithmetic mean of selected routes per frame. Warning begins above 100 ms and critical above 150 ms. Recharts spaces samples uniformly, including across gaps in monitoring.

No API credentials or language model calls are required. The default flat map and optional globe use local dotted maps derived from Natural Earth via world-atlas (see public/atlas-license.txt). Deploy with a Next.js server runtime for the probe endpoint.
