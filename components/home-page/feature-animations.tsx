import type { CSSProperties } from "react";

const dly = (s: string) => ({ "--d": s }) as CSSProperties;

const CSS = `
.fa-play .fa-a {
  animation-duration: 16s;
  animation-delay: var(--d, 0s);
  animation-iteration-count: 1;
  animation-fill-mode: backwards;
  animation-timing-function: cubic-bezier(0.4, 0, 0.2, 1);
}

/* tones (work in light + dark) */
.fa-t1 { background: color-mix(in srgb, var(--lf-muted) 16%, transparent); }
.fa-t2 { background: color-mix(in srgb, var(--lf-muted) 28%, transparent); }
.fa-t3 { background: color-mix(in srgb, var(--lf-muted) 48%, transparent); }
.fa-acc { background: var(--lf-accent-text); }

/* rest positions */
.fa-mid     { transform: translate(9px, 7px); }
.fa-fan-bot { transform: translate(18px, 15px); }
.fa-ring    { opacity: 0; }

/* animation names */
.fa-fan-top  { animation-name: fa-fan-top; }
.fa-fan-bot  { animation-name: fa-fan-bot; }
.fa-edit     { animation-name: fa-edit; transform-origin: left; }
.fa-wipe     { animation-name: fa-wipe; }
.fa-scan     { animation-name: fa-scan; }
.fa-pop      { animation-name: fa-pop; }
.fa-ring     { animation-name: fa-ring; }
.fa-grow     { animation-name: fa-grow; transform-origin: bottom; }
.fp-home     { animation-name: fp-home; }
.fp-trail    { animation-name: fp-trail; }
.fp-draw     { animation-name: fp-draw; }
.fp-plane    { animation-name: fp-plane; }
.fp-visit    { animation-name: fp-visit; }
.fp-ripple   { animation-name: fp-ripple; }
.fa-fade     { animation-name: fa-fade; }
.fa-type     { animation-name: fa-type; transform-origin: left; }
.fa-caret    { animation-name: fa-caret; }
.fa-on .fa-blink { animation: fa-blink 1.1s steps(1) infinite; }

/* Templates: stack fans out, then settles */
@keyframes fa-fan-top {
  0%   { transform: translate(0, 0) rotate(0); }
  8%, 14% { transform: translate(-14px, -12px) rotate(-2deg); }
  21%, 100% { transform: translate(0, 0) rotate(0); }
}
@keyframes fa-fan-bot {
  0%   { transform: translate(18px, 15px) rotate(0); }
  8%, 14% { transform: translate(32px, 26px) rotate(3deg); }
  21%, 100% { transform: translate(18px, 15px) rotate(0); }
}
@keyframes fa-edit {
  0%   { transform: scaleX(1); }
  7%   { transform: scaleX(0.5); }
  14%, 100% { transform: scaleX(1); }
}

/* Analytics: line wipes in, dot pings, bars regrow */
@keyframes fa-wipe {
  0%   { clip-path: inset(-10% -5% -10% 0); opacity: 1; }
  2%   { clip-path: inset(-10% -5% -10% 0); opacity: 0; }
  2.1% { clip-path: inset(-10% 100% -10% 0); opacity: 0; }
  3%   { clip-path: inset(-10% 100% -10% 0); opacity: 1; }
  15%, 100% { clip-path: inset(-10% -5% -10% 0); opacity: 1; }
}
@keyframes fa-scan {
  0%, 3% { left: 0%; opacity: 0; }
  4%, 13% { opacity: 1; }
  15%, 100% { left: 100%; opacity: 0; }
}
@keyframes fa-pop {
  0%   { transform: scale(1); }
  2%, 13% { transform: scale(0); }
  15%  { transform: scale(1.5); }
  17%, 100% { transform: scale(1); }
}
@keyframes fa-ring {
  0%, 14% { opacity: 0; transform: scale(1); }
  14.1%   { opacity: 0.9; transform: scale(1); }
  23%, 100% { opacity: 0; transform: scale(3); }
}
@keyframes fa-grow {
  0%   { transform: scaleY(1); }
  3%   { transform: scaleY(0.08); }
  12%, 100% { transform: scaleY(1); }
}

/* Share: link folds into a paper plane, flies to each platform, lands */
.fa-play .fa-a.fp-linear { animation-timing-function: linear; }
.fp-home { transform-box: fill-box; transform-origin: center; }

@keyframes fp-home {
  0% { transform: scale(1); opacity: 1; }
  1.9%, 23.1% { transform: scale(0.15, 0.5); opacity: 0; }
  24.8% { transform: scale(1.15); opacity: 1; }
  27%, 100% { transform: scale(1); opacity: 1; }
}
@keyframes fp-trail {
  0% { opacity: 0.35; }
  1%, 1.2% { opacity: 0; }
  1.9%, 23% { opacity: 0.8; }
  30%, 100% { opacity: 0.35; }
}
@keyframes fp-visit {
  0% { transform: scale(0.9); color: var(--lf-muted); stroke: var(--lf-border); }
  1.2% { transform: scale(1.3) rotate(-8deg); color: var(--lf-accent-text); stroke: var(--lf-accent-text); }
  3.5%, 100% { transform: scale(1); color: var(--lf-accent-text); stroke: var(--lf-accent-text); }
}
@keyframes fp-ripple {
  0% { transform: scale(1); opacity: 0; }
  0.1% { transform: scale(1); opacity: 0.9; }
  6%, 100% { transform: scale(2); opacity: 0; }
}

/* Blogs: content types in line by line */
@keyframes fa-fade {
  0%   { opacity: 1; }
  2%, 6% { opacity: 0; }
  14%, 100% { opacity: 1; }
}
@keyframes fa-type {
  0%   { transform: scaleX(1); }
  2%, 3% { transform: scaleX(0); }
  14%, 100% { transform: scaleX(1); }
}
@keyframes fa-caret {
  0%   { opacity: 1; }
  2%, 13% { opacity: 0; }
  14%, 100% { opacity: 1; }
}
@keyframes fa-blink { 50% { opacity: 0; } }

@media (prefers-reduced-motion: reduce) {
  .fa-play .fa-a, .fa-on .fa-blink { animation: none !important; }
}
`;

export const FeatureAnimationStyles = () => <style>{CSS}</style>;

export const TemplatesAnimation = () => (
  <div className="absolute inset-0" aria-hidden>
    {/* back: list layout */}
    <div className="fa-a fa-fan-bot absolute left-[17%] top-[14%] h-[62%] w-[58%] overflow-hidden rounded-xl border border-(--lf-border) bg-(--lf-surface)">
      <div className="flex flex-col gap-2.5 p-3">
        {[0, 1, 2].map((r) => (
          <div key={r} className="flex items-center gap-2">
            <div className="fa-t1 size-4 rounded" />
            <div className="fa-t1 h-1.5 flex-1 rounded-full" />
          </div>
        ))}
      </div>
    </div>

    {/* middle: grid layout */}
    <div className="fa-mid absolute left-[17%] top-[14%] h-[62%] w-[58%] overflow-hidden rounded-xl border border-(--lf-border) bg-(--lf-surface)">
      <div className="flex h-full flex-col gap-2 p-3">
        <div className="fa-t2 h-7 rounded-md" />
        <div className="grid flex-1 grid-cols-2 gap-1.5">
          <div className="fa-t1 rounded-md" />
          <div className="fa-t1 rounded-md" />
        </div>
      </div>
    </div>

    {/* front: profile layout */}
    <div className="fa-a fa-fan-top absolute left-[17%] top-[14%] h-[62%] w-[58%] overflow-hidden rounded-xl border border-(--lf-muted)/50 bg-(--lf-surface) shadow-[0_10px_30px_-14px_rgba(0,0,0,0.35)]">
      <div className="flex h-full flex-col gap-2.5 p-3">
        <div className="flex items-center gap-2.5">
          <div className="fa-t2 size-7 shrink-0 rounded-full" />
          <div className="flex-1 space-y-1.5">
            <div className="fa-a fa-edit fa-t3 h-1.5 w-2/3 rounded-full" />
            <div className="fa-t1 h-1 w-1/3 rounded-full" />
          </div>
        </div>
        <div className="space-y-1.5">
          <div className="fa-t1 h-1 w-full rounded-full" />
          <div className="fa-t1 h-1 w-5/6 rounded-full" />
          <div className="fa-t1 h-1 w-2/3 rounded-full" />
        </div>
        <div className="mt-auto grid grid-cols-3 gap-1.5">
          <div className="fa-t1 h-6 rounded" />
          <div className="fa-t1 h-6 rounded" />
          <div className="fa-t1 h-6 rounded" />
        </div>
      </div>
    </div>
  </div>
);

const PTS: [number, number][] = [
  [0, 31], [11, 27], [22, 29], [33, 21], [44, 23],
  [55, 15], [66, 18], [77, 10], [88, 12], [96, 5],
];

const smooth = (pts: [number, number][]) => {
  let d = `M${pts[0][0]},${pts[0][1]}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] ?? pts[i];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[i + 2] ?? p2;
    const c1x = p1[0] + (p2[0] - p0[0]) / 6;
    const c1y = p1[1] + (p2[1] - p0[1]) / 6;
    const c2x = p2[0] - (p3[0] - p1[0]) / 6;
    const c2y = p2[1] - (p3[1] - p1[1]) / 6;
    d += ` C${c1x.toFixed(2)},${c1y.toFixed(2)} ${c2x.toFixed(2)},${c2y.toFixed(2)} ${p2[0]},${p2[1]}`;
  }
  return d;
};

const LINE = smooth(PTS);
const AREA = `${LINE} L96,40 L0,40 Z`;
const LAST = PTS[PTS.length - 1];

const BARS = [34, 48, 40, 58, 46, 66, 54, 72, 62, 80, 70, 92];

export const AnalyticsAnimation = () => (
  <div className="absolute inset-0 flex flex-col gap-4 p-4 sm:p-5" aria-hidden>
    {/* header skeleton (no values) */}
    <div className="flex items-center justify-between">
      <div className="space-y-1.5">
        <div className="fa-t1 h-1.5 w-12 rounded-full" />
        <div className="fa-t3 h-3 w-20 rounded-full" />
      </div>
      <div className="fa-t2 h-4 w-9 rounded-full" />
    </div>

    {/* line chart */}
    <div className="relative min-h-0 flex-1">
      <div className="fa-a fa-wipe absolute inset-0" style={dly("0.1s")}>
        <svg
          viewBox="0 0 100 40"
          preserveAspectRatio="none"
          className="absolute inset-0 h-full w-full overflow-visible"
        >
          <defs>
            <linearGradient id="fa-area" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" style={{ stopColor: "var(--lf-muted)", stopOpacity: 0.28 }} />
              <stop offset="100%" style={{ stopColor: "var(--lf-muted)", stopOpacity: 0 }} />
            </linearGradient>
          </defs>
          {[10, 20, 30].map((y) => (
            <line
              key={y}
              x1="0"
              x2="100"
              y1={y}
              y2={y}
              stroke="var(--lf-border)"
              strokeWidth="1"
              strokeDasharray="2 4"
              vectorEffect="non-scaling-stroke"
            />
          ))}
          <path d={AREA} fill="url(#fa-area)" />
          <path
            d={LINE}
            fill="none"
            stroke="var(--lf-muted)"
            strokeWidth="1.6"
            strokeLinecap="round"
            strokeLinejoin="round"
            vectorEffect="non-scaling-stroke"
          />
        </svg>
      </div>

      {/* scan cursor riding the wipe edge */}
      <span
        className="fa-a fa-scan absolute inset-y-0 w-px bg-(--lf-accent-text)/60 opacity-0"
        style={dly("0.1s")}
      />

      {/* end dot + pulse ring */}
      <span
        className="absolute size-2 -translate-x-1/2 -translate-y-1/2"
        style={{ left: `${LAST[0]}%`, top: `${(LAST[1] / 40) * 100}%` }}
      >
        <span
          className="fa-a fa-ring absolute inset-0 rounded-full border border-(--lf-accent-text)"
          style={dly("0.1s")}
        />
        <span
          className="fa-a fa-pop block size-full rounded-full border-[1.5px] border-(--lf-accent-text) bg-(--lf-surface)"
          style={dly("0.1s")}
        />
      </span>
    </div>

    {/* bars */}
    <div className="flex h-[26%] items-end gap-1.5">
      {BARS.map((h, i) => (
        <div
          key={i}
          className={`fa-a fa-grow flex-1 rounded-t-sm ${
            i === BARS.length - 1 ? "fa-acc" : "fa-t2"
          }`}
          style={{ height: `${h}%`, ...dly(`${0.9 + i * 0.06}s`) }}
        />
      ))}
    </div>
  </div>
);

/* ---------- Publish: paper plane flight ---------- */
type Pt = [number, number];

const HOME: Pt = [150, 112];

// the route, in order. Edit these to reshape the flight.
const ROUTE: Pt[] = [
  HOME, [96, 96], [48, 50], [88, 30], [128, 48], [162, 72], [180, 48], [158, 30],
  [142, 52], [172, 72], [214, 68], [252, 46], [274, 100], [250, 154], [200, 174],
  [150, 156], [100, 174], [50, 154], [40, 112], [90, 98], HOME,
];

const STOPS = [
  { at: 2, label: "𝕏" },
  { at: 11, label: "in" },
  { at: 13, label: "↗" },
  { at: 17, label: "@" },
];

const STEPS = 16; // points per route segment
const TAKEOFF = 0.3; // seconds
const FLIGHT = 3.4; // seconds
const CYCLE = 16; // must match .fa-play .fa-a duration

// smooth curve through the route (Catmull-Rom)
const FLY: Pt[] = [HOME];
for (let i = 0; i < ROUTE.length - 1; i++) {
  const p0 = ROUTE[i - 1] ?? ROUTE[i];
  const p1 = ROUTE[i];
  const p2 = ROUTE[i + 1];
  const p3 = ROUTE[i + 2] ?? p2;
  for (let j = 1; j <= STEPS; j++) {
    const t = j / STEPS;
    const at = (k: 0 | 1) =>
      0.5 *
      (2 * p1[k] +
        (p2[k] - p0[k]) * t +
        (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * t * t +
        (3 * p1[k] - p0[k] - 3 * p2[k] + p3[k]) * t * t * t);
    FLY.push([at(0), at(1)]);
  }
}

// distance travelled at each point, from 0 to 1
const DIST = [0];
for (let i = 1; i < FLY.length; i++) {
  DIST.push(DIST[i - 1] + Math.hypot(FLY[i][0] - FLY[i - 1][0], FLY[i][1] - FLY[i - 1][1]));
}
const TOTAL = DIST[DIST.length - 1];
const FRAC = DIST.map((d) => d / TOTAL);
const TRAIL = "M" + FLY.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" L");

const ease = (u: number) => u - (0.6 * Math.sin(2 * Math.PI * u)) / (2 * Math.PI);
const pct = (u: number) => (((TAKEOFF + u * FLIGHT) / CYCLE) * 100).toFixed(3);

// when (in seconds) the plane reaches a route point
const arrival = (routeIndex: number) => {
  const target = FRAC[routeIndex * STEPS];
  let u = 0;
  while (u < 1 && ease(u) < target) u += 0.002;
  return TAKEOFF + u * FLIGHT;
};

// plane position and trail length share the same clock, so they stay in sync
const buildFlight = () => {
  let plane = "";
  let draw = "";
  let i = 1;
  let prevAngle: number | null = null;
  for (let n = 0; n <= 100; n++) {
    const u = n / 100;
    const s = Math.min(ease(u), 1);
    while (i < FLY.length - 1 && FRAC[i] < s) i++;
    const [ax, ay] = FLY[i - 1];
    const [bx, by] = FLY[i];
    const f = (s - FRAC[i - 1]) / (FRAC[i] - FRAC[i - 1] || 1);
    let angle = (Math.atan2(by - ay, bx - ax) * 180) / Math.PI;
    // keep the angle continuous so the loop doesn't snap backwards
    if (prevAngle !== null) angle += 360 * Math.round((prevAngle - angle) / 360);
    prevAngle = angle;
    const move = `translate(${(ax + (bx - ax) * f).toFixed(1)}px, ${(ay + (by - ay) * f).toFixed(1)}px) rotate(${angle.toFixed(1)}deg)`;
    if (n === 0) plane += `0% { transform: ${move}; opacity: 0; }`;
    plane += `${pct(u)}% { transform: ${move}; opacity: 1; }`;
    draw += `${pct(u)}% { stroke-dashoffset: ${(1 - s).toFixed(4)}; }`;
    if (n === 100) plane += `24%, 100% { transform: ${move}; opacity: 0; }`;
  }
  return `
    @keyframes fp-plane { ${plane} }
    @keyframes fp-draw { 0%, 1% { stroke-dashoffset: 0; } 1.2% { stroke-dashoffset: 1; } ${draw} 100% { stroke-dashoffset: 0; } }
  `;
};

const FLIGHT_CSS = buildFlight();

export const PublishAnimation = () => (
  <div className="absolute inset-0" aria-hidden>
    <style>{FLIGHT_CSS}</style>
    <svg viewBox="0 0 300 200" className="absolute inset-0 h-full w-full">
      <defs>
        <mask id="fp-reveal" maskUnits="userSpaceOnUse" x="0" y="0" width="300" height="200">
          <path
            d={TRAIL}
            className="fa-a fp-draw fp-linear"
            fill="none"
            stroke="#fff"
            strokeWidth="6"
            pathLength={1}
            strokeDasharray="1 2"
          />
        </mask>
      </defs>

      {/* dotted flight trail */}
      <g mask="url(#fp-reveal)">
        <path
          d={TRAIL}
          className="fa-a fp-trail"
          fill="none"
          stroke="var(--lf-accent-text)"
          strokeWidth="1.5"
          strokeDasharray="1 5"
          strokeLinecap="round"
          opacity="0.35"
        />
      </g>

      {/* platforms: light up as the plane arrives */}
      {STOPS.map(({ at, label }) => {
        const delay = dly(`${arrival(at).toFixed(2)}s`);
        return (
          <g key={label} transform={`translate(${ROUTE[at][0]} ${ROUTE[at][1]})`}>
            <circle r="16" className="fa-a fp-ripple" fill="none" stroke="var(--lf-accent-text)" opacity="0" style={delay} />
            <g className="fa-a fp-visit" stroke="var(--lf-accent-text)" style={{ color: "var(--lf-accent-text)", ...delay }}>
              <circle r="16" fill="var(--lf-surface)" />
              <text textAnchor="middle" dominantBaseline="central" fontSize="13" fontWeight="600" fill="currentColor" stroke="none">
                {label}
              </text>
            </g>
          </g>
        );
      })}

      {/* your link, where the plane takes off and lands */}
      <g className="fa-a fp-home">
        <rect x={HOME[0] - 44} y={HOME[1] - 13} width="88" height="26" rx="13" fill="var(--lf-surface)" stroke="var(--lf-muted)" strokeOpacity="0.5" />
        <text x={HOME[0]} y={HOME[1]} textAnchor="middle" dominantBaseline="central" fontSize="10.5" fill="var(--lf-ink)">
          lazyfolio/you
        </text>
      </g>

      {/* paper plane */}
      <g className="fa-a fp-plane fp-linear" opacity="0">
        <path d="M13 0 -10 -10 -4 0 -10 10Z" fill="var(--lf-surface)" stroke="var(--lf-accent-text)" strokeWidth="1.5" strokeLinejoin="round" />
        <path d="M13 0H-4" stroke="var(--lf-accent-text)" strokeWidth="1.2" />
      </g>
    </svg>
  </div>
);

const TypeLine = ({
  w,
  d,
  h = "h-1.5",
  tone = "fa-t1",
}: {
  w: string;
  d: string;
  h?: string;
  tone?: string;
}) => (
  <div
    className={`fa-a fa-type ${h} ${tone} rounded-full`}
    style={{ width: w, ...dly(d) }}
  />
);

export const DomainAnimation = () => (
  <div className="absolute inset-0" aria-hidden>
    <div className="absolute inset-x-[9%] bottom-0 top-5 flex flex-col gap-3 overflow-hidden rounded-t-xl border border-b-0 border-(--lf-border) bg-(--lf-surface) p-3.5">
      <div
        className="fa-a fa-fade fa-t1 flex h-[72px] shrink-0 items-center justify-center rounded-lg"
        style={dly("0s")}
      >
        <svg viewBox="0 0 40 20" className="h-5 text-(--lf-muted)/60" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round">
          <path d="M2 18 12 6l8 12M15 18l9-9 10 9" />
        </svg>
      </div>

      <div className="flex flex-col gap-2">
        <TypeLine w="66%" h="h-2.5" tone="fa-t3" d="0.25s" />
        <div className="mt-1 flex flex-col gap-2">
          <TypeLine w="100%" d="0.7s" />
          <TypeLine w="92%" d="1s" />
          <TypeLine w="97%" d="1.3s" />
          <div className="relative">
            <TypeLine w="58%" d="1.6s" />
            <span
              className="fa-a fa-caret absolute top-1/2 -translate-y-1/2"
              style={{ left: "calc(58% + 4px)", ...dly("1.6s") }}
            >
              <span className="fa-blink block h-2.5 w-px bg-(--lf-accent-text)" />
            </span>
          </div>
        </div>
      </div>
    </div>
  </div>
);