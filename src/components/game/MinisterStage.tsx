"use client";

import { useEffect, useMemo, useRef, useState } from "react";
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
  Check,
  Printer,
  Clock,
  X,
} from "lucide-react";
import { CRISIS_REPORTS, INDICATORS_META, IndicatorKey } from "@/data/scenarios";
import { GLOSSARY, QUESTIONS } from "@/data/glossary";
import {
  ANNUAL_YEARS,
  applyImpacts,
  buildDeck,
  cardFor,
  type DeckCard,
  type DecisionLogEntry,
  describeImpacts,
  imp,
  INDICATOR_KEYS,
  type IndicatorsState,
  INITIAL_INDICATORS,
  type Mode,
  type PendingEffect,
  type PlayOption,
  POLICIES,
  type PolicyId,
  randomSeed,
  REGIONS,
  type RegionId,
  type RegionProfile,
  regimeFor,
  resolveDecision,
  ROUND_YEARS,
  type Snapshot,
  TOTAL_ROUNDS,
} from "@/lib/territoryEngine";
import {
  TerritorySchematic,
  type TerritoryLens,
} from "@/components/game/TerritorySchematic";
import { MinisterSidebar } from "@/components/game/MinisterSidebar";
import {
  CompareScreen,
  DefenseCard,
  FinalReport,
  QuizCard,
  readSavedRuns,
  RUNS_KEY,
  type SavedRun,
} from "@/components/game/MinisterReports";

type Phase = "intro" | "playing" | "feedback" | "gameover" | "won";

interface DraftPayload {
  version: number;
  mode: Mode;
  regionId: RegionId;
  seed: string;
  phase: Phase;
  roundIdx: number;
  indicators: IndicatorsState;
  lastOption: PlayOption | null;
  failedKey: IndicatorKey | null;
  history: DecisionLogEntry[];
  pendingEffects: PendingEffect[];
  applied: PendingEffect[];
  snapshot: Snapshot | null;
  series: IndicatorsState[];
  policy: PolicyId;
  revisions?: number;
  picked?: number | null;
  quizDone?: boolean;
  runId?: string;
}

const DRAFT_KEY = "gestor-territorial:v1";
const DRAFT_VERSION = 2;

const readDraft = (): DraftPayload | null => {
  try {
    const d = JSON.parse(
      localStorage.getItem(DRAFT_KEY) ?? "null"
    ) as DraftPayload | null;
    if (
      d &&
      d.version === DRAFT_VERSION &&
      Array.isArray(d.history) &&
      Array.isArray(d.series)
    )
      return d;
    localStorage.removeItem(DRAFT_KEY);
    return null;
  } catch {
    return null;
  }
};

const isTyping = (t: EventTarget | null) =>
  t instanceof HTMLElement &&
  (t.isContentEditable || /INPUT|TEXTAREA|SELECT/.test(t.tagName));

const INDICATOR_STYLE: Record<
  IndicatorKey,
  { color: string; bg: string; bar: string; ring: string }
> = {
  budget: {
    color: "text-amber-700",
    bg: "bg-amber-50",
    bar: "bg-amber-500",
    ring: "border-amber-200",
  },
  energy: {
    color: "text-sky-700",
    bg: "bg-sky-50",
    bar: "bg-sky-500",
    ring: "border-sky-200",
  },
  waterCoast: {
    color: "text-teal-700",
    bg: "bg-teal-50",
    bar: "bg-teal-600",
    ring: "border-teal-200",
  },
  social: {
    color: "text-indigo-700",
    bg: "bg-indigo-50",
    bar: "bg-indigo-500",
    ring: "border-indigo-200",
  },
};

const THEME_BADGE = {
  "Relevo & Hidrografia": "bg-emerald-50 text-emerald-800 border-emerald-200",
  "Energia & Geologia": "bg-sky-50 text-sky-800 border-sky-200",
  "Litoral & ZEE": "bg-cyan-50 text-cyan-800 border-cyan-200",
} as const;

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

function ControlPanelPreview({ region }: { region: RegionProfile }) {
  return (
    <div className="rounded-2xl border border-slate-200/90 bg-slate-50/60 p-4">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-slate-200/80 pb-2.5">
        <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
          Painel de Controlo
        </span>
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="shrink-0 whitespace-nowrap rounded-md bg-white px-2 py-0.5 text-[10px] font-bold text-slate-700 ring-1 ring-slate-200">
            {region.name}
          </span>
          <span className="shrink-0 whitespace-nowrap rounded-md bg-rose-50 px-2 py-0.5 text-[10px] font-bold text-rose-700">
            0% = Crise
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
        {INDICATOR_KEYS.map((key) => {
          const st = INDICATOR_STYLE[key];
          const val = region.start[key];
          return (
            <div
              key={key}
              className="flex items-center gap-3 rounded-xl border border-slate-200/80 bg-white p-3"
            >
              <div
                className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border ${st.bg} ${st.color} ${st.ring}`}
              >
                <IndicatorIcon type={key} className="h-4 w-4" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-1">
                  <p className="truncate text-xs font-bold text-slate-800">
                    {INDICATORS_META[key].shortLabel}
                  </p>
                  <span className="text-[11px] font-black tabular-nums text-slate-600">
                    {val}%
                  </span>
                </div>
                <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-200">
                  <div
                    className={`h-full rounded-full ${st.bar}`}
                    style={{ width: `${val}%` }}
                  />
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function eventLabel(i: DecisionLogEntry["impacts"]) {
  const k = [...INDICATOR_KEYS].sort(
    (a, b) => Math.abs(i[b]) - Math.abs(i[a])
  )[0];
  if (i.budget <= -14) return "Obra em curso";
  const [up, down] = {
    budget: ["Receita reforçada", "Despesa elevada"],
    energy: ["Rede reforçada", "Tensão na rede"],
    waterCoast: ["Costa e água recuperadas", "Recuo dunar e stress hídrico"],
    social: ["Apoio das comunidades", "Contestação local"],
  }[k];
  return i[k] >= 0 ? up : down;
}

const URGENT =
  /seca|tempestade|incêndio|cheia|inunda|rutura|apagão|colapso|derrocada|urgente|emergência/i;

function HorizonBadge({ card }: { card: DeckCard }) {
  const urgent = URGENT.test(`${card.headline} ${card.context}`);
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[10px] font-bold ${urgent
          ? "border-rose-200 bg-rose-50 text-rose-700"
          : "border-slate-200 bg-white text-slate-600"
        }`}
    >
      <Clock className="h-3 w-3" />
      {urgent ? "Urgente · curto prazo" : "Horizonte estrutural"}
    </span>
  );
}

function hint(n: number) {
  if (n === 0) return "sem efeito";
  const big = Math.abs(n) >= 10;
  return n > 0
    ? big
      ? "▲▲ sobe muito"
      : "▲ sobe"
    : big
      ? "▼▼ desce muito"
      : "▼ desce";
}

function DecisionList({
  options,
  onConfirm,
}: {
  options: PlayOption[];
  onConfirm: (option: PlayOption) => void;
}) {
  const [selected, setSelected] = useState<PlayOption | null>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.repeat || e.ctrlKey || e.metaKey || e.altKey || isTyping(e.target))
        return;
      const option = options[Number(e.key) - 1];
      if (option) setSelected(option);
      else if (
        e.key === "Enter" &&
        selected &&
        !(e.target instanceof HTMLButtonElement)
      )
        onConfirm(selected);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [options, selected, onConfirm]);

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
            className={`overflow-hidden rounded-2xl border bg-white shadow-sm transition ${active
                ? "border-teal-700 ring-2 ring-teal-700/20"
                : "border-slate-200 hover:border-teal-600"
              }`}
          >
            <button
              type="button"
              aria-pressed={active}
              onClick={() => setSelected(active ? null : opt)}
              className="flex w-full items-center gap-3.5 p-4 text-left sm:p-5"
            >
              <span
                className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-xs font-black ${active
                    ? "bg-teal-700 text-white"
                    : "bg-slate-100 text-slate-600"
                  }`}
              >
                {active ? <Check className="h-4 w-4" /> : idx + 1}
              </span>
              <span className="text-sm font-bold leading-snug text-slate-800 sm:text-base">
                {opt.label}
              </span>
            </button>
            {active && (
              <div className="space-y-3 border-t border-slate-100 bg-slate-50/70 p-4">
                <dl className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {INDICATOR_KEYS.map((k) => (
                    <div key={k} className="text-center">
                      <dt className="text-[10px] font-bold text-slate-500">
                        {INDICATORS_META[k].shortLabel}
                      </dt>
                      <dd
                        className={`text-xs font-black ${opt.impacts[k] > 0
                            ? "text-emerald-800"
                            : opt.impacts[k] < 0
                              ? "text-rose-700"
                              : "text-slate-400"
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
  const key = [...INDICATOR_KEYS].sort(
    (a, b) => indicators[a] - indicators[b]
  )[0];
  const v = indicators[key];
  return (
    <p
      role="status"
      className={`rounded-2xl border p-3 text-sm ${v <= 25
          ? "border-rose-300 bg-rose-50 text-rose-900"
          : "border-slate-200 bg-white text-slate-700"
        }`}
    >
      Mais perto da zona crítica:{" "}
      <strong>
        {INDICATORS_META[key].label} ({v}%)
      </strong>
      .{" "}
      {v <= 0
        ? "O eixo colapsou."
        : v <= 25
          ? "Já está em zona crítica."
          : `Margem de ${v - 25} pts até aos 25%.`}
    </p>
  );
}

function IndicatorBar({
  indicators,
  currentYear,
  region,
  seed,
  revisions,
  mode,
  years,
  roundIdx,
  totalRounds,
  tools,
  onAbandon,
}: {
  indicators: IndicatorsState;
  currentYear: number;
  region: RegionProfile;
  seed: string;
  revisions: number;
  mode: Mode;
  years: number[];
  roundIdx: number;
  totalRounds: number;
  tools: React.ReactNode;
  onAbandon: () => void;
}) {
  return (
    <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/95 backdrop-blur-md">
      <div className="mx-auto max-w-6xl px-4 py-3 sm:px-6">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3">
          <div className="flex items-center gap-3">
            <span className="rounded-lg bg-slate-900 px-2.5 py-1 text-xs font-black tabular-nums tracking-wider text-white">
              {currentYear}
            </span>
            <span className="rounded-full border border-teal-200 bg-teal-50 px-2.5 py-0.5 text-[10px] font-bold text-teal-800">
              {region.name} · {seed} · Revisões {2 - revisions}/2
            </span>
            {mode === "annual" ? (
              <div className="flex w-32 gap-px sm:w-64" aria-hidden="true">
                {years.map((y, n) => (
                  <span
                    key={y}
                    className={`h-2 flex-1 ${n < roundIdx
                        ? "bg-teal-600"
                        : n === roundIdx
                          ? "bg-slate-900"
                          : "bg-slate-200"
                      } ${y % 10 === 0 ? "ml-1" : ""}`}
                  />
                ))}
              </div>
            ) : (
              <div className="flex items-center gap-1.5">
                {Array.from({ length: totalRounds }).map((_, i) => (
                  <span
                    key={i}
                    className={`h-2 rounded-full transition-all ${i < roundIdx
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

          <div className="flex flex-wrap items-center gap-2">
            {tools}
            <button
              type="button"
              onClick={onAbandon}
              className="rounded-lg border border-slate-200 px-3 py-1 text-xs font-bold text-slate-500 transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700"
            >
              Abandonar
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 sm:gap-3">
          {INDICATOR_KEYS.map((key) => {
            const val = indicators[key];
            const low = val <= 25;
            const st = INDICATOR_STYLE[key];
            return (
              <div
                key={key}
                className={`rounded-xl border px-3 py-2 transition ${low
                    ? "border-rose-300 bg-rose-50 ring-1 ring-rose-300"
                    : "border-slate-200/80 bg-slate-50/70"
                  }`}
              >
                <div className="flex items-center justify-between gap-1">
                  <span
                    className={`flex items-center gap-1.5 truncate text-[11px] font-bold ${low ? "text-rose-700" : "text-slate-600"
                      }`}
                  >
                    <IndicatorIcon type={key} className="h-3.5 w-3.5 shrink-0" />
                    {INDICATORS_META[key].shortLabel}
                  </span>
                  <span
                    className={`text-xs font-black tabular-nums ${low ? "text-rose-700" : "text-slate-900"
                      }`}
                  >
                    {val}%
                  </span>
                </div>
                <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-200/90">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${low ? "bg-rose-500" : st.bar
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
}

export function MinisterStage() {
  const [phase, setPhase] = useState<Phase>("intro");
  const [setupOpen, setSetupOpen] = useState(false);
  const [mode, setMode] = useState<Mode>("short");
  const [deck, setDeck] = useState<DeckCard[]>([]);
  const [roundIdx, setRoundIdx] = useState(0);
  const [indicators, setIndicators] =
    useState<IndicatorsState>(INITIAL_INDICATORS);
  const [lastOption, setLastOption] = useState<PlayOption | null>(null);
  const [failedKey, setFailedKey] = useState<IndicatorKey | null>(null);
  const [history, setHistory] = useState<DecisionLogEntry[]>([]);
  const [pendingEffects, setPendingEffects] = useState<PendingEffect[]>([]);
  const [applied, setApplied] = useState<PendingEffect[]>([]);
  const [snapshot, setSnapshot] = useState<Snapshot | null>(null);

  const [regionId, setRegionId] = useState<RegionId>("litoral");
  const [seed, setSeed] = useState("");
  const [series, setSeries] = useState<IndicatorsState[]>([]);
  const [policy, setPolicy] = useState<PolicyId>("");
  const [lens, setLens] = useState<TerritoryLens>("all");
  const [draft, setDraft] = useState<DraftPayload | null>(null);
  const region = REGIONS.find((r) => r.id === regionId) ?? REGIONS[0];

  const [revisions, setRevisions] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [quizDone, setQuizDone] = useState(false);
  const [runId, setRunId] = useState("");
  const [comparing, setComparing] = useState(false);
  const glossaryRef = useRef<HTMLDetailsElement>(null);
  const canRevise = revisions < 2;

  const years = mode === "annual" ? ANNUAL_YEARS : ROUND_YEARS;
  const totalRounds = years.length;
  const currentCard = cardFor(deck, series, history, roundIdx);
  const currentYear = phase === "won" ? 2050 : years[roundIdx] ?? 2050;
  const nextYear = years[roundIdx + 1] ?? 2050;
  const regime = regimeFor(seed, roundIdx, currentYear);
  const themeQuestions = currentCard ? QUESTIONS[currentCard.theme] : [];
  const question = themeQuestions[roundIdx % Math.max(1, themeQuestions.length)];

  const scheduled = pendingEffects.find(
    (e) => currentCard && e.source === `${currentYear} · ${currentCard.headline}`
  );

  const lowestKey = useMemo(() => {
    const entries = Object.entries(indicators) as [IndicatorKey, number][];
    entries.sort((a, b) => a[1] - b[1]);
    return entries[0]?.[0] ?? "budget";
  }, [indicators]);

  const startGame = (
    selectedMode: Mode = mode,
    selectedRegionId: RegionId = regionId
  ) => {
    const activeRegion =
      REGIONS.find((r) => r.id === selectedRegionId) ?? REGIONS[0];
    const code = seed.trim() || randomSeed();
    setRegionId(activeRegion.id);
    setMode(selectedMode);
    setSetupOpen(false);
    setSeed(code);
    setDeck(buildDeck(selectedMode, code));
    setSeries([{ ...activeRegion.start }]);
    setRevisions(0);
    setRunId(String(Date.now()));
    setPolicy("");
    setLens("all");
    setRoundIdx(0);
    setIndicators({ ...activeRegion.start });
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
    setSnapshot({
      roundIdx,
      indicators,
      history,
      pending: pendingEffects,
      applied,
      series,
      policy,
    });
    setLastOption(opt);
    setPicked(null);
    setQuizDone(false);

    const { after, real, queue, heavy, triggers } = resolveDecision({
      opt,
      regime,
      indicators,
      series,
      currentYear,
      currentCard,
      pendingEffects,
      roundIdx,
      totalRounds,
      mode,
      history,
    });
    setIndicators(after);
    setPendingEffects(queue);
    setHistory([
      {
        year: currentYear,
        round: roundIdx + 1,
        theme: currentCard.theme,
        headline: currentCard.headline,
        choiceLabel: opt.label,
        impacts: real,
        light: currentCard.light,
        heavy,
        triggers,
      },
      ...history,
    ]);
    setPhase("feedback");
  };

  const answerQuiz = (i: number) => {
    setPicked(i);
    if (!question || i !== question.answer) return;
    const key = [...INDICATOR_KEYS].sort(
      (a, b) => indicators[a] - indicators[b]
    )[0];
    const bonus = Math.min(3, 100 - indicators[key]);
    setIndicators({ ...indicators, [key]: indicators[key] + bonus });
    setHistory(
      history.map((h, n) =>
        n === 0
          ? { ...h, impacts: { ...h.impacts, [key]: h.impacts[key] + bonus } }
          : h
      )
    );
  };

  const findCollapsed = (state: IndicatorsState) =>
    INDICATOR_KEYS.find((k) => state[k] <= 0);

  const handleNextRound = () => {
    const collapsed = findCollapsed(indicators);
    if (collapsed) {
      setFailedKey(collapsed);
      setPhase("gameover");
      return;
    }
    const finished = roundIdx + 1 >= deck.length;
    const next = roundIdx + 1;
    const due = pendingEffects.filter((e) => e.applyAtRound <= next);
    const directive = POLICIES.find((p) => p.id === policy);
    const state = due.reduce(
      (acc, e) => applyImpacts(acc, e.impacts),
      directive ? applyImpacts(indicators, directive.impacts) : indicators
    );
    setSeries([...series.slice(0, roundIdx + 1), state]);
    let running = directive
      ? applyImpacts(indicators, directive.impacts)
      : indicators;
    const entries: DecisionLogEntry[] = due.map((e) => {
      const before = running;
      running = applyImpacts(running, e.impacts);
      return {
        year: years[next] ?? 2050,
        round: Math.min(next + 1, totalRounds),
        theme: e.theme,
        headline: `Efeito diferido: ${e.note}`,
        choiceLabel: `Origem: ${e.source}`,
        deferred: true,
        impacts: imp(
          running.budget - before.budget,
          running.energy - before.energy,
          running.waterCoast - before.waterCoast,
          running.social - before.social
        ),
      };
    });
    setIndicators(state);
    setHistory([...entries.reverse(), ...history]);
    setPendingEffects(pendingEffects.filter((e) => e.applyAtRound > next));
    setApplied(due);
    if (!finished) setRoundIdx(next);
    setLastOption(null);
    const after = findCollapsed(state);
    if (after) {
      setFailedKey(after);
      setPhase("gameover");
      return;
    }
    setPhase(finished ? "won" : "playing");
  };

  const handleRetryDecision = () => {
    if (!snapshot || !canRevise) return;
    setRevisions(revisions + 1);
    setRoundIdx(snapshot.roundIdx);
    setIndicators(snapshot.indicators);
    setHistory(snapshot.history);
    setPendingEffects(snapshot.pending);
    setApplied(snapshot.applied);
    setSeries(snapshot.series);
    setPolicy(snapshot.policy);
    setLastOption(null);
    setFailedKey(null);
    setPhase("playing");
  };

  useEffect(() => {
    if (phase === "intro") {
      setDraft(readDraft());
      return;
    }
    try {
      const payload: DraftPayload = {
        version: DRAFT_VERSION,
        mode,
        regionId,
        seed,
        phase,
        roundIdx,
        indicators,
        lastOption,
        failedKey,
        history,
        pendingEffects,
        applied,
        snapshot,
        series,
        policy,
        revisions,
        picked,
        quizDone,
        runId,
      };
      localStorage.setItem(DRAFT_KEY, JSON.stringify(payload));
    } catch { }
  }, [
    phase,
    mode,
    regionId,
    seed,
    roundIdx,
    indicators,
    lastOption,
    failedKey,
    history,
    pendingEffects,
    applied,
    snapshot,
    series,
    policy,
    revisions,
    picked,
    quizDone,
    runId,
  ]);

  const resume = () => {
    if (!draft) return;
    setSetupOpen(false);
    setMode(draft.mode);
    setRegionId(draft.regionId);
    setSeed(draft.seed);
    setDeck(buildDeck(draft.mode, draft.seed));
    setRoundIdx(draft.roundIdx);
    setIndicators(draft.indicators);
    setLastOption(draft.lastOption);
    setFailedKey(draft.failedKey);
    setHistory(draft.history);
    setPendingEffects(draft.pendingEffects);
    setApplied(draft.applied);
    setSnapshot(draft.snapshot);
    setSeries(draft.series);
    setPolicy(draft.policy);
    setRunId(draft.runId ?? draft.seed);
    setRevisions(draft.revisions ?? 0);
    setPicked(draft.picked ?? null);
    setQuizDone(draft.quizDone ?? true);
    setPhase(draft.phase);
  };

  const discardDraft = () => {
    try {
      localStorage.removeItem(DRAFT_KEY);
    } catch { }
    setDraft(null);
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.repeat || e.ctrlKey || e.metaKey || e.altKey || isTyping(e.target))
        return;
      const key = e.key.toLowerCase();
      if (key === "escape" && setupOpen) {
        setSetupOpen(false);
        return;
      }
      if (key === "h" && glossaryRef.current) {
        glossaryRef.current.open = !glossaryRef.current.open;
        return;
      }
      if (key === "r" && phase !== "intro") {
        if (window.confirm("Reiniciar o mandato atual?")) startGame(mode, regionId);
        return;
      }
      if (
        phase === "feedback" &&
        quizDone &&
        e.key === "Enter" &&
        !(e.target instanceof HTMLButtonElement)
      ) {
        handleNextRound();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  useEffect(() => {
    if (!runId || phase === "intro" || history.length === 0) return;
    const run: SavedRun = {
      id: runId,
      seed,
      mode,
      region: region.name,
      indicators,
      status:
        phase === "won"
          ? "concluído"
          : phase === "gameover"
            ? "crise"
            : "em curso",
      choices: history
        .filter((h) => !h.deferred)
        .map((h) => ({
          year: h.year,
          headline: h.headline,
          label: h.choiceLabel,
        }))
        .reverse(),
    };
    try {
      localStorage.setItem(
        RUNS_KEY,
        JSON.stringify(
          [run, ...readSavedRuns().filter((r) => r.id !== runId)].slice(0, 8)
        )
      );
    } catch { }
  }, [runId, phase, history, indicators, seed, mode, region.name]);

  const tools = (
    <button
      type="button"
      onClick={() => setComparing(true)}
      className="inline-flex shrink-0 items-center justify-center whitespace-nowrap rounded-xl border border-slate-300 bg-white px-4 py-4 text-xs font-bold tracking-wide text-slate-700 transition hover:border-teal-700 hover:text-teal-800"
    >
      Mandatos
    </button>
  );

  useEffect(() => {
    const query = new URLSearchParams(window.location.search);
    const code = (query.get("seed") ?? "")
      .toUpperCase()
      .replace(/[^A-Z0-9_-]/g, "")
      .slice(0, 24);
    if (code) setSeed(code);
    if (query.get("mode") === "25") setMode("annual");
    if (query.get("mode") === "10") setMode("short");
    const profile = REGIONS.find((r) => r.id === query.get("perfil"));
    if (profile) setRegionId(profile.id);
  }, []);

  useEffect(() => {
    const style = document.createElement("style");
    style.textContent =
      ":is(button,select,input,textarea,summary):focus-visible{outline:3px solid #0f766e!important;outline-offset:2px}";
    const live = document.createElement("div");
    live.id = "gt-live";
    live.className = "sr-only";
    live.setAttribute("aria-live", "polite");
    live.setAttribute("aria-atomic", "true");
    document.head.appendChild(style);
    document.body.appendChild(live);
    return () => {
      style.remove();
      live.remove();
    };
  }, []);

  useEffect(() => {
    const live = document.getElementById("gt-live");
    if (!live || phase === "intro") return;
    const alerts = INDICATOR_KEYS.filter((k) => indicators[k] < 35).map(
      (k) => `Alerta: ${INDICATORS_META[k].label} em ${indicators[k]} por cento.`
    );
    live.textContent = [
      phase === "won"
        ? "Balanço final de 2050."
        : phase === "gameover"
          ? "Relatório de crise."
          : `${mode === "annual" ? "Ano" : "Ciclo"} ${roundIdx + 1
          } de ${totalRounds}, ${currentYear}.`,
      ...applied.map((e) => `Efeito diferido aplicado: ${e.note}.`),
      ...alerts,
    ].join(" ");
  }, [phase, roundIdx, applied, indicators, mode, totalRounds, currentYear]);

  const bgGridStyle = {
    backgroundImage:
      "linear-gradient(to right, rgba(15, 23, 42, 0.04) 1px, transparent 1px), linear-gradient(to bottom, rgba(15, 23, 42, 0.04) 1px, transparent 1px)",
    backgroundSize: "32px 32px",
  };

  if (comparing) return <CompareScreen onClose={() => setComparing(false)} />;

  if (phase === "intro") {
    return (
      <div
        className="flex min-h-[100dvh] flex-col justify-center bg-[#F4F2EC] px-4 py-8 text-slate-900 sm:px-5 sm:py-12"
        style={bgGridStyle}
      >
        <div className="mx-auto w-full max-w-3xl space-y-6">
          <div>
            <h1 className="text-4xl font-black tracking-tight text-slate-900 sm:text-5xl">
              Gestor <span className="text-teal-700">Territorial</span>
            </h1>
            <p className="mt-3 max-w-2xl text-base leading-relaxed text-slate-600 sm:mt-4 sm:text-xl">
              Assume a gestão integrada de uma região costeira com serra,
              bacias hidrográficas e mar{" "}
              <strong className="text-slate-900">até 2050</strong>. Cada
              decisão afeta o orçamento, a rede elétrica, a água e a costa, e
              as comunidades locais.
            </p>
          </div>

          {draft && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-teal-200/80 bg-teal-50/70 px-3.5 py-2 text-xs text-teal-950">
              <span className="truncate font-medium">
                Rascunho: <strong className="font-bold">{draft.seed}</strong>
              </span>
              <div className="flex shrink-0 items-center gap-3">
                <button
                  type="button"
                  onClick={resume}
                  className="font-bold text-teal-800 underline underline-offset-2 hover:text-teal-950"
                >
                  Retomar
                </button>
                <button
                  type="button"
                  onClick={discardDraft}
                  className="text-slate-500 hover:text-rose-700"
                >
                  Descartar
                </button>
              </div>
            </div>
          )}

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <button
              type="button"
              onClick={() => setSetupOpen(true)}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-slate-900 px-7 py-4 text-sm font-bold tracking-wide text-white shadow-lg shadow-slate-900/15 transition hover:bg-teal-800 active:scale-[0.99]"
            >
              Iniciar Mandato
              <ChevronRight className="h-4 w-4" />
            </button>
            {tools}
          </div>
        </div>

        {setupOpen && (
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="setup-title"
            className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/45 p-4 backdrop-blur-xs"
            onClick={() => setSetupOpen(false)}
          >
            <div
              className="max-h-[90dvh] w-full max-w-xl overflow-y-auto rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-wider text-teal-700">
                    Configuração do mandato
                  </p>
                  <h2
                    id="setup-title"
                    className="mt-0.5 text-xl font-black text-slate-900"
                  >
                    Perfil regional e duração
                  </h2>
                </div>
                <button
                  type="button"
                  aria-label="Fechar"
                  onClick={() => setSetupOpen(false)}
                  className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <fieldset className="mt-4 grid gap-2 sm:grid-cols-3">
                <legend className="mb-1.5 text-xs font-bold uppercase tracking-wider text-slate-500">
                  Perfil regional
                </legend>
                {REGIONS.map((r) => (
                  <button
                    key={r.id}
                    type="button"
                    aria-pressed={regionId === r.id}
                    onClick={() => setRegionId(r.id)}
                    className={`rounded-2xl border p-3 text-left transition ${regionId === r.id
                        ? "border-teal-700 bg-teal-50/40 ring-2 ring-teal-700/20"
                        : "border-slate-200 bg-white hover:border-teal-600"
                      }`}
                  >
                    <span className="block text-xs font-black text-slate-900">
                      {r.name}
                    </span>
                    <span className="mt-1 block text-[11px] text-slate-500">
                      {r.note}
                    </span>
                  </button>
                ))}
              </fieldset>

              <div className="mt-4">
                <ControlPanelPreview region={region} />
              </div>

              <fieldset className="mt-4 space-y-2">
                <legend className="mb-1.5 text-xs font-bold uppercase tracking-wider text-slate-500">
                  Modo de jogo e ciclos
                </legend>
                {(
                  [
                    [
                      "short",
                      "Mandato Curto",
                      "10 ciclos · 2025–2050 · Ritmo de aula",
                    ],
                    [
                      "annual",
                      "Campanha Anual",
                      "25 anos · 2025–2050 · Com efeitos diferidos",
                    ],
                  ] as const
                ).map(([value, title, detail]) => (
                  <button
                    key={value}
                    type="button"
                    aria-pressed={mode === value}
                    onClick={() => setMode(value)}
                    className={`w-full rounded-2xl border p-3.5 text-left transition ${mode === value
                        ? "border-teal-700 bg-teal-50/40 ring-2 ring-teal-700/20"
                        : "border-slate-200 bg-white hover:border-teal-600"
                      }`}
                  >
                    <span className="block text-sm font-black text-slate-900">
                      {title}
                    </span>
                    <span className="mt-0.5 block text-xs text-slate-500">
                      {detail}
                    </span>
                  </button>
                ))}
              </fieldset>

              <div className="mt-5 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setSetupOpen(false)}
                  className="rounded-xl border border-slate-200 px-4 py-2.5 text-xs font-bold text-slate-600 transition hover:bg-slate-50"
                >
                  Voltar
                </button>
                <button
                  type="button"
                  onClick={() => startGame(mode, regionId)}
                  className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-6 py-2.5 text-xs font-bold uppercase tracking-wider text-white transition hover:bg-teal-800"
                >
                  Começar
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  if (phase === "gameover" && failedKey) {
    const report = CRISIS_REPORTS[failedKey];
    const pivot = history
      .filter((h) => !h.deferred)
      .map((h) => {
        const origin = `Origem: ${h.year} · ${h.headline}`;
        const delayed = history.filter(
          (d) => d.deferred && d.choiceLabel === origin
        );
        const loss = [h, ...delayed].reduce(
          (t, e) => t - Math.min(0, e.impacts[failedKey]),
          0
        );
        return { entry: h, loss };
      })
      .sort((a, b) => b.loss - a.loss)[0];

    return (
      <div
        className="flex min-h-[100dvh] flex-col bg-[#F4F2EC] text-slate-900"
        style={bgGridStyle}
      >
        <IndicatorBar
          indicators={indicators}
          currentYear={currentYear}
          region={region}
          seed={seed}
          revisions={revisions}
          mode={mode}
          years={years}
          roundIdx={roundIdx}
          totalRounds={totalRounds}
          tools={tools}
          onAbandon={() => setPhase("intro")}
        />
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
              {pivot && pivot.loss > 0 && (
                <div className="rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-900">
                  <strong className="block">
                    Decisão pivô · {pivot.entry.year}
                  </strong>
                  {pivot.entry.headline}: “{pivot.entry.choiceLabel}” custou{" "}
                  {pivot.loss} pts em {INDICATORS_META[failedKey].shortLabel}.
                </div>
              )}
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

              <DefenseCard />

              <div className="flex flex-wrap items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-3 text-xs font-bold uppercase tracking-wider text-slate-700 transition hover:bg-slate-50"
                >
                  <Printer className="h-4 w-4" />
                  Imprimir
                </button>
                <button
                  type="button"
                  onClick={handleRetryDecision}
                  disabled={!canRevise}
                  title={canRevise ? undefined : "Sem revisões disponíveis"}
                  className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-5 py-3 text-xs font-bold uppercase tracking-wider text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <Undo2 className="h-4 w-4" />
                  Corrigir Decisão ({2 - revisions} de 2)
                </button>
                <button
                  type="button"
                  onClick={() => startGame(mode, regionId)}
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

  if (phase === "won") {
    const avg = Math.round(
      (indicators.budget +
        indicators.energy +
        indicators.waterCoast +
        indicators.social) /
      4
    );
    const weakest = Math.min(...Object.values(indicators));
    const profile =
      avg >= 70 && weakest >= 55
        ? "Referência Europeia"
        : avg >= 50 && weakest >= 35
          ? "Resiliente"
          : "Sobrevivência";

    return (
      <div
        className="flex min-h-[100dvh] flex-col bg-[#F4F2EC] text-slate-900"
        style={bgGridStyle}
      >
        <IndicatorBar
          indicators={indicators}
          currentYear={currentYear}
          region={region}
          seed={seed}
          revisions={revisions}
          mode={mode}
          years={years}
          roundIdx={roundIdx}
          totalRounds={totalRounds}
          tools={tools}
          onAbandon={() => setPhase("intro")}
        />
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
              Concluíste {totalRounds}{" "}
              {mode === "annual" ? "anos de gestão" : "ciclos estratégicos"} com
              média de <strong className="text-slate-900">{avg}%</strong>. O
              setor mais frágil no fecho foi{" "}
              <strong className="text-slate-900">
                {INDICATORS_META[lowestKey].label}
              </strong>
              .
            </p>

            <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
              {INDICATOR_KEYS.map((key) => (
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

            <FinalReport
              history={history}
              series={series}
              context={`${profile} · ${revisions} revisões usadas · ${region.name
                } · ${mode === "annual"
                  ? "Campanha de 25 anos"
                  : "Mandato de 10 ciclos"
                } · seed ${seed} · diretriz final: ${POLICIES.find((p) => p.id === policy)?.name ?? "nenhuma"
                }`}
            />
            <button
              type="button"
              onClick={() => startGame(mode, regionId)}
              className="mt-6 inline-flex items-center gap-2 rounded-xl bg-slate-900 px-8 py-3.5 text-xs font-bold uppercase tracking-widest text-white transition hover:bg-teal-800"
            >
              <RotateCcw className="h-4 w-4" />
              Jogar Novo Mandato
            </button>
          </div>
        </main>
      </div>
    );
  }

  const latestImpacts = history[0]?.impacts;
  const maxAbs = latestImpacts
    ? Math.max(...INDICATOR_KEYS.map((k) => Math.abs(latestImpacts[k])))
    : 0;

  return (
    <div
      className="flex min-h-[100dvh] flex-col bg-[#F4F2EC] text-slate-900"
      style={bgGridStyle}
    >
      <IndicatorBar
        indicators={indicators}
        currentYear={currentYear}
        region={region}
        seed={seed}
        revisions={revisions}
        mode={mode}
        years={years}
        roundIdx={roundIdx}
        totalRounds={totalRounds}
        tools={tools}
        onAbandon={() => setPhase("intro")}
      />

      <main className="mx-auto grid w-full max-w-6xl flex-1 grid-cols-1 gap-6 px-4 py-6 sm:px-6 lg:grid-cols-12">
        <div className="space-y-5 lg:col-span-8">
          {currentCard && (
            <>
              {applied.length > 0 && (
                <div className="rounded-2xl border border-amber-200 bg-amber-50 px-4 py-2.5 text-xs text-amber-900">
                  {applied.map((e) => (
                    <p key={e.source + e.note}>
                      <strong>Efeito diferido aplicado:</strong> {e.note} (
                      {describeImpacts(e.impacts)})
                    </p>
                  ))}
                </div>
              )}
              {INDICATOR_KEYS.filter((k) => indicators[k] < 35).map((k) => (
                <p
                  key={k}
                  className={`rounded-2xl border px-4 py-2 text-xs font-bold ${indicators[k] < 20
                      ? "border-rose-300 bg-rose-50 text-rose-900"
                      : "border-amber-200 bg-amber-50 text-amber-900"
                    }`}
                >
                  {indicators[k] < 20
                    ? "Risco crítico, tutela em alerta"
                    : "Atenção da tutela"}
                  : {INDICATORS_META[k].label} em {indicators[k]}%.
                </p>
              ))}
              <TerritorySchematic
                key={`${roundIdx}-${phase}`}
                lens={lens}
                onLens={setLens}
                event={
                  phase === "feedback" && lastOption
                    ? eventLabel(history[0]?.impacts ?? lastOption.impacts)
                    : undefined
                }
                theme={currentCard.theme}
                indicators={indicators}
                year={currentYear}
                scenarioText={`${currentCard.headline} ${currentCard.context}`}
              />

              <article className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-lg shadow-slate-900/5">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 bg-slate-50/80 px-5 py-3 sm:px-6">
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                    <FileText className="h-3.5 w-3.5" />
                    {currentCard.light
                      ? "Gestão corrente"
                      : `Despacho n.º ${roundIdx + 1}`}{" "}
                    · {currentYear}
                  </span>
                  {!currentCard.light && <HorizonBadge card={currentCard} />}
                  <span
                    className="rounded-full border border-sky-200 bg-sky-50 px-2.5 py-0.5 text-[10px] font-bold text-sky-800"
                    title="Modera os efeitos em Água/Costa e Energia"
                  >
                    {regime.name}
                  </span>
                  <span
                    className={`rounded-full border px-3 py-0.5 text-[10px] font-bold uppercase tracking-wider ${THEME_BADGE[currentCard.theme]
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
                  {regime.name !== "Ano Normal" && (
                    <p className="mt-2 text-xs font-bold text-sky-800">
                      {regime.name}: os efeitos em Água/Costa e Energia podem ser
                      amplificados ou atenuados.
                    </p>
                  )}
                  <details
                    ref={glossaryRef}
                    key={roundIdx}
                    className="mt-3 text-xs text-slate-600"
                  >
                    <summary className="cursor-pointer font-bold text-teal-800">
                      Leitura de Gabinete (H)
                    </summary>
                    <dl className="mt-2 space-y-1.5 rounded-2xl bg-slate-50 p-3">
                      {GLOSSARY.map(([term, text]) => (
                        <div key={term}>
                          <dt className="inline font-bold">{term}: </dt>
                          <dd className="inline">{text}</dd>
                        </div>
                      ))}
                    </dl>
                  </details>
                </div>
              </article>

              {phase === "playing" ? (
                <DecisionList
                  key={roundIdx}
                  options={currentCard.options}
                  onConfirm={handleChoose}
                />
              ) : !quizDone && question ? (
                <QuizCard
                  question={question}
                  picked={picked}
                  onPick={answerQuiz}
                  onContinue={() => setQuizDone(true)}
                />
              ) : (
                lastOption && (
                  <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-lg shadow-slate-900/5">
                    <div className="flex items-center gap-2 border-b border-slate-100 bg-teal-50/70 px-5 py-3 text-xs font-bold uppercase tracking-wider text-teal-900 sm:px-6">
                      <CheckCircle2 className="h-4 w-4 text-teal-700" />
                      Medida Aplicada — Consequências
                    </div>

                    <div className="space-y-4 p-5 sm:p-6">
                      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                        {INDICATOR_KEYS.map((key) => {
                          const delta = history[0]?.impacts[key] ?? 0;
                          const isTop =
                            maxAbs > 0 && Math.abs(delta) === maxAbs;
                          return (
                            <div
                              key={key}
                              className={`flex flex-col items-center justify-center rounded-xl border px-3 py-2.5 ${delta > 0
                                  ? "border-emerald-200 bg-emerald-50/70 text-emerald-800"
                                  : delta < 0
                                    ? "border-rose-200 bg-rose-50/70 text-rose-800"
                                    : "border-slate-200 bg-slate-50 text-slate-400"
                                } ${isTop
                                  ? "ring-2 ring-slate-900/25 motion-safe:animate-pulse"
                                  : ""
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
                        })}
                      </div>

                      <ClosestToCrisis indicators={indicators} />
                      {history[0]?.triggers?.map((t) => (
                        <p
                          key={t}
                          className="rounded-2xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-900"
                        >
                          <strong>Causa → efeito:</strong> {t}
                        </p>
                      ))}
                      {applied.map((e) => (
                        <p
                          key={e.source + e.note}
                          className="rounded-2xl bg-amber-50 p-3 text-xs text-amber-900"
                        >
                          <strong>Aplicado no início de {currentYear}:</strong>{" "}
                          {e.note} ({describeImpacts(e.impacts)})
                        </p>
                      ))}
                      {scheduled && (
                        <p className="rounded-2xl border border-dashed border-amber-300 p-3 text-xs text-amber-900">
                          Esta decisão terá um efeito diferido em{" "}
                          <strong>{years[scheduled.applyAtRound] ?? 2050}</strong>.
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

        <MinisterSidebar
          policy={policy}
          onPolicyChange={setPolicy}
          disabled={phase !== "playing"}
          indicators={indicators}
          previousIndicators={snapshot?.indicators}
          startIndicators={region.start}
          mode={mode}
          pendingEffects={pendingEffects}
          years={years}
          projector={false}
          history={history}
          totalRounds={totalRounds}
        />
      </main>
    </div>
  );
}
