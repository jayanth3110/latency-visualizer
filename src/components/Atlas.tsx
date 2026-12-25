import { NODES, type LinkData } from "../utils/data";
import { routeId } from "../utils/metrics";

const cities: Record<string, string> = {
  binance: "Tokyo",
  coinbase: "San Francisco",
  kraken: "London",
  "aws-use1": "Virginia",
  "gcp-euw1": "Brussels",
  "azure-sg": "Singapore",
};
const sites = NODES.map((n) => ({
  ...n,
  x: 540 + n.lng * 3,
  y: 270 - n.lat * 3,
}));
const site = (id: string) => sites.find((n) => n.id === id)!;
function arc(l: LinkData) {
  const a = site(l.source),
    b = site(l.target);
  const rise = Math.min(223, Math.max(29, Math.abs(a.x - b.x) * 0.39));
  return (
    "M" +
    a.x +
    " " +
    a.y +
    " Q" +
    (a.x + b.x) / 2 +
    " " +
    (Math.min(a.y, b.y) - rise) +
    " " +
    b.x +
    " " +
    b.y
  );
}
export default function Atlas({
  links,
  regions,
  heat,
  select,
}: {
  links: LinkData[];
  regions: boolean;
  heat: boolean;
  select: (id: string) => void;
}) {
  return (
    <svg
      className="atlas"
      viewBox="0 0 1080 490"
      aria-label="Exchange and region map"
    >
      <defs>
        <pattern
          id="lines"
          width="90"
          height="90"
          patternUnits="userSpaceOnUse"
        >
          <path
            d="M90 0 H0 V90"
            fill="none"
            stroke="var(--rule)"
            strokeWidth="1.3"
          />
        </pattern>
        <mask id="land">
          <image href="/land.png" width="1080" height="540" />
        </mask>
      </defs>
      <rect width="1080" height="490" fill="url(#lines)" />
      <rect width="1080" height="490" mask="url(#land)" fill="var(--land)" />
      {[90, 270, 450, 630, 810, 990].map((x, i) => (
        <text
          key={x}
          x={x}
          y={481}
          textAnchor="middle"
          fill="var(--muted)"
          fontSize="11"
        >
          {Math.abs(150 - i * 60)}°{i < 3 ? "W" : "E"}
        </text>
      ))}
      {links.map((l) => (
        <g
          key={routeId(l)}
          style={{
            color: heat
              ? "hsl(" + Math.max(0, 150 - l.latency) + ",80%,42%)"
              : l.status === "critical"
                ? "var(--red)"
                : "var(--hot)",
          }}
        >
          <path d={arc(l)} stroke="currentColor" strokeWidth="2" fill="none" />
          <circle
            r="4.5"
            fill="currentColor"
            stroke="var(--paper)"
            strokeWidth="1.5"
          >
            <animateMotion
              dur={l.status === "critical" ? "1.5s" : "4s"}
              repeatCount="indefinite"
              path={arc(l)}
            />
          </circle>
        </g>
      ))}
      {sites.map((n) => {
        const exchange = n.type === "Exchange";
        if (
          (!exchange && !regions) ||
          !links.some((l) => l.source === n.id || l.target === n.id)
        )
          return null;
        const dir = n.id === "kraken" ? -1 : 1;
        return (
          <g
            key={n.id}
            transform={"translate(" + n.x + " " + n.y + ")"}
            className="site"
            role="button"
            aria-label={n.name}
            tabIndex={0}
            onClick={() => select(n.id)}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                select(n.id);
              }
            }}
          >
            <circle r="13" fill="transparent" />
            {exchange ? (
              <circle
                r="6"
                stroke="var(--paper)"
                strokeWidth="2"
                fill="var(--ink)"
              />
            ) : (
              <rect
                x="-5"
                y="-5"
                width="10"
                height="10"
                fill="var(--paper)"
                stroke="var(--ink)"
                strokeWidth="2.5"
              />
            )}
            <text
              y={n.id === "aws-use1" ? 51 : dir * 22 + 5}
              textAnchor="middle"
              stroke="var(--paper)"
              strokeWidth="5"
              paintOrder="stroke"
              fill="var(--ink)"
              fontSize="16"
              fontWeight="600"
            >
              {cities[n.id]}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
