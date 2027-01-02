import { GLYPHS } from "@/lib/constants/sections";

const GUIDES = [["cap height", 30.8], ["x-height", 97.8], ["baseline", 290], ["descender", 363.8]] as const;

const mix = (pct: number) => `color-mix(in srgb, var(--lf-ink) ${pct}%, var(--lf-surface))`;
const hair = { vectorEffect: "non-scaling-stroke" as const };

const FooterWordmark = () => (
  <div aria-hidden="true" className="w-full select-none overflow-hidden">
    <svg viewBox="0 0 1280 440" fill="none" className="mx-auto block h-auto w-full max-w-7xl overflow-visible">
      <defs>
        <pattern id="lf-hatch" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <path d="M0 0V7" stroke="var(--lf-accent)" strokeOpacity="0.45" />
        </pattern>
      </defs>

      <g style={{ stroke: mix(16) }}>
        {GUIDES.map(([label, y]) => (
          <path key={label} {...hair} d={`M-2000 ${y}H3280`} />
        ))}
        {[...GLYPHS.map((g) => g.x), 1180].map((x) => (
          <path key={x} {...hair} strokeDasharray="3 5" d={`M${x} 14V406`} />
        ))}
      </g>

      <g style={{ fill: mix(55) }} fontSize="11" className="max-sm:hidden">
        {GUIDES.map(([label, y]) => (
          <text key={label} x="44" y={y - 5}>{label}</text>
        ))}
        {GLYPHS.map((g) => (
          <text key={g.x} x={g.x + g.w / 2} y="401" textAnchor="middle">{g.adv}</text>
        ))}
      </g>


      {GLYPHS.map((g, i) => {
        const pinned = i === 4; 
        const reveal = pinned
          ? ""
          : "opacity-0 transition-opacity duration-300 group-hover/glyph:opacity-100 motion-reduce:transition-none";
        return (
          <g key={i} className="group/glyph">
            <rect x={g.x} y="14" width={g.w} height="370" fill="transparent" />
            {g.oval && (
              <g className="stroke-(--lf-accent)" strokeOpacity="0.6">
                <ellipse {...hair} cx={g.oval[0]} cy={g.oval[1]} rx={g.oval[2] + 9} ry={g.oval[3] + 9} strokeDasharray="2 4" />
                <path {...hair} d={`M${g.oval[0] - 7} ${g.oval[1]}h14M${g.oval[0]} ${g.oval[1] - 7}v14`} />
              </g>
            )}
            <path d={g.d} fill="url(#lf-hatch)" className="opacity-0 transition-opacity duration-300 group-hover/glyph:opacity-100" />
            <path {...hair} d={g.d} strokeWidth="1.2" className="stroke-(--lf-ink)" />
            <path {...hair} d={g.anchors} className="fill-(--lf-surface)" style={{ stroke: mix(50) }} />
            <g className={reveal}>
              <path {...hair} d={g.handles} className="stroke-(--lf-accent)" />
              <path d={g.knobs} className="fill-(--lf-accent)" />
              <path {...hair} d={g.anchors} className="fill-(--lf-surface) stroke-(--lf-accent)" />
            </g>
          </g>
        );
      })}

      <circle cx="1206" cy="278" r="11" className="fill-(--lf-accent)" />

      <path {...hair} className="stroke-(--lf-muted)" d="M130 420H1180M130 412V428M1180 412V428" />
    </svg>
  </div>
);

export default FooterWordmark;