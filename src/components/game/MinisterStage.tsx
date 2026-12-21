"use client";

import { useState } from "react";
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
} from "lucide-react";
import {
  CRISIS_REPORTS,
  DecisionOption,
  INDICATORS_META,
  IndicatorKey,
  SCENARIOS,
  ScenarioCard,
} from "@/data/scenarios";

type Phase = "intro" | "playing" | "feedback" | "gameover" | "won";

interface IndicatorsState {
  budget: number;
  energy: number;
  waterCoast: number;
  social: number;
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

export function MinisterStage() {
  const [phase, setPhase] = useState<Phase>("intro");
  const [deck, setDeck] = useState<ScenarioCard[]>([]);
  const [roundIdx, setRoundIdx] = useState(0);
  const [indicators, setIndicators] =
    useState<IndicatorsState>(INITIAL_INDICATORS);
  const [prevIndicators, setPrevIndicators] =
    useState<IndicatorsState>(INITIAL_INDICATORS);
  const [lastOption, setLastOption] = useState<DecisionOption | null>(null);
  const [failedKey, setFailedKey] = useState<IndicatorKey | null>(null);

  const currentCard = deck[roundIdx];
  const currentYear = ROUND_YEARS[roundIdx] ?? 2050;
  const nextYear = ROUND_YEARS[roundIdx + 1] ?? 2050;

  const startGame = () => {
    setDeck(shuffle(SCENARIOS).slice(0, TOTAL_ROUNDS));
    setRoundIdx(0);
    setIndicators(INITIAL_INDICATORS);
    setPrevIndicators(INITIAL_INDICATORS);
    setLastOption(null);
    setFailedKey(null);
    setPhase("playing");
  };

  const handleChoose = (opt: DecisionOption) => {
    setPrevIndicators(indicators);
    setLastOption(opt);

    const nextState: IndicatorsState = {
      budget: clamp(indicators.budget + opt.impacts.budget),
      energy: clamp(indicators.energy + opt.impacts.energy),
      waterCoast: clamp(indicators.waterCoast + opt.impacts.waterCoast),
      social: clamp(indicators.social + opt.impacts.social),
    };

    setIndicators(nextState);
    setPhase("feedback");
  };

  const handleNextRound = () => {
    const collapsed = (Object.keys(indicators) as IndicatorKey[]).find(
      (k) => indicators[k] <= 0
    );

    if (collapsed) {
      setFailedKey(collapsed);
      setPhase("gameover");
      return;
    }

    if (roundIdx + 1 >= deck.length) {
      setPhase("won");
      return;
    }

    setRoundIdx((prev) => prev + 1);
    setLastOption(null);
    setPhase("playing");
  };

  const handleRetryDecision = () => {
    setIndicators(prevIndicators);
    setLastOption(null);
    setFailedKey(null);
    setPhase("playing");
  };

  const bgGridStyle = {
    backgroundImage:
      "linear-gradient(to right, rgba(15, 23, 42, 0.04) 1px, transparent 1px), linear-gradient(to bottom, rgba(15, 23, 42, 0.04) 1px, transparent 1px)",
    backgroundSize: "32px 32px",
  };

  // === ECRÃ INICIAL (ESTILO BRIEFING DE GABINETE) ===
  if (phase === "intro") {
    return (
      <div
        className="flex min-h-[100dvh] flex-col justify-center bg-[#F4F2EC] px-5 py-10 text-slate-900"
        style={bgGridStyle}
      >
        <div className="mx-auto grid w-full max-w-5xl grid-cols-1 items-center gap-8 lg:grid-cols-12">
          {/* Coluna Esquerda: Título e Briefing */}
          <div className="space-y-6 lg:col-span-7">
            <div>
              <h1 className="text-4xl font-black tracking-tight text-slate-900 sm:text-5xl">
                Gestor <span className="text-teal-700">Territorial</span>
              </h1>
              <p className="mt-4 max-w-xl text-lg leading-relaxed text-slate-600 sm:text-xl">
                Assume a gestão integrada de uma região costeira com serra,
                bacias hidrográficas e mar{" "}
                <strong className="text-slate-900">até 2050</strong>. Cada
                decisão afeta o orçamento, a rede elétrica, a água e a costa, e
                as comunidades locais.
              </p>
            </div>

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

          {/* Coluna Direita: Painel dos 4 Indicadores Vitais */}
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

  // === BARRA SUPERIOR DE GESTÃO (DASHBOARD) ===
  const IndicatorBar = () => (
    <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/95 backdrop-blur-md">
      <div className="mx-auto max-w-4xl px-4 py-3 sm:px-6">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3">
          <div className="flex items-center gap-3">
            <span className="rounded-lg bg-slate-900 px-2.5 py-1 text-xs font-black tabular-nums tracking-wider text-white">
              {currentYear}
            </span>
            <div className="flex items-center gap-1.5">
              {Array.from({ length: TOTAL_ROUNDS }).map((_, i) => (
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
            <span className="hidden text-xs font-semibold text-slate-500 sm:inline">
              Ciclo {roundIdx + 1} de {TOTAL_ROUNDS}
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

        {/* 4 Indicadores Vitais */}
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

  // === GAME OVER (RELATÓRIO DE CRISE) ===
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

  // === VITÓRIA (CHEGOU A 2050) ===
  if (phase === "won") {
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
              Horizonte 2050 Alcançado
            </p>
            <h2 className="mt-1 text-3xl font-black text-slate-900">
              Território Sustentável!
            </h2>
            <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-slate-600">
              Concluíste o plano estratégico 2025–2050 mantendo todos os
              indicadores vitais equilibrados.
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

  // === PALCO PRINCIPAL (DESPACHO / DECISÃO) ===
  return (
    <div
      className="flex min-h-[100dvh] flex-col bg-[#F4F2EC] text-slate-900"
      style={bgGridStyle}
    >
      <IndicatorBar />

      <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col justify-center px-4 py-6 sm:px-6">
        {currentCard && (
          <div className="space-y-5">
            {/* Cartão de Briefing / Notícia */}
            <article className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-lg shadow-slate-900/5">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 bg-slate-50/80 px-5 py-3 sm:px-6">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  <FileText className="h-3.5 w-3.5" />
                  Despacho n.º {roundIdx + 1} · {currentYear}
                </span>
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
              <div className="space-y-3">
                <p className="px-1 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  Escolhe a medida a aplicar:
                </p>
                {currentCard.options.map((opt, idx) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => handleChoose(opt)}
                    className="group flex w-full items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-4 text-left shadow-sm transition hover:border-teal-600 hover:shadow-md sm:p-5"
                  >
                    <div className="flex min-w-0 items-start gap-3.5">
                      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-xs font-black text-slate-600 transition group-hover:bg-teal-600 group-hover:text-white">
                        {idx + 1}
                      </span>
                      <span className="text-sm font-bold leading-snug text-slate-800 sm:text-base">
                        {opt.label}
                      </span>
                    </div>
                    <ChevronRight className="h-5 w-5 shrink-0 text-slate-300 transition group-hover:translate-x-0.5 group-hover:text-teal-600" />
                  </button>
                ))}
              </div>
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
          </div>
        )}
      </main>
    </div>
  );
}
