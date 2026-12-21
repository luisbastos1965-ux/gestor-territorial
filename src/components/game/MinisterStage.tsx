"use client";

import { useMemo, useState } from "react";
import {
  Wallet,
  Zap,
  Waves,
  Users,
  RotateCcw,
  AlertTriangle,
  Trophy,
  ChevronRight,
  Undo2,
  ArrowUpRight,
  ArrowDownRight,
  FileText,
  CheckCircle2,
  Minus,
  History,
  Compass,
  Check,
  Clock,
  TrendingUp,
  ShieldAlert,
} from "lucide-react";
import {
  CRISIS_REPORTS,
  DecisionOption,
  INDICATORS_META,
  IndicatorKey,
  SCENARIOS,
  ScenarioCard,
} from "@/data/scenarios";

interface IndicatorsState {
  budget: number;
  energy: number;
  waterCoast: number;
  social: number;
}

interface LogEntry {
  deferred?: boolean;
  year: number;
  round: number;
  headline: string;
  choiceLabel: string;
  impacts: DecisionOption["impacts"];
}

type Phase = "intro" | "playing" | "feedback" | "gameover" | "won";


interface DecisionLogEntry {
  deferred?: boolean;
  year: number;
  round: number;
  theme: ScenarioCard["theme"];
  headline: string;
  choiceLabel: string;
  impacts: DecisionOption["impacts"];
}

const INITIAL_INDICATORS: IndicatorsState = {
  budget: 60,
  energy: 60,
  waterCoast: 60,
  social: 60,
};

const ROUND_YEARS = [
  2025, 2028, 2031, 2034, 2037, 2040, 2043, 2045, 2048, 2050,
];
const TOTAL_ROUNDS = ROUND_YEARS.length;

function clamp(v: number) {
  return Math.max(0, Math.min(100, v));
}

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

const INDICATOR_STYLE: Record<
  IndicatorKey,
  { color: string; bg: string; bar: string; text: string; ring: string }
> = {
  budget: {
    color: "text-amber-700",
    bg: "bg-amber-50",
    bar: "bg-amber-500",
    text: "text-amber-800",
    ring: "border-amber-200",
  },
  energy: {
    color: "text-sky-700",
    bg: "bg-sky-50",
    bar: "bg-sky-500",
    text: "text-sky-800",
    ring: "border-sky-200",
  },
  waterCoast: {
    color: "text-teal-700",
    bg: "bg-teal-50",
    bar: "bg-teal-600",
    text: "text-teal-800",
    ring: "border-teal-200",
  },
  social: {
    color: "text-indigo-700",
    bg: "bg-indigo-50",
    bar: "bg-indigo-500",
    text: "text-indigo-800",
    ring: "border-indigo-200",
  },
};

const THEME_BADGE: Record<ScenarioCard["theme"], string> = {
  "Relevo & Hidrografia": "bg-emerald-50 text-emerald-800 border-emerald-200",
  "Energia & Geologia": "bg-sky-50 text-sky-800 border-sky-200",
  "Litoral & ZEE": "bg-cyan-50 text-cyan-800 border-cyan-200",
};

function IndicatorIcon({
  type,
  className = "h-4 w-4",
}: {
  type: IndicatorKey;
  className?: string;
}) {
  switch (type) {
    case "budget":
      return <Wallet className={className} />;
    case "energy":
      return <Zap className={className} />;
    case "waterCoast":
      return <Waves className={className} />;
    case "social":
      return <Users className={className} />;
  }
}


const COAST_LINE = "M262,0 C240,45 286,85 254,129 L250,153 C278,175 240,195 256,220";
const DUNES =
  COAST_LINE + " L292,220 C274,196 308,174 282,155 L284,127 C314,88 270,42 296,0 Z";

const ZONE_SHAPES = {
  coast: "M0,0 H296 C270,42 314,88 284,127 L282,155 C308,174 274,196 292,220 H0 Z",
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
const STATE_DOT = { ok: "bg-teal-600", warn: "bg-amber-500", crit: "bg-rose-600" };

function level(v: number): keyof typeof STATE_LABEL {
  return v <= 25 ? "crit" : v < 40 ? "warn" : "ok";
}

const ZONES = [
  { id: "coast", name: "ZEE e litoral", key: "waterCoast", area: "left-0 w-[33%]" },
  { id: "basin", name: "Bacia e planície", key: "social", area: "left-[33%] w-[34%]" },
  { id: "interior", name: "Maciço Hespérico", key: "energy", area: "left-[67%] w-[33%]" },
] as const;

// Enquadramento deduzido do texto do despacho (a primeira regra que coincide vence)
const CONTEXTS = [
  { re: /acores|geoterm/, tag: "Açores · geotermia", x: 105, y: 112, azores: true },
  { re: /algarve|arriba/, tag: "Algarve · arribas", x: 262, y: 196 },
  { re: /litoral norte|duna|esposende|aveiro/, tag: "Litoral Norte · dunas", x: 276, y: 40 },
  { re: /albufeira|alqueva|barragem/, tag: "Albufeiras · reserva de água", x: 545, y: 118 },
  { re: /macico|interior|serra/, tag: "Interior · Maciço Hespérico", x: 770, y: 112 },
];

function TerritorySchematic({
  theme,
  indicators,
  year,
  scenarioText,
}: {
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
  const plain = scenarioText.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  const context = CONTEXTS.find((c) => c.re.test(plain));
  const focus = context ? { x: context.x, y: context.y, label: context.tag } : FOCUS[zone];
  const [hovered, setHovered] = useState<string | null>(null);
  const [pinned, setPinned] = useState<string | null>(null);
  const open = ZONES.find((z) => z.id === (hovered ?? pinned));
  const pos = (x: number, y: number) => ({
    left: `${(x / 900) * 100}%`,
    top: `${(y / 220) * 100}%`,
  });
  const wire = grid === "crit" ? "#dc2626" : grid === "warn" ? "#d97706" : "#334155";
  const node = grid === "ok" ? "#ffffff" : grid === "warn" ? "#fbbf24" : "#f59e0b";
  const wirePath = TOWERS.map(([x, y], i) =>
    i === 0
      ? `M${x},${y}`
      : `Q${(x + TOWERS[i - 1][0]) / 2},${(y + TOWERS[i - 1][1]) / 2 + 12} ${x},${y}`
  ).join(" ");

  return (
    <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
      <div className="flex items-center justify-between border-b border-slate-100 px-4 py-2.5">
        <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-500">
          <Compass className="h-3.5 w-3.5 text-teal-700" />
          Esquema Territorial · {year}
        </span>
        <span className="text-[10px] font-semibold text-slate-400">Foco: {theme}</span>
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

          {/* Curvas de nível da planície */}
          <g fill="none" stroke="#7c8f6a" strokeOpacity="0.28">
            <path d="M330,0 C350,40 420,30 480,8 S560,0 590,0" />
            <path d="M322,28 C380,70 460,50 520,30 S600,10 640,14" />
            <path d="M330,190 C390,150 450,175 510,160 S580,150 610,170" />
            <path d="M318,215 C390,175 450,205 520,188 S570,180 590,205" />
            <ellipse cx="385" cy="175" rx="26" ry="9" />
          </g>

          {/* Serra em três planos */}
          <path d="M545,220 C610,170 618,70 676,76 C705,60 725,18 756,44 C782,14 812,4 842,40 C862,24 884,28 900,40 V220 Z" fill="url(#ts-far)" />
          <path d="M575,220 C640,180 645,112 700,110 C725,100 742,66 770,88 C798,72 815,50 842,82 C868,70 884,82 900,86 V220 Z" fill="url(#ts-mid)" />
          <path d="M615,220 C668,200 690,154 725,162 C750,150 770,122 800,148 C835,128 852,116 900,136 V220 Z" fill="url(#ts-near)" />
          <g fill="none" stroke="#fff" strokeOpacity="0.45">
            <path d="M740,32 L756,44 L764,62 M826,21 L842,40 L846,60" />
            <path d="M752,82 L770,88 L776,108 M826,62 L842,82 L850,104" />
          </g>

          {/* Oceano, plataforma continental e ZEE */}
          <path d={`M0,0 H262 ${COAST_LINE.replace("M262,0", "")} H0 Z`} fill="url(#ts-sea)" />
          <g fill="none" stroke="#fff" strokeOpacity="0.35">
            <path d="M214,0 C196,50 232,90 205,135 S205,195 208,220" />
            <path d="M160,0 C142,60 172,100 150,145 S150,200 154,220" />
            <path d="M62,0 C48,60 76,120 56,220" strokeDasharray="7 6" strokeOpacity="0.7" />
          </g>

          {/* Faixa dunar */}
          <path d={DUNES} fill="#ead9a6" stroke="#c9ad6a" strokeWidth="1" />
          <path d="M276,20 q6,4 12,0 M272,58 q6,4 12,0 M284,96 q6,4 12,0 M270,182 q6,4 12,0" fill="none" stroke="#a98d4c" />

          {/* Albufeira e rio (largura crescente até ao estuário) */}
          <path d="M516,122 C524,98 556,100 570,110 C590,116 574,138 552,132 C538,142 512,138 516,122 Z" fill="#67b7c4" />
          <path
            d="M700,62 C650,79 610,128 530,119 C450,110 420,87 359,105 C318,118 300,134 254,129 L250,153 C300,151 322,127 362,116 C420,98 450,118 530,125 C612,133 652,81 700,63 Z"
            fill={coast === "crit" ? "#e9806e" : "#4aa3b5"}
          />
          <path d="M408,94 L396,101 L410,107" fill="none" stroke="#0f5e6e" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />

          {/* Estado da costa */}
          {coast !== "ok" && (
            <g fill="none" stroke={coast === "crit" ? "#e11d48" : "#f59e0b"} strokeLinecap="round">
              <path d={COAST_LINE} strokeWidth="14" strokeOpacity="0.25">
                {coast === "crit" && (
                  <animate attributeName="stroke-opacity" values="0.15;0.55;0.15" dur="1.6s" repeatCount="indefinite" />
                )}
              </path>
              <path d={COAST_LINE} strokeWidth="2.5" />
            </g>
          )}

          {/* Rede elétrica */}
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
              <path d={`M${x - 7},${y + 22} L${x},${y} L${x + 7},${y + 22} M${x - 4},${y + 13} H${x + 4}`} fill="none" stroke="#334155" strokeWidth="1.2" />
              <circle cx={x} cy={y} r="3.5" fill={node} stroke={wire} strokeWidth="1.5" />
            </g>
          ))}

          {context?.azores && (
            <g>
              <rect x="66" y="78" width="80" height="66" rx="8" fill="#e8f4f1" stroke="#0f5e6e" strokeDasharray="4 3" />
              <path d="M76,130 L98,112 L106,120 L120,98 L138,130 Z" fill="#6f9483" />
            </g>
          )}

          {/* Véu sobre as zonas fora de foco */}
          {(Object.keys(ZONE_SHAPES) as (keyof typeof ZONE_SHAPES)[]).map((key) => (
            <path
              key={key}
              d={ZONE_SHAPES[key]}
              fill="#F4F2EC"
              className="transition-opacity duration-700"
              opacity={key === zone ? 0 : 0.5}
            />
          ))}
        </svg>

        {/* Rótulos e callout em HTML: não distorcem e mantêm-se legíveis */}
        <div className="pointer-events-none absolute inset-0 font-bold text-slate-800 [font-size:clamp(9px,1.4vw,11px)]">
          {tight && (
            <span className="absolute right-2 top-2 rounded border border-dashed border-amber-600 bg-amber-50 px-1.5 py-0.5 text-amber-900">
              Contenção orçamental
            </span>
          )}
          <span className="absolute -translate-x-1/2 -translate-y-1/2" style={pos(focus.x, focus.y)}>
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
            onPointerLeave={() => setHovered(null)}
            className={`absolute inset-y-0 flex items-end justify-center pb-1.5 outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-teal-700 ${z.area}`}
          >
            <span className="rounded-full border border-white/50 bg-white/45 px-2 py-0.5 text-[10px] font-semibold text-slate-700 backdrop-blur-sm">
              {z.name}
            </span>
          </button>
        ))}
        {context && (
          <span className="pointer-events-none absolute left-2 top-2 rounded-full bg-white/60 px-2 py-0.5 text-[10px] font-semibold text-slate-700 backdrop-blur-sm">
            {context.tag}
          </span>
        )}
      </div>

      {open && (
        <p className="border-t border-slate-100 bg-teal-50/50 px-4 py-2 text-xs text-slate-700" aria-live="polite">
          <strong>{open.name}</strong> · {INDICATORS_META[open.key].label}: {indicators[open.key]}%.
          Margem até 0%: <strong>{indicators[open.key]} pts</strong>
          {indicators[open.key] <= 25 ? " (zona crítica)." : "."}
        </p>
      )}

      <div className="flex flex-wrap gap-x-4 gap-y-1 border-t border-slate-100 px-4 py-2 text-[11px] text-slate-600">
        {([["Costa", coast], ["Rede", grid]] as const).map(([name, state]) => (
          <span key={name} className="inline-flex items-center gap-1.5">
            <span className={`h-2 w-2 rounded-full ${STATE_DOT[state]}`} />
            {name}: <strong>{STATE_LABEL[state]}</strong>
          </span>
        ))}
        <span className="sm:ml-auto">
          Toca numa zona para ver a margem
        </span>
      </div>
    </div>
  );
}

const KEYS: IndicatorKey[] = ["budget", "energy", "waterCoast", "social"];
const CARD = "rounded-3xl border border-slate-200 bg-white p-5 shadow-sm";
const TITLE = "flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-500";
const signed = (n: number) => (n > 0 ? `+${n}` : `${n}`);
const tone = (n: number) =>
  n > 0 ? "bg-emerald-50 text-emerald-800" : n < 0 ? "bg-rose-50 text-rose-800" : "bg-slate-100 text-slate-500";

function AttentionCard({ indicators }: { indicators: IndicatorsState }) {
  const key = [...KEYS].sort((a, b) => indicators[a] - indicators[b])[0];
  const value = indicators[key];
  const delta = value - 60;
  const critical = value <= 25;

  return (
    <section className={CARD}>
      <h3 className={TITLE}>
        <ShieldAlert className="h-4 w-4 text-amber-600" /> Ponto de Atenção
      </h3>
      <p className="mt-2 text-sm font-bold text-slate-900">
        {INDICATORS_META[key].label} ({value}%)
      </p>
      <div className="relative mt-2 h-2.5 rounded-full bg-slate-100">
        <div
          className={`h-full rounded-full transition-all duration-700 ${critical ? "bg-rose-600" : value < 40 ? "bg-amber-500" : "bg-teal-700"}`}
          style={{ width: `${value}%` }}
        />
        <span className="absolute -inset-y-1 left-1/4 w-px bg-rose-500" />
      </div>
      <p className="mt-2 text-xs font-bold text-slate-700">{value} pts acima da crise (0%)</p>
      <p className="mt-1 text-xs leading-relaxed text-slate-500">
        É o eixo com menor margem{delta < 0 ? `: perdeu ${-delta} pts desde o início` : ""}.{" "}
        {critical ? "Já está na zona crítica." : `Faltam ${value - 25} pts para a zona crítica.`}
      </p>
    </section>
  );
}

function TrajectoryCard({
  history,
  indicators,
  start,
}: {
  history: LogEntry[];
  indicators: IndicatorsState;
  start: IndicatorsState;
}) {
  const chronological = [...history].reverse();

  return (
    <section className={CARD}>
      <h3 className={TITLE}>
        <TrendingUp className="h-4 w-4 text-teal-700" /> Balanço de Trajetória
      </h3>
      <p className="mt-1 text-[11px] text-slate-400">Variação acumulada desde 2025</p>
      <ul className="mt-2 space-y-2">
        {KEYS.map((key) => {
          let v = start[key];
          const series = [v, ...chronological.map((h) => (v = Math.max(0, Math.min(100, v + h.impacts[key]))))];
          if (series.length === 1) series.push(v);
          const points = series
            .map((s, i) => `${(i / (series.length - 1)) * 100},${22 - (s / 100) * 20}`)
            .join(" ");
          const delta = indicators[key] - start[key];
          return (
            <li key={key} className="flex items-center gap-3 text-xs">
              <span className="w-20 shrink-0 font-bold text-slate-700">{INDICATORS_META[key].shortLabel}</span>
              <svg viewBox="0 0 100 24" preserveAspectRatio="none" className="h-6 flex-1" aria-hidden="true">
                <path d="M0,17 H100" stroke="#fda4af" strokeDasharray="3 3" vectorEffect="non-scaling-stroke" />
                <polyline points={points} fill="none" stroke="#0f766e" strokeWidth="2" vectorEffect="non-scaling-stroke" />
              </svg>
              <span className={`w-10 rounded-md py-0.5 text-center font-black tabular-nums ${tone(delta)}`}>
                {signed(delta)}
              </span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

function DiaryCard({ history, total }: { history: LogEntry[]; total: number }) {
  return (
    <section className={CARD}>
      <h3 className={`${TITLE} justify-between`}>
        <span className="inline-flex items-center gap-2">
          <History className="h-4 w-4 text-teal-700" /> Diário do Mandato
        </span>
        <span>{history.filter((h) => !h.deferred).length}/{total}</span>
      </h3>
      {history.length === 0 ? (
        <p className="mt-3 rounded-2xl bg-slate-50 p-4 text-xs text-slate-500">
          As medidas que aplicares aparecem aqui, com o respetivo ano.
        </p>
      ) : (
        <ol className="mt-3 max-h-72 space-y-2 overflow-y-auto overscroll-contain scroll-smooth pr-1">
          {history.map((item, n) => (
            <li key={history.length - n} className="rounded-2xl border border-slate-100 bg-slate-50/80 p-3">
              <p className="line-clamp-1 text-xs font-bold text-slate-800">
                {item.year} · {item.headline}
              </p>
              <p className="mt-0.5 line-clamp-2 text-[11px] text-slate-500">{item.choiceLabel}</p>
              <div className="mt-1.5 flex flex-wrap gap-1">
                {KEYS.filter((k) => item.impacts[k] !== 0).map((k) => (
                  <span key={k} className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${tone(item.impacts[k])}`}>
                    {INDICATORS_META[k].shortLabel} {signed(item.impacts[k])}
                  </span>
                ))}
              </div>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}

const URGENT = /seca|tempestade|incêndio|cheia|inunda|rutura|apagão|colapso|derrocada|urgente|emergência/i;

function HorizonBadge({ card }: { card: DeckCard }) {
  const urgent = URGENT.test(`${card.headline} ${card.context}`);
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[10px] font-bold ${
        urgent ? "border-rose-200 bg-rose-50 text-rose-700" : "border-slate-200 bg-white text-slate-600"
      }`}
    >
      <Clock className="h-3 w-3" />
      {urgent ? "Urgente · curto prazo" : "Horizonte estrutural"}
    </span>
  );
}

// Mostra o sentido e a intensidade, sem revelar os valores antes de decidir
function hint(n: number) {
  if (n === 0) return "sem efeito";
  const big = Math.abs(n) >= 10;
  return n > 0 ? (big ? "▲▲ sobe muito" : "▲ sobe") : big ? "▼▼ desce muito" : "▼ desce";
}

function DecisionList({
  options,
  onConfirm,
}: {
  options: PlayOption[];
  onConfirm: (option: PlayOption) => void;
}) {
  const [selected, setSelected] = useState<PlayOption | null>(null);

  return (
    <div className="space-y-3">
      <p className="px-1 text-[11px] font-bold uppercase tracking-wider text-slate-500">
        Escolhe a medida a aplicar:
      </p>
      {options.map((opt, idx) => {
        const active = selected?.id === opt.id;
        return (
          <div
            key={opt.id}
            className={`overflow-hidden rounded-2xl border bg-white shadow-sm transition ${
              active ? "border-teal-700 ring-2 ring-teal-700/20" : "border-slate-200 hover:border-teal-600"
            }`}
          >
            <button
              type="button"
              aria-pressed={active}
              onClick={() => setSelected(active ? null : opt)}
              className="flex w-full items-center gap-3.5 p-4 text-left sm:p-5"
            >
              <span
                className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-xs font-black ${
                  active ? "bg-teal-700 text-white" : "bg-slate-100 text-slate-600"
                }`}
              >
                {active ? <Check className="h-4 w-4" /> : idx + 1}
              </span>
              <span className="text-sm font-bold leading-snug text-slate-800 sm:text-base">{opt.label}</span>
            </button>
            {active && (
              <div className="space-y-3 border-t border-slate-100 bg-slate-50/70 p-4">
                <dl className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {KEYS.map((k) => (
                    <div key={k} className="text-center">
                      <dt className="text-[10px] font-bold text-slate-500">{INDICATORS_META[k].shortLabel}</dt>
                      <dd
                        className={`text-xs font-black ${
                          opt.impacts[k] > 0 ? "text-emerald-800" : opt.impacts[k] < 0 ? "text-rose-700" : "text-slate-400"
                        }`}
                      >
                        {hint(opt.impacts[k])}
                      </dd>
                    </div>
                  ))}
                </dl>
                <button
                  type="button"
                  onClick={() => onConfirm(opt)}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-slate-900 py-3 text-xs font-bold uppercase tracking-widest text-white transition hover:bg-teal-800"
                >
                  Aplicar medida <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

function ClosestToCrisis({ indicators }: { indicators: IndicatorsState }) {
  const key = [...KEYS].sort((a, b) => indicators[a] - indicators[b])[0];
  const v = indicators[key];
  return (
    <p
      role="status"
      className={`rounded-2xl border p-3 text-sm ${
        v <= 25 ? "border-rose-300 bg-rose-50 text-rose-900" : "border-slate-200 bg-white text-slate-700"
      }`}
    >
      Mais perto da zona crítica: <strong>{INDICATORS_META[key].label} ({v}%)</strong>.{" "}
      {v <= 0 ? "O eixo colapsou." : v <= 25 ? "Já está em zona crítica." : `Margem de ${v - 25} pts até aos 25%.`}
    </p>
  );
}

// ===== Campanha anual =====
type Mode = "short" | "annual";
type Impacts = DecisionOption["impacts"];
type PlayOption = Pick<DecisionOption, "id" | "label" | "impacts" | "explanation"> & {
  deferredImpacts?: Partial<Impacts>;
  deferredDelay?: number;
  deferredNote?: string;
};
type DeckCard = Pick<ScenarioCard, "theme" | "headline" | "context"> & {
  options: PlayOption[];
  light?: boolean;
};
type PendingEffect = {
  applyAtRound: number;
  source: string;
  theme: ScenarioCard["theme"];
  impacts: Impacts;
  note: string;
};
type Snapshot = {
  roundIdx: number;
  indicators: IndicatorsState;
  history: DecisionLogEntry[];
  pending: PendingEffect[];
  applied: PendingEffect[];
};

const ANNUAL_YEARS = Array.from({ length: 25 }, (_, i) => 2026 + i);
const imp = (budget: number, energy: number, waterCoast: number, social: number): Impacts => ({
  budget, energy, waterCoast, social,
});
const micro = (id: string, label: string, impacts: Impacts, explanation: string, later?: Partial<PlayOption>): PlayOption => ({
  id: id as PlayOption["id"], label, impacts, explanation, ...later,
});
const light = (theme: ScenarioCard["theme"], headline: string, context: string, options: PlayOption[]): DeckCard => ({
  theme, headline, context, options, light: true,
});

const LIGHT_YEARS: DeckCard[] = [
  light("Relevo & Hidrografia", "Manutenção da rede de água", "Há perdas nas condutas e o orçamento anual é curto.", [
    micro("a1", "Reparar as fugas prioritárias", imp(-4, 0, 4, 1), "Menos perdas significam mais água disponível."),
    micro("a2", "Adiar a manutenção", imp(3, 0, -2, 0), "A poupança imediata agrava as perdas.", {
      deferredImpacts: { budget: -5, waterCoast: -4 }, deferredDelay: 3, deferredNote: "Roturas em condutas não reparadas",
    }),
    micro("a3", "Campanha de poupança de água", imp(-1, 0, 2, -1), "O efeito é modesto, mas barato."),
  ]),
  light("Litoral & ZEE", "Quotas de pesca do ano", "É preciso fixar o esforço de pesca na ZEE.", [
    micro("b1", "Reduzir a quota", imp(-1, 0, 4, -3), "Protege os recursos e pesa no rendimento das comunidades."),
    micro("b2", "Manter a quota", imp(1, 0, -1, 1), "Mantém a atividade, com ligeira pressão sobre os recursos."),
    micro("b3", "Aumentar a quota", imp(4, 0, -3, 3), "Ganho imediato à custa do futuro.", {
      deferredImpacts: { waterCoast: -4, social: -4 }, deferredDelay: 2, deferredNote: "Recursos pesqueiros em quebra",
    }),
  ]),
  light("Energia & Geologia", "Plano anual da rede elétrica", "Há linhas envelhecidas no interior.", [
    micro("c1", "Modernizar um troço", imp(-5, 2, 0, 1), "O benefício cresce com a entrada em serviço.", {
      deferredImpacts: { energy: 6 }, deferredDelay: 2, deferredNote: "Novo troço da rede em serviço",
    }),
    micro("c2", "Fazer só reparações urgentes", imp(-1, -1, 0, 0), "Controla a despesa sem resolver o problema."),
    micro("c3", "Incentivar o autoconsumo solar", imp(-3, 3, 0, 2), "Alivia a rede e envolve as famílias."),
  ]),
  light("Litoral & ZEE", "Fiscalização costeira", "Há construção irregular junto às dunas.", [
    micro("d1", "Reforçar a fiscalização", imp(-3, 0, 4, -1), "Trava a degradação do cordão dunar."),
    micro("d2", "Apostar na sensibilização", imp(-1, 0, 1, 1), "Efeito lento e pouco intenso."),
    micro("d3", "Tolerar as ocupações", imp(2, 0, -4, 2), "Agrada no curto prazo e fragiliza a costa."),
  ]),
  light("Relevo & Hidrografia", "Limpeza das faixas florestais", "O verão aproxima-se na serra.", [
    micro("e1", "Limpar as faixas de gestão", imp(-4, 0, 2, 2), "Reduz o risco de incêndio e de erosão."),
    micro("e2", "Apoiar o pastoreio extensivo", imp(-2, 0, 1, 3), "Gere o combustível vegetal e apoia o interior."),
    micro("e3", "Adiar para o próximo ano", imp(2, 0, 0, -1), "O combustível acumula-se.", {
      deferredImpacts: { budget: -4, waterCoast: -3, social: -4 }, deferredDelay: 2, deferredNote: "Incêndio em área não limpa",
    }),
  ]),
  light("Energia & Geologia", "Gestão de concessões", "Pedreiras e nascentes termais pedem renovação.", [
    micro("f1", "Renovar com recuperação paisagística", imp(2, 0, 1, 0), "Equilibra receita e ambiente."),
    micro("f2", "Renovar sem novas exigências", imp(5, 0, -3, -1), "Mais receita, mais passivo ambiental."),
    micro("f3", "Suspender para reavaliar", imp(-3, -1, 3, -2), "Protege recursos, com custo local."),
  ]),
];

function buildDeck(mode: Mode): DeckCard[] {
  const base: DeckCard[] = shuffle(SCENARIOS);
  if (mode === "short") return base.slice(0, TOTAL_ROUNDS);
  const lights = shuffle(LIGHT_YEARS);
  let full = base;
  return ANNUAL_YEARS.map((_, i) => {
    if (i % 2 === 1) return lights[((i - 1) / 2) % lights.length];
    const k = (i / 2) % base.length;
    if (k === 0 && i > 0) {
      const last = full[full.length - 1];
      full = shuffle(base);
      if (full[0] === last) full = [...full.slice(1), full[0]];
    }
    return full[k];
  });
}

// Usa os campos opcionais do cenário; sem eles, deduz a inércia a partir dos impactos
function getDeferred(opt: PlayOption, card: DeckCard) {
  if (opt.deferredImpacts) {
    return {
      delay: opt.deferredDelay ?? 3,
      impacts: { ...imp(0, 0, 0, 0), ...opt.deferredImpacts },
      note: opt.deferredNote ?? "Consequência de uma decisão anterior",
    };
  }
  if (card.light) return null;
  const i = opt.impacts;
  if (i.budget <= -14)
    return { delay: 4, impacts: imp(0, i.energy > 0 ? 6 : 0, i.energy > 0 ? 0 : 6, 2), note: "Obra estrutural concluída" };
  if (i.waterCoast <= -10) return { delay: 3, impacts: imp(-3, 0, -5, -3), note: "Degradação hídrica e costeira acumulada" };
  if (i.budget >= 10) return { delay: 2, impacts: imp(0, -2, -2, -5), note: "Efeitos dos cortes nos serviços" };
  return null;
}

const describe = (impacts: Impacts) =>
  (Object.keys(impacts) as IndicatorKey[])
    .filter((k) => impacts[k] !== 0)
    .map((k) => `${INDICATORS_META[k].shortLabel} ${impacts[k] > 0 ? "+" : ""}${impacts[k]}`)
    .join(" · ");

const applyImpacts = (from: IndicatorsState, d: Impacts): IndicatorsState => ({
  budget: clamp(from.budget + d.budget),
  energy: clamp(from.energy + d.energy),
  waterCoast: clamp(from.waterCoast + d.waterCoast),
  social: clamp(from.social + d.social),
});

export function MinisterStage() {
  const [phase, setPhase] = useState<Phase>("intro");
  const [mode, setMode] = useState<Mode>("short");
  const [deck, setDeck] = useState<DeckCard[]>([]);
  const [roundIdx, setRoundIdx] = useState(0);
  const [indicators, setIndicators] = useState<IndicatorsState>(INITIAL_INDICATORS);
  const [lastOption, setLastOption] = useState<PlayOption | null>(null);
  const [failedKey, setFailedKey] = useState<IndicatorKey | null>(null);
  const [history, setHistory] = useState<DecisionLogEntry[]>([]);
  const [pendingEffects, setPendingEffects] = useState<PendingEffect[]>([]);
  const [applied, setApplied] = useState<PendingEffect[]>([]);
  const [snapshot, setSnapshot] = useState<Snapshot | null>(null);

  const years = mode === "annual" ? ANNUAL_YEARS : ROUND_YEARS;
  const totalRounds = years.length;
  const currentCard = deck[roundIdx];
  const currentYear = years[roundIdx] ?? 2050;
  const nextYear = years[roundIdx + 1] ?? 2050;
  const scheduled = pendingEffects.find(
    (e) => currentCard && e.source === `${currentYear} · ${currentCard.headline}`
  );

  const lowestKey = useMemo(() => {
    const entries = Object.entries(indicators) as [IndicatorKey, number][];
    entries.sort((a, b) => a[1] - b[1]);
    return entries[0]?.[0] ?? "budget";
  }, [indicators]);

  const startGame = () => {
    setDeck(buildDeck(mode));
    setRoundIdx(0);
    setIndicators(INITIAL_INDICATORS);
    setLastOption(null);
    setFailedKey(null);
    setHistory([]);
    setPendingEffects([]);
    setApplied([]);
    setSnapshot(null);
    setPhase("playing");
  };

  const handleChoose = (opt: PlayOption) => {
    if (!currentCard) return;
    setSnapshot({ roundIdx, indicators, history, pending: pendingEffects, applied });
    setLastOption(opt);
    setIndicators(applyImpacts(indicators, opt.impacts));
    setHistory([
      {
        year: currentYear,
        round: roundIdx + 1,
        theme: currentCard.theme,
        headline: currentCard.headline,
        choiceLabel: opt.label,
        impacts: opt.impacts,
      },
      ...history,
    ]);
    const later = mode === "annual" ? getDeferred(opt, currentCard) : null;
    if (later && roundIdx + later.delay < totalRounds) {
      setPendingEffects([
        ...pendingEffects,
        {
          applyAtRound: roundIdx + later.delay,
          source: `${currentYear} · ${currentCard.headline}`,
          theme: currentCard.theme,
          impacts: later.impacts,
          note: later.note,
        },
      ]);
    }
    setPhase("feedback");
  };

  const findCollapsed = (state: IndicatorsState) =>
    (Object.keys(state) as IndicatorKey[]).find((k) => state[k] <= 0);

  const handleNextRound = () => {
    const collapsed = findCollapsed(indicators);
    if (collapsed) {
      setFailedKey(collapsed);
      setPhase("gameover");
      return;
    }
    if (roundIdx + 1 >= deck.length) {
      setPhase("won");
      return;
    }
    // Início do novo ano: aplica os efeitos vencidos
    const next = roundIdx + 1;
    const due = pendingEffects.filter((e) => e.applyAtRound <= next);
    const state = due.reduce((acc, e) => applyImpacts(acc, e.impacts), indicators);
    const entries: DecisionLogEntry[] = due.map((e) => ({
      year: years[next],
      round: next + 1,
      theme: e.theme,
      headline: `Efeito diferido: ${e.note}`,
      choiceLabel: `Origem: ${e.source}`,
      impacts: e.impacts,
      deferred: true,
    }));
    setIndicators(state);
    setHistory([...entries.reverse(), ...history]);
    setPendingEffects(pendingEffects.filter((e) => e.applyAtRound > next));
    setApplied(due);
    setRoundIdx(next);
    setLastOption(null);
    const after = findCollapsed(state);
    if (after) {
      setFailedKey(after);
      setPhase("gameover");
      return;
    }
    setPhase("playing");
  };

  const handleRetryDecision = () => {
    if (!snapshot) return;
    setRoundIdx(snapshot.roundIdx);
    setIndicators(snapshot.indicators);
    setHistory(snapshot.history);
    setPendingEffects(snapshot.pending);
    setApplied(snapshot.applied);
    setLastOption(null);
    setFailedKey(null);
    setPhase("playing");
  };

  const bgGridStyle = {
    backgroundImage:
      "linear-gradient(to right, rgba(15, 23, 42, 0.04) 1px, transparent 1px), linear-gradient(to bottom, rgba(15, 23, 42, 0.04) 1px, transparent 1px)",
    backgroundSize: "32px 32px",
  };

  // === ECRÃ INICIAL ===
  if (phase === "intro") {
    return (
      <div
        className="flex min-h-[100dvh] flex-col justify-center bg-[#F4F2EC] px-5 py-10 text-slate-900"
        style={bgGridStyle}
      >
        <div className="mx-auto grid w-full max-w-5xl grid-cols-1 items-center gap-8 lg:grid-cols-12">
          <div className="space-y-6 lg:col-span-7">
            <div>
              <h1 className="text-4xl font-black tracking-tight text-slate-900 sm:text-5xl">
                Gestor <span className="text-teal-700">Territorial</span>
              </h1>
              <p className="mt-4 max-w-xl text-lg leading-relaxed text-slate-600 sm:text-xl">
                Assume a gestão integrada de uma região costeira com serra,
                bacias hidrográficas e mar{" "}
                <strong className="text-slate-900">até 2050</strong>. Cada
                decisão afeta o orçamento, a rede elétrica, a água e a costa — e
                as comunidades locais.
              </p>
            </div>

            <fieldset className="grid gap-2 sm:grid-cols-2">
              <legend className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-500">Modo de jogo</legend>
              {([
                ["short", "Mandato Curto", "10 ciclos · 2025–2050"],
                ["annual", "Campanha Anual", "25 anos · 2025–2050"],
              ] as const).map(([value, title, detail]) => (
                <button
                  key={value}
                  type="button"
                  aria-pressed={mode === value}
                  onClick={() => setMode(value)}
                  className={`rounded-2xl border bg-white p-4 text-left transition ${
                    mode === value ? "border-teal-700 ring-2 ring-teal-700/20" : "border-slate-200 hover:border-teal-600"
                  }`}
                >
                  <span className="block text-sm font-black text-slate-900">{title}</span>
                  <span className="block text-xs text-slate-500">{detail}</span>
                </button>
              ))}
            </fieldset>

            <div className="pt-2">
              <button
                type="button"
                onClick={startGame}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-slate-900 px-8 py-4 text-sm font-bold tracking-wide text-white shadow-lg shadow-slate-900/15 transition hover:bg-teal-800 active:scale-[0.99]"
              >
                Iniciar Mandato
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div className="rounded-3xl border border-slate-200/90 bg-white p-6 shadow-xl shadow-slate-900/5 lg:col-span-5">
            <div className="mb-4 flex items-center justify-between gap-2 border-b border-slate-100 pb-3">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Painel de Controlo
              </span>
              <div className="flex items-center gap-2">
                <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-600">
                  Partida: 60%
                </span>
                <span className="rounded-md bg-rose-50 px-2 py-0.5 text-[10px] font-bold text-rose-700">
                  0% = Crise
                </span>
              </div>
            </div>

            <div className="space-y-3.5">
              {(Object.keys(INDICATORS_META) as IndicatorKey[]).map((key) => {
                const st = INDICATOR_STYLE[key];
                return (
                  <div
                    key={key}
                    className="flex items-center gap-3.5 rounded-2xl border border-slate-100 bg-slate-50/70 p-3.5"
                  >
                    <div
                      className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border ${st.bg} ${st.color} ${st.ring}`}
                    >
                      <IndicatorIcon type={key} className="h-5 w-5" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-bold text-slate-800">
                        {INDICATORS_META[key].label}
                      </p>
                      <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-200">
                        <div
                          className={`h-full w-[60%] rounded-full ${st.bar}`}
                        />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // === BARRA SUPERIOR ===
  const IndicatorBar = () => (
    <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/95 backdrop-blur-md">
      <div className="mx-auto max-w-6xl px-4 py-3 sm:px-6">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3">
          <div className="flex items-center gap-3">
            <span className="rounded-lg bg-slate-900 px-2.5 py-1 text-xs font-black tabular-nums tracking-wider text-white">
              {currentYear}
            </span>
            {mode === "annual" ? (
              <div className="flex w-32 gap-px sm:w-64" aria-hidden="true">
                {years.map((y, n) => (
                  <span
                    key={y}
                    className={`h-2 flex-1 ${n < roundIdx ? "bg-teal-600" : n === roundIdx ? "bg-slate-900" : "bg-slate-200"} ${
                      y % 10 === 0 ? "ml-1" : ""
                    }`}
                  />
                ))}
              </div>
            ) : (
              <div className="flex items-center gap-1.5">
              {Array.from({ length: totalRounds }).map((_, i) => (
                <span
                  key={i}
                  className={`h-2 rounded-full transition-all ${
                    i < roundIdx
                      ? "w-2 bg-teal-600"
                      : i === roundIdx
                      ? "w-5 bg-slate-900"
                      : "w-2 bg-slate-200"
                  }`}
                />
              ))}
            </div>
            )}
            <span className="hidden text-xs font-semibold text-slate-500 sm:inline">
              {mode === "annual" ? "Ano" : "Ciclo"} {roundIdx + 1}/{totalRounds}
            </span>
          </div>

          <button
            type="button"
            onClick={() => setPhase("intro")}
            className="rounded-lg border border-slate-200 px-3 py-1 text-xs font-bold text-slate-500 transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700"
          >
            Abandonar
          </button>
        </div>

        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 sm:gap-3">
          {(Object.keys(INDICATORS_META) as IndicatorKey[]).map((key) => {
            const val = indicators[key];
            const low = val <= 25;
            const st = INDICATOR_STYLE[key];

            return (
              <div
                key={key}
                className={`rounded-xl border px-3 py-2 transition ${
                  low
                    ? "border-rose-300 bg-rose-50 ring-1 ring-rose-300"
                    : "border-slate-200/80 bg-slate-50/70"
                }`}
              >
                <div className="flex items-center justify-between gap-1">
                  <span
                    className={`flex items-center gap-1.5 truncate text-[11px] font-bold ${
                      low ? "text-rose-700" : "text-slate-600"
                    }`}
                  >
                    <IndicatorIcon type={key} className="h-3.5 w-3.5 shrink-0" />
                    {INDICATORS_META[key].shortLabel}
                  </span>
                  <span
                    className={`text-xs font-black tabular-nums ${
                      low ? "text-rose-700" : "text-slate-900"
                    }`}
                  >
                    {val}%
                  </span>
                </div>
                <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-200/90">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${
                      low ? "bg-rose-500" : st.bar
                    }`}
                    style={{ width: `${val}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </header>
  );

  // === GAME OVER ===
  if (phase === "gameover" && failedKey) {
    const report = CRISIS_REPORTS[failedKey];
    return (
      <div
        className="flex min-h-[100dvh] flex-col bg-[#F4F2EC] text-slate-900"
        style={bgGridStyle}
      >
        <IndicatorBar />
        <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col items-center justify-center px-4 py-8">
          <div className="w-full overflow-hidden rounded-3xl border border-rose-200 bg-white shadow-xl">
            <div className="border-b border-rose-100 bg-rose-50/80 px-6 py-5 sm:px-8">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-rose-600 text-white shadow-sm">
                  <AlertTriangle className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-wider text-rose-700">
                    Relatório de Crise · {currentYear}
                  </p>
                  <h2 className="text-xl font-black text-slate-900 sm:text-2xl">
                    {report.title}
                  </h2>
                </div>
              </div>
            </div>

            <div className="space-y-4 p-6 sm:p-8">
              <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 text-sm leading-relaxed text-slate-700">
                <strong className="mb-1 block text-xs font-black uppercase tracking-wider text-rose-700">
                  Causa → Efeito
                </strong>
                {report.cause}
              </div>

              <div className="rounded-2xl border border-teal-200 bg-teal-50/60 p-4 text-sm leading-relaxed text-slate-700">
                <strong className="mb-1 block text-xs font-black uppercase tracking-wider text-teal-800">
                  Lição de Geografia
                </strong>
                {report.lesson}
              </div>

              <div className="flex flex-wrap items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={handleRetryDecision}
                  className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-5 py-3 text-xs font-bold uppercase tracking-wider text-slate-700 transition hover:bg-slate-50"
                >
                  <Undo2 className="h-4 w-4" />
                  Corrigir Decisão
                </button>
                <button
                  type="button"
                  onClick={startGame}
                  className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-6 py-3 text-xs font-bold uppercase tracking-wider text-white transition hover:bg-teal-800"
                >
                  <RotateCcw className="h-4 w-4" />
                  Novo Mandato
                </button>
              </div>
            </div>
          </div>
        </main>
      </div>
    );
  }

  // === VITÓRIA (2050) ===
  if (phase === "won") {
    const avg = Math.round(
      (indicators.budget +
        indicators.energy +
        indicators.waterCoast +
        indicators.social) /
        4
    );
    const profile =
      avg >= 70
        ? "Governança Exemplar"
        : avg >= 50
        ? "Equilíbrio Funcional"
        : "Mandato em Sobrevivência";

    return (
      <div
        className="flex min-h-[100dvh] flex-col bg-[#F4F2EC] text-slate-900"
        style={bgGridStyle}
      >
        <IndicatorBar />
        <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col items-center justify-center px-4 py-8">
          <div className="w-full overflow-hidden rounded-3xl border border-teal-200 bg-white p-8 text-center shadow-xl">
            <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-teal-600 text-white shadow-lg shadow-teal-600/20">
              <Trophy className="h-8 w-8" />
            </div>
            <p className="text-xs font-bold uppercase tracking-widest text-teal-700">
              Horizonte 2050 Alcançado · {profile}
            </p>
            <h2 className="mt-1 text-3xl font-black text-slate-900">
              Território Sustentável!
            </h2>
            <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-slate-600">
              Concluíste {totalRounds} {mode === "annual" ? "anos de gestão" : "ciclos estratégicos"} com média de{" "}
              <strong className="text-slate-900">{avg}%</strong>. O setor mais
              frágil no fecho foi{" "}
              <strong className="text-slate-900">
                {INDICATORS_META[lowestKey].label}
              </strong>
              .
            </p>

            <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
              {(Object.keys(INDICATORS_META) as IndicatorKey[]).map((key) => (
                <div
                  key={key}
                  className="rounded-xl border border-slate-200 bg-slate-50 p-3"
                >
                  <p className="text-[10px] font-bold uppercase text-slate-500">
                    {INDICATORS_META[key].shortLabel}
                  </p>
                  <p className="mt-1 text-lg font-black tabular-nums text-slate-900">
                    {indicators[key]}%
                  </p>
                </div>
              ))}
            </div>

            <button
              type="button"
              onClick={startGame}
              className="mt-8 inline-flex items-center gap-2 rounded-xl bg-slate-900 px-8 py-3.5 text-xs font-bold uppercase tracking-widest text-white transition hover:bg-teal-800"
            >
              <RotateCcw className="h-4 w-4" />
              Jogar Novo Mandato
            </button>
          </div>
        </main>
      </div>
    );
  }

  // === SALA DE COMANDO PRINCIPAL ===
  return (
    <div
      className="flex min-h-[100dvh] flex-col bg-[#F4F2EC] text-slate-900"
      style={bgGridStyle}
    >
      <IndicatorBar />

      <main className="mx-auto grid w-full max-w-6xl flex-1 grid-cols-1 gap-6 px-4 py-6 sm:px-6 lg:grid-cols-12">
        {/* Coluna Principal: Mapa + Despacho + Medidas */}
        <div className="space-y-5 lg:col-span-8">
          {currentCard && (
            <>
              {applied.length > 0 && (
                <div role="status" className="rounded-2xl border border-amber-200 bg-amber-50 px-4 py-2.5 text-xs text-amber-900">
                  {applied.map((e) => (
                    <p key={e.source + e.note}>
                      <strong>Efeito diferido aplicado:</strong> {e.note} ({describe(e.impacts)})
                    </p>
                  ))}
                </div>
              )}
              <TerritorySchematic
                theme={currentCard.theme}
                indicators={indicators}
                year={currentYear}
                scenarioText={`${currentCard.headline} ${currentCard.context}`}
              />

              <article className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-lg shadow-slate-900/5">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 bg-slate-50/80 px-5 py-3 sm:px-6">
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                    <FileText className="h-3.5 w-3.5" />
                    {currentCard.light ? "Gestão corrente" : `Despacho n.º ${roundIdx + 1}`} · {currentYear}
                  </span>
                  {!currentCard.light && <HorizonBadge card={currentCard} />}
                  <span
                    className={`rounded-full border px-3 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
                      THEME_BADGE[currentCard.theme]
                    }`}
                  >
                    {currentCard.theme}
                  </span>
                </div>

                <div className="p-5 sm:p-7">
                  <h2 className="text-xl font-black leading-snug text-slate-900 sm:text-2xl">
                    {currentCard.headline}
                  </h2>
                  <p className="mt-2.5 text-sm leading-relaxed text-slate-600 sm:text-base">
                    {currentCard.context}
                  </p>
                </div>
              </article>

              {phase === "playing" ? (
                <DecisionList key={roundIdx} options={currentCard.options} onConfirm={handleChoose} />
              ) : (
                lastOption && (
                  <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-lg shadow-slate-900/5">
                    <div className="flex items-center gap-2 border-b border-slate-100 bg-teal-50/70 px-5 py-3 text-xs font-bold uppercase tracking-wider text-teal-900 sm:px-6">
                      <CheckCircle2 className="h-4 w-4 text-teal-700" />
                      Medida Aplicada — Consequências
                    </div>

                    <div className="space-y-4 p-5 sm:p-6">
                      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                        {(Object.keys(INDICATORS_META) as IndicatorKey[]).map(
                          (key) => {
                            const delta = lastOption.impacts[key];
                            return (
                              <div
                                key={key}
                                className={`flex flex-col items-center justify-center rounded-xl border px-3 py-2.5 ${
                                  delta > 0
                                    ? "border-emerald-200 bg-emerald-50/70 text-emerald-800"
                                    : delta < 0
                                    ? "border-rose-200 bg-rose-50/70 text-rose-800"
                                    : "border-slate-200 bg-slate-50 text-slate-400"
                                }`}
                              >
                                <span className="text-[10px] font-bold uppercase tracking-wider opacity-80">
                                  {INDICATORS_META[key].shortLabel}
                                </span>
                                <span className="mt-0.5 inline-flex items-center gap-0.5 text-sm font-black tabular-nums">
                                  {delta > 0 && (
                                    <ArrowUpRight className="h-3.5 w-3.5" />
                                  )}
                                  {delta < 0 && (
                                    <ArrowDownRight className="h-3.5 w-3.5" />
                                  )}
                                  {delta === 0 && <Minus className="h-3 w-3" />}
                                  {delta > 0 ? `+${delta}` : delta}
                                </span>
                              </div>
                            );
                          }
                        )}
                      </div>

                      <ClosestToCrisis indicators={indicators} />
                      {scheduled && (
                        <p className="rounded-2xl border border-dashed border-amber-300 p-3 text-xs text-amber-900">
                          Esta decisão terá um efeito diferido em <strong>{years[scheduled.applyAtRound]}</strong>.
                        </p>
                      )}

                      <p className="rounded-2xl bg-slate-50 p-4 text-sm leading-relaxed text-slate-700">
                        {lastOption.explanation}
                      </p>

                      <button
                        type="button"
                        onClick={handleNextRound}
                        className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-slate-900 px-6 py-3.5 text-xs font-bold uppercase tracking-widest text-white transition hover:bg-teal-800"
                      >
                        {roundIdx + 1 >= deck.length
                          ? "Ver Balanço Final (2050)"
                          : `Avançar para ${nextYear}`}
                        <ChevronRight className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                )
              )}
            </>
          )}
        </div>

        {/* Coluna Lateral: Alerta Crítico + Diário do Mandato */}
        <aside className="space-y-4 lg:col-span-4">
          <AttentionCard indicators={indicators} />
          <TrajectoryCard history={history} indicators={indicators} start={INITIAL_INDICATORS} />
          <DiaryCard history={history} total={totalRounds} />
        </aside>
      </main>
    </div>
  );
}