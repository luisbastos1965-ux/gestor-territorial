"use client";

import { useState } from "react";
import {
  Wallet,
  Zap,
  Waves,
  Users,
  Compass,
  RotateCcw,
  AlertTriangle,
  Trophy,
  ChevronRight,
  Undo2,
  ArrowUp,
  ArrowDown,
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

const TOTAL_ROUNDS = 10;
const START_YEAR = 2025;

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

function IndicatorIcon({ type }: { type: IndicatorKey }) {
  switch (type) {
    case "budget":
      return <Wallet className="h-3.5 w-3.5" />;
    case "energy":
      return <Zap className="h-3.5 w-3.5" />;
    case "waterCoast":
      return <Waves className="h-3.5 w-3.5" />;
    case "social":
      return <Users className="h-3.5 w-3.5" />;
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
  const currentYear = START_YEAR + roundIdx;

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

  // === ECRÃ INICIAL ===
  if (phase === "intro") {
    return (
      <div className="relative flex min-h-[100dvh] flex-col items-center justify-center overflow-hidden bg-[#020617] px-5 py-8 text-slate-100">
        <div className="pointer-events-none absolute -top-24 left-1/4 h-80 w-80 rounded-full bg-blue-600/20 blur-[120px]" />
        <div className="pointer-events-none absolute -bottom-24 right-1/4 h-80 w-80 rounded-full bg-amber-500/15 blur-[120px]" />

        <div className="relative flex w-full max-w-lg flex-col items-center text-center">
          <div className="mb-5 flex h-20 w-20 items-center justify-center rounded-full border-2 border-amber-400/70 bg-blue-950/80 text-amber-300 shadow-[0_0_30px_rgba(251,191,36,0.3)]">
            <Compass className="h-10 w-10" />
          </div>

          <h1 className="flex flex-col items-center uppercase">
            <span className="text-xs font-bold tracking-[0.28em] text-amber-200/85">
              Simulador de Gestão · 2025–2035
            </span>
            <span className="mt-1 bg-gradient-to-b from-white via-amber-100 to-amber-400 bg-clip-text text-3xl font-black tracking-wide text-transparent sm:text-4xl">
              Gestor Territorial
            </span>
          </h1>

          <p className="mt-4 text-sm leading-relaxed text-slate-300">
            Assumes o cargo de <strong>Secretário de Estado</strong> durante{" "}
            <strong>10 anos</strong>. Equilibra{" "}
            <span className="text-amber-300">Orçamento</span>,{" "}
            <span className="text-sky-300">Energia</span>,{" "}
            <span className="text-emerald-300">Água & Costa</span> e{" "}
            <span className="text-purple-300">Apoio Social</span>. Se algum
            indicador chegar a <strong>0%</strong>, é crise imediata.
          </p>

          <button
            type="button"
            onClick={startGame}
            className="mt-8 inline-flex w-full max-w-xs items-center justify-center rounded-full border border-amber-300/60 bg-gradient-to-r from-amber-500 via-yellow-400 to-amber-500 px-8 py-3.5 text-sm font-black uppercase tracking-widest text-slate-950 shadow-[0_0_35px_rgba(251,191,36,0.4)] transition hover:scale-[1.03]"
          >
            Iniciar Mandato
          </button>
        </div>
      </div>
    );
  }

  // === BARRA SUPERIOR DOS 4 INDICADORES ===
  const IndicatorBar = () => (
    <header className="sticky top-0 z-20 border-b border-blue-900/60 bg-[#040c21]/90 px-3 py-3 backdrop-blur-md sm:px-5">
      <div className="mx-auto max-w-3xl space-y-2.5">
        <div className="flex items-center justify-between text-xs">
          <span className="font-black uppercase tracking-[0.18em] text-amber-300">
            {currentYear} · Ronda {roundIdx + 1}/{TOTAL_ROUNDS}
          </span>
          <button
            type="button"
            onClick={() => setPhase("intro")}
            className="text-[11px] font-bold text-slate-400 transition hover:text-rose-300"
          >
            Sair
          </button>
        </div>

        <div className="grid grid-cols-4 gap-2">
          {(Object.keys(INDICATORS_META) as IndicatorKey[]).map((key) => {
            const val = indicators[key];
            const low = val <= 25;
            const barColor = low
              ? "bg-rose-500"
              : key === "budget"
              ? "bg-amber-400"
              : key === "energy"
              ? "bg-sky-400"
              : key === "waterCoast"
              ? "bg-emerald-400"
              : "bg-violet-400";

            return (
              <div
                key={key}
                className={`rounded-xl border px-2 py-1.5 ${
                  low
                    ? "border-rose-500/70 bg-rose-950/35 animate-pulse"
                    : "border-blue-800/60 bg-slate-950/70"
                }`}
              >
                <div className="flex items-center justify-between gap-1 text-[9px] font-bold uppercase tracking-wider text-slate-300 sm:text-[10px]">
                  <span className="flex items-center gap-1 truncate">
                    <IndicatorIcon type={key} />
                    <span className="hidden sm:inline">
                      {INDICATORS_META[key].shortLabel}
                    </span>
                  </span>
                  <span
                    className={`tabular-nums ${
                      low ? "text-rose-300 font-black" : "text-white"
                    }`}
                  >
                    {val}%
                  </span>
                </div>
                <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${barColor}`}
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
      <div className="flex min-h-[100dvh] flex-col bg-[#020617] text-slate-100">
        <IndicatorBar />
        <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col items-center justify-center px-5 py-8">
          <div className="w-full rounded-3xl border-2 border-rose-500/60 bg-gradient-to-b from-rose-950/50 to-[#040c21] p-6 text-center shadow-2xl sm:p-8">
            <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full border border-rose-400/70 bg-rose-500/15 text-rose-300">
              <AlertTriangle className="h-7 w-7" />
            </div>
            <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-rose-300">
              Crise em {currentYear} · Ronda {roundIdx + 1}
            </p>
            <h2 className="mt-1 text-2xl font-black text-white">
              {report.title}
            </h2>

            <div className="mt-5 space-y-3 rounded-2xl border border-white/10 bg-slate-950/60 p-4 text-left text-sm leading-relaxed">
              <p className="text-slate-200">
                <strong className="text-rose-300">Causa → Efeito: </strong>
                {report.cause}
              </p>
              <p className="text-slate-300">
                <strong className="text-amber-300">Lição Geográfica: </strong>
                {report.lesson}
              </p>
            </div>

            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={handleRetryDecision}
                className="inline-flex items-center gap-2 rounded-full border border-amber-400/60 bg-amber-500/20 px-6 py-3 text-xs font-bold uppercase tracking-wider text-amber-200 transition hover:bg-amber-500/35"
              >
                <Undo2 className="h-4 w-4" />
                Corrigir Decisão
              </button>
              <button
                type="button"
                onClick={startGame}
                className="inline-flex items-center gap-2 rounded-full bg-white px-6 py-3 text-xs font-black uppercase tracking-wider text-slate-950 transition hover:bg-amber-300"
              >
                <RotateCcw className="h-4 w-4" />
                Recomeçar 2025
              </button>
            </div>
          </div>
        </main>
      </div>
    );
  }

  // === VITÓRIA (CHEGOU A 2035) ===
  if (phase === "won") {
    return (
      <div className="flex min-h-[100dvh] flex-col bg-[#020617] text-slate-100">
        <IndicatorBar />
        <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col items-center justify-center px-5 py-8">
          <div className="w-full rounded-3xl border-2 border-amber-400/70 bg-gradient-to-b from-amber-950/35 to-[#040c21] p-7 text-center shadow-2xl">
            <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full border-2 border-amber-400 bg-amber-500/15 text-amber-300">
              <Trophy className="h-8 w-8" />
            </div>
            <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-amber-400">
              Mandato Completo · 2025–2035
            </p>
            <h2 className="mt-1 text-2xl font-black text-white sm:text-3xl">
              Território Sustentável!
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-slate-300">
              Conseguiste equilibrar os 4 indicadores vitais ao longo de 10 anos
              de decisões complexas em Relevo, Água, Energia e Litoral.
            </p>

            <button
              type="button"
              onClick={startGame}
              className="mt-7 inline-flex items-center gap-2 rounded-full bg-amber-400 px-8 py-3.5 text-xs font-black uppercase tracking-widest text-slate-950 transition hover:bg-amber-300"
            >
              <RotateCcw className="h-4 w-4" />
              Jogar Novo Mandato
            </button>
          </div>
        </main>
      </div>
    );
  }

  // === PALCO DE DECISÃO / FEEDBACK ===
  return (
    <div className="flex min-h-[100dvh] flex-col bg-[#020617] text-slate-100">
      <IndicatorBar />

      <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col justify-center px-4 py-6">
        {currentCard && (
          <div className="space-y-4">
            {/* Cartão da Notícia / Evento */}
            <div className="rounded-3xl border-2 border-blue-400/60 bg-gradient-to-b from-[#0b2152] via-[#07153a] to-[#040c21] p-5 shadow-xl sm:p-6">
              <span className="inline-block rounded-full border border-blue-400/40 bg-blue-950/70 px-3 py-0.5 text-[10px] font-bold uppercase tracking-wider text-blue-200">
                {currentCard.theme}
              </span>
              <h2 className="mt-3 text-lg font-black leading-snug text-white sm:text-2xl">
                {currentCard.headline}
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-slate-300">
                {currentCard.context}
              </p>
            </div>

            {phase === "playing" ? (
              <div className="space-y-3">
                {currentCard.options.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => handleChoose(opt)}
                    className="w-full rounded-2xl border-2 border-blue-400/40 bg-gradient-to-r from-[#07163b] via-[#0b2259] to-[#07163b] px-5 py-4 text-left text-sm font-semibold leading-snug text-slate-100 transition hover:border-amber-400 hover:from-[#0c235c] hover:to-[#0c235c]"
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            ) : (
              lastOption && (
                <div className="space-y-4 rounded-3xl border border-amber-400/45 bg-slate-950/80 p-5 shadow-xl">
                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                    {(Object.keys(INDICATORS_META) as IndicatorKey[]).map(
                      (key) => {
                        const delta = lastOption.impacts[key];
                        return (
                          <div
                            key={key}
                            className="flex items-center justify-between rounded-xl border border-blue-900/60 bg-slate-900/70 px-3 py-2 text-xs"
                          >
                            <span className="truncate font-semibold text-slate-300">
                              {INDICATORS_META[key].shortLabel}
                            </span>
                            <span
                              className={`inline-flex items-center font-black tabular-nums ${
                                delta > 0
                                  ? "text-emerald-300"
                                  : delta < 0
                                  ? "text-rose-300"
                                  : "text-slate-500"
                              }`}
                            >
                              {delta > 0 && <ArrowUp className="h-3 w-3" />}
                              {delta < 0 && <ArrowDown className="h-3 w-3" />}
                              {delta > 0 ? `+${delta}` : delta}
                            </span>
                          </div>
                        );
                      }
                    )}
                  </div>

                  <p className="text-sm leading-relaxed text-slate-200">
                    {lastOption.explanation}
                  </p>

                  <button
                    type="button"
                    onClick={handleNextRound}
                    className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-white px-6 py-3.5 text-xs font-black uppercase tracking-widest text-slate-950 transition hover:bg-amber-300"
                  >
                    {roundIdx + 1 >= deck.length
                      ? "Ver Balanço Final"
                      : `Avançar para ${currentYear + 1}`}
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>
              )
            )}
          </div>
        )}
      </main>
    </div>
  );
}
