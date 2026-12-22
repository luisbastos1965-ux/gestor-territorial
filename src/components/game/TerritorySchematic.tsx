"use client";

import { useEffect, useState } from "react";
import { Compass } from "lucide-react";
import { INDICATORS_META, ScenarioCard } from "@/data/scenarios";
import type { IndicatorsState } from "@/lib/territoryEngine";

const COAST_LINE =
  "M262,0 C240,45 286,85 254,129 L250,153 C278,175 240,195 256,220";
const DUNES =
  COAST_LINE +
  " L292,220 C274,196 308,174 282,155 L284,127 C314,88 270,42 296,0 Z";

const ZONE_SHAPES = {
  coast:
    "M0,0 H296 C270,42 314,88 284,127 L282,155 C308,174 274,196 292,220 H0 Z",
  basin:
    "M296,0 H640 C590,60 620,140 560,220 H292 C274,196 308,174 282,155 L284,127 C314,88 270,42 296,0 Z",
  interior: "M640,0 H900 V220 H560 C620,140 590,60 640,0 Z",
};

const FOCUS = {
  coast: { x: 258, y: 141, label: "Estuário e costa" },
  basin: { x: 470, y: 112, label: "Bacia do rio" },
  interior: { x: 770, y: 112, label: "Maciço e energia" },
};

const TOWERS = [
  [820, 66],
  [690, 48],
  [560, 68],
  [430, 56],
  [316, 74],
];

const STATE_LABEL = { ok: "estável", warn: "em vigilância", crit: "em risco" };
const STATE_DOT = {
  ok: "bg-teal-600",
  warn: "bg-amber-500",
  crit: "bg-rose-600",
};

function level(v: number): keyof typeof STATE_LABEL {
  return v <= 25 ? "crit" : v < 40 ? "warn" : "ok";
}

const ZONES = [
  { id: "coast", name: "ZEE e litoral", key: "waterCoast", area: "left-0 w-[33%]" },
  {
    id: "basin",
    name: "Bacia e planície",
    key: "social",
    area: "left-[33%] w-[34%]",
  },
  {
    id: "interior",
    name: "Maciço Hespérico",
    key: "energy",
    area: "left-[67%] w-[33%]",
  },
] as const;

const CONTEXTS = [
  { re: /acores|geoterm/, tag: "Açores · geotermia", x: 105, y: 112, azores: true },
  { re: /algarve|arriba/, tag: "Algarve · arribas", x: 262, y: 196 },
  {
    re: /litoral norte|duna|esposende|aveiro/,
    tag: "Litoral Norte · dunas",
    x: 276,
    y: 40,
  },
  {
    re: /albufeira|alqueva|barragem/,
    tag: "Albufeiras · reserva de água",
    x: 545,
    y: 118,
  },
  {
    re: /macico|interior|serra/,
    tag: "Interior · Maciço Hespérico",
    x: 770,
    y: 112,
  },
];

export const TERRITORY_LENSES = [
  ["all", "Visão Geral"],
  ["coast", "Risco Costeiro"],
  ["grid", "Rede & Energia"],
  ["water", "Bacia & Água"],
] as const;

export type TerritoryLens = (typeof TERRITORY_LENSES)[number][0];

const RIVER =
  "M700,62 C650,79 610,128 530,119 C450,110 420,87 359,105 C318,118 300,134 254,129";

export function TerritorySchematic({
  theme,
  indicators,
  year,
  scenarioText,
  lens,
  onLens,
  event,
}: {
  lens: TerritoryLens;
  onLens: (lens: TerritoryLens) => void;
  event?: string;
  scenarioText: string;
  theme: ScenarioCard["theme"];
  indicators: IndicatorsState;
  year: number;
}) {
  const coast = level(indicators.waterCoast);
  const grid = level(indicators.energy);
  const tight = indicators.budget <= 25;
  const zone: keyof typeof FOCUS =
    theme === "Litoral & ZEE"
      ? "coast"
      : theme === "Energia & Geologia"
      ? "interior"
      : "basin";
  const plain = scenarioText
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
  const context = CONTEXTS.find((c) => c.re.test(plain));
  const focus = context
    ? { x: context.x, y: context.y, label: context.tag }
    : FOCUS[zone];
  const [hovered, setHovered] = useState<string | null>(null);
  const [pinned, setPinned] = useState<string | null>(null);
  const [reduced, setReduced] = useState(false);

  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReduced(query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);

  const open = ZONES.find((z) => z.id === (hovered ?? pinned));
  const pos = (x: number, y: number) => ({
    left: `${(x / 900) * 100}%`,
    top: `${(y / 220) * 100}%`,
  });
  const wire =
    grid === "crit" ? "#dc2626" : grid === "warn" ? "#d97706" : "#334155";
  const node =
    grid === "ok" ? "#ffffff" : grid === "warn" ? "#fbbf24" : "#f59e0b";
  const wirePath = TOWERS.map(([x, y], i) =>
    i === 0
      ? `M${x},${y}`
      : `Q${(x + TOWERS[i - 1][0]) / 2},${
          (y + TOWERS[i - 1][1]) / 2 + 12
        } ${x},${y}`
  ).join(" ");

  return (
    <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
      <div className="flex items-center justify-between border-b border-slate-100 px-4 py-2.5">
        <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-500">
          <Compass className="h-3.5 w-3.5 text-teal-700" />
          Esquema Territorial · {year}
        </span>
        <span className="text-[10px] font-semibold text-slate-400">
          Foco: {theme}
        </span>
      </div>

      <div className="flex flex-wrap gap-1 px-4 py-2">
        {TERRITORY_LENSES.map(([value, label]) => (
          <button
            key={value}
            type="button"
            aria-pressed={lens === value}
            onClick={() => onLens(value)}
            className={`rounded-full px-2.5 py-1 text-[11px] font-bold ${
              lens === value
                ? "bg-teal-800 text-white"
                : "bg-slate-100 text-slate-600"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="relative h-40 w-full sm:aspect-[900/220] sm:h-auto">
        <svg
          viewBox="0 0 900 220"
          preserveAspectRatio="none"
          className="absolute inset-0 h-full w-full"
          role="img"
          aria-label={`Esquema do território: costa ${STATE_LABEL[coast]}, rede elétrica ${STATE_LABEL[grid]}. Foco em ${focus.label}.`}
        >
          <defs>
            <linearGradient id="ts-sea" x1="0" x2="1">
              <stop offset="0" stopColor="#155e75" />
              <stop offset="0.55" stopColor="#3b97ab" />
              <stop offset="1" stopColor="#bfe6e4" />
            </linearGradient>
            <linearGradient id="ts-land" x1="0" x2="1">
              <stop offset="0" stopColor="#eef0dc" />
              <stop offset="1" stopColor="#dbe5d0" />
            </linearGradient>
            <linearGradient id="ts-far" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#a9c0bd" />
              <stop offset="1" stopColor="#dbe5d0" />
            </linearGradient>
            <linearGradient id="ts-mid" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#6f9483" />
              <stop offset="1" stopColor="#c3d3bd" />
            </linearGradient>
            <linearGradient id="ts-near" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#3f6b57" />
              <stop offset="1" stopColor="#9db59a" />
            </linearGradient>
          </defs>
          <style>{`
            .ts-flow { animation: ts-flow 0.9s linear infinite; }
            @keyframes ts-flow { to { stroke-dashoffset: -28; } }
            @media (prefers-reduced-motion: reduce) { .ts-flow { animation: none; } }
          `}</style>

          <rect width="900" height="220" fill="url(#ts-land)" />

          <g fill="none" stroke="#7c8f6a" strokeOpacity="0.28">
            <path d="M330,0 C350,40 420,30 480,8 S560,0 590,0" />
            <path d="M322,28 C380,70 460,50 520,30 S600,10 640,14" />
            <path d="M330,190 C390,150 450,175 510,160 S580,150 610,170" />
            <path d="M318,215 C390,175 450,205 520,188 S570,180 590,205" />
            <ellipse cx="385" cy="175" rx="26" ry="9" />
          </g>

          <path
            d="M545,220 C610,170 618,70 676,76 C705,60 725,18 756,44 C782,14 812,4 842,40 C862,24 884,28 900,40 V220 Z"
            fill="url(#ts-far)"
          />
          <path
            d="M575,220 C640,180 645,112 700,110 C725,100 742,66 770,88 C798,72 815,50 842,82 C868,70 884,82 900,86 V220 Z"
            fill="url(#ts-mid)"
          />
          <path
            d="M615,220 C668,200 690,154 725,162 C750,150 770,122 800,148 C835,128 852,116 900,136 V220 Z"
            fill="url(#ts-near)"
          />
          <g fill="none" stroke="#fff" strokeOpacity="0.45">
            <path d="M740,32 L756,44 L764,62 M826,21 L842,40 L846,60" />
            <path d="M752,82 L770,88 L776,108 M826,62 L842,82 L850,104" />
          </g>

          <path
            d={`M0,0 H262 ${COAST_LINE.replace("M262,0", "")} H0 Z`}
            fill="url(#ts-sea)"
          />
          <g fill="none" stroke="#fff" strokeOpacity="0.35">
            <path d="M214,0 C196,50 232,90 205,135 S205,195 208,220" />
            <path d="M160,0 C142,60 172,100 150,145 S150,200 154,220" />
            <path
              d="M62,0 C48,60 76,120 56,220"
              strokeDasharray="7 6"
              strokeOpacity="0.7"
            />
          </g>

          <path
            d={DUNES}
            fill="#ead9a6"
            stroke="#c9ad6a"
            strokeWidth="1"
          />
          <path
            d="M276,20 q6,4 12,0 M272,58 q6,4 12,0 M284,96 q6,4 12,0 M270,182 q6,4 12,0"
            fill="none"
            stroke="#a98d4c"
          />

          <path
            d="M516,122 C524,98 556,100 570,110 C590,116 574,138 552,132 C538,142 512,138 516,122 Z"
            fill="#67b7c4"
          />
          <path
            d="M700,62 C650,79 610,128 530,119 C450,110 420,87 359,105 C318,118 300,134 254,129 L250,153 C300,151 322,127 362,116 C420,98 450,118 530,125 C612,133 652,81 700,63 Z"
            fill={coast === "crit" ? "#e9806e" : "#4aa3b5"}
          />
          <path
            d="M408,94 L396,101 L410,107"
            fill="none"
            stroke="#0f5e6e"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {coast !== "ok" && (
            <g
              fill="none"
              stroke={coast === "crit" ? "#e11d48" : "#f59e0b"}
              strokeLinecap="round"
            >
              <path d={COAST_LINE} strokeWidth="14" strokeOpacity="0.25">
                {coast === "crit" && !reduced && (
                  <animate
                    attributeName="stroke-opacity"
                    values="0.15;0.55;0.15"
                    dur="1.6s"
                    repeatCount="indefinite"
                  />
                )}
              </path>
              <path d={COAST_LINE} strokeWidth="2.5" />
            </g>
          )}

          <path
            d={wirePath}
            fill="none"
            stroke={wire}
            strokeWidth={grid === "ok" ? 1.5 : 2.5}
            strokeDasharray={grid === "ok" ? undefined : "9 5"}
            className={grid === "ok" ? undefined : "ts-flow"}
          />
          {TOWERS.map(([x, y]) => (
            <g key={x}>
              <path
                d={`M${x - 7},${y + 22} L${x},${y} L${x + 7},${y + 22} M${
                  x - 4
                },${y + 13} H${x + 4}`}
                fill="none"
                stroke="#334155"
                strokeWidth="1.2"
              />
              <circle
                cx={x}
                cy={y}
                r="3.5"
                fill={node}
                stroke={wire}
                strokeWidth="1.5"
              />
            </g>
          ))}

          {context?.azores && (
            <g>
              <rect
                x="66"
                y="78"
                width="80"
                height="66"
                rx="8"
                fill="#e8f4f1"
                stroke="#0f5e6e"
                strokeDasharray="4 3"
              />
              <path
                d="M76,130 L98,112 L106,120 L120,98 L138,130 Z"
                fill="#6f9483"
              />
            </g>
          )}

          {(Object.keys(ZONE_SHAPES) as (keyof typeof ZONE_SHAPES)[]).map(
            (key) => (
              <path
                key={key}
                d={ZONE_SHAPES[key]}
                fill="#F4F2EC"
                className="transition-opacity duration-700 motion-reduce:transition-none"
                opacity={key === zone ? 0 : 0.5}
              />
            )
          )}
          {lens !== "all" && (
            <g fill="none" strokeLinecap="round">
              <rect width="900" height="220" fill="#F4F2EC" opacity="0.75" />
              {lens === "coast" && (
                <path d={COAST_LINE} stroke="#e11d48" strokeWidth="9" />
              )}
              {lens === "grid" && (
                <path d={wirePath} stroke="#d97706" strokeWidth="5" />
              )}
              {lens === "grid" &&
                TOWERS.map(([x, y]) => (
                  <circle key={x} cx={x} cy={y} r="7" fill="#fbbf24" />
                ))}
              {lens === "water" && (
                <path d={RIVER} stroke="#0e7490" strokeWidth="9" />
              )}
              {lens === "water" && (
                <ellipse cx="543" cy="120" rx="32" ry="18" fill="#0e7490" />
              )}
            </g>
          )}
        </svg>

        <div className="pointer-events-none absolute inset-0 font-bold text-slate-800 [font-size:clamp(9px,1.4vw,11px)]">
          {tight && (
            <span className="absolute right-2 top-2 rounded border border-dashed border-amber-600 bg-amber-50 px-1.5 py-0.5 text-amber-900">
              Contenção orçamental
            </span>
          )}
          <span
            className="absolute -translate-x-1/2 -translate-y-1/2"
            style={pos(focus.x, focus.y)}
          >
            <span className="absolute -inset-1.5 animate-ping rounded-full border-2 border-slate-900/50 motion-reduce:animate-none" />
            <span className="block h-3 w-3 rounded-full border-2 border-white bg-slate-900 shadow" />
          </span>
          <span
            className="absolute -translate-x-1/2 -translate-y-[calc(100%+12px)] whitespace-nowrap rounded-md bg-slate-900 px-2 py-1 text-white shadow-md"
            style={pos(focus.x, focus.y)}
          >
            {focus.label}
          </span>
        </div>

        {ZONES.map((z) => (
          <button
            key={z.id}
            type="button"
            aria-pressed={pinned === z.id}
            onClick={() => setPinned(pinned === z.id ? null : z.id)}
            onPointerEnter={(e) => e.pointerType === "mouse" && setHovered(z.id)}
            onPointerLeave={(e) => {
              if (e.pointerType !== "mouse") return;
              setHovered(null);
              setPinned(null);
              e.currentTarget.blur();
            }}
            className={`absolute inset-y-0 flex items-end justify-center pb-1.5 outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-teal-700 ${z.area}`}
          >
            <span className="rounded-full border border-white/50 bg-white/45 px-2 py-0.5 text-[10px] font-semibold text-slate-700 backdrop-blur-sm">
              {z.name}
            </span>
          </button>
        ))}
        {event && (
          <span
            role="status"
            className="pointer-events-none absolute right-2 top-9 rounded-full bg-slate-900 px-2.5 py-1 text-[10px] font-bold text-white shadow-md"
          >
            {event}
          </span>
        )}
        {context && (
          <span className="pointer-events-none absolute left-2 top-2 rounded-full bg-white/60 px-2 py-0.5 text-[10px] font-semibold text-slate-700 backdrop-blur-sm">
            {context.tag}
          </span>
        )}
      </div>

      {open && (
        <p
          className="border-t border-slate-100 bg-teal-50/50 px-4 py-2 text-xs text-slate-700"
          aria-live="polite"
        >
          <span className="font-bold text-teal-800">Inspeção manual</span> ·{" "}
          <strong>{open.name}</strong> · {INDICATORS_META[open.key].label}:{" "}
          {indicators[open.key]}%. Margem até 0%:{" "}
          <strong>{indicators[open.key]} pts</strong>
          {indicators[open.key] <= 25 ? " (zona crítica)." : "."}
        </p>
      )}

      <div className="flex flex-wrap gap-x-4 gap-y-1 border-t border-slate-100 px-4 py-2 text-[11px] text-slate-600">
        {(
          [
            ["Costa", coast],
            ["Rede", grid],
          ] as const
        ).map(([name, state]) => (
          <span key={name} className="inline-flex items-center gap-1.5">
            <span className={`h-2 w-2 rounded-full ${STATE_DOT[state]}`} />
            {name}: <strong>{STATE_LABEL[state]}</strong>
          </span>
        ))}
        <span className="sm:ml-auto">
          Foco do despacho: <strong>{focus.label}</strong>
        </span>
      </div>
    </div>
  );
}
