// Só para desenvolvimento: nenhum código da aplicação deve importar este ficheiro.
// Correr: npx tsx src/lib/balanceCheck.ts   (ou "balance": "tsx src/lib/balanceCheck.ts" em package.json)
import {
  applyImpacts,
  buildDeck,
  cardFor,
  INDICATOR_KEYS,
  type IndicatorsState,
  REGIONS,
  regimeFor,
  resolveDecision,
} from "@/lib/territoryEngine";

type Option = Parameters<typeof resolveDecision>[0]["opt"];
const sum = (o: Option, f: (n: number) => number) =>
  INDICATOR_KEYS.reduce((t, k) => t + f(o.impacts[k]), 0);

// Cada estratégia pontua as opções; é escolhida a de maior pontuação
const STRATEGIES: Record<string, (o: Option, now: IndicatorsState) => number> = {
  conservadora: (o) => -sum(o, Math.abs),
  equilibrada: (o, now) =>
    Math.min(...INDICATOR_KEYS.map((k) => now[k] + o.impacts[k])),
  agressiva: (o) => sum(o, (n) => Math.max(0, n)),
};

export function balanceCheck(
  n = 500,
  mode: "short" | "annual" = "annual",
  regionIndex = 0
) {
  return Object.entries(STRATEGIES).map(([name, score]) => {
    const collapses = { budget: 0, energy: 0, waterCoast: 0, social: 0 };
    const totals = { budget: 0, energy: 0, waterCoast: 0, social: 0 };
    let survivors = 0;
    let deadlocks = 0;

    for (let game = 0; game < n; game++) {
      const seed = `sim-${game}`;
      const deck = buildDeck(mode, seed);
      let indicators: IndicatorsState = { ...REGIONS[regionIndex].start };
      const series = [indicators];
      let history: Parameters<typeof resolveDecision>[0]["history"] = [];
      let pending: Parameters<typeof resolveDecision>[0]["pendingEffects"] = [];
      let collapsedEarly = false;

      for (let round = 0; round < deck.length; round++) {
        const card = cardFor(deck, series, history, round);
        const opt = [...card.options].sort(
          (a, b) => score(b, indicators) - score(a, indicators)
        )[0];
        const year = mode === "annual" ? 2025 + round : round;
        const r = resolveDecision({
          opt,
          currentCard: card,
          currentYear: year,
          regime: regimeFor(seed, round, year),
          indicators,
          series,
          history,
          pendingEffects: pending,
          roundIdx: round,
          totalRounds: deck.length,
          mode,
        });
        history = [
          {
            year,
            round: round + 1,
            theme: card.theme,
            headline: card.headline,
            choiceLabel: opt.label,
            impacts: r.real,
            heavy: r.heavy,
          },
          ...history,
        ];
        const due = r.queue.filter((e) => e.applyAtRound <= round + 1);
        pending = r.queue.filter((e) => e.applyAtRound > round + 1);
        indicators = due.reduce((s, e) => applyImpacts(s, e.impacts), r.after);
        series.push(indicators);
        if (INDICATOR_KEYS.some((k) => indicators[k] <= 0)) {
          if (round < deck.length - 1) collapsedEarly = true;
          break;
        }
      }

      if (collapsedEarly) deadlocks++;
      const failed = INDICATOR_KEYS.filter((k) => indicators[k] <= 0);
      failed.forEach((k) => collapses[k]++);
      if (failed.length === 0) {
        survivors++;
        INDICATOR_KEYS.forEach((k) => (totals[k] += indicators[k]));
      }
    }

    return {
      estrategia: name,
      sobrevivencia: `${Math.round((survivors / n) * 100)}%`,
      deadlocks,
      ...Object.fromEntries(
        INDICATOR_KEYS.map((k) => [
          `colapso_${k}`,
          `${Math.round((collapses[k] / n) * 100)}%`,
        ])
      ),
      ...Object.fromEntries(
        INDICATOR_KEYS.map((k) => [
          `media_${k}`,
          survivors ? Math.round(totals[k] / survivors) : null,
        ])
      ),
    };
  });
}

// Uso: balanceCheck.ts [partidas] [perfil: 0, 1 ou 2]
if (
  typeof process !== "undefined" &&
  process.argv[1]?.includes("balanceCheck")
) {
  const n = Math.max(1, Number(process.argv[2]) || 500);
  const region = REGIONS[Number(process.argv[3])] ? Number(process.argv[3]) : 0;
  for (const mode of ["short", "annual"] as const) {
    console.log(
      `\n${mode === "short" ? "10 ciclos" : "25 anos"} · ${
        REGIONS[region].name
      } · ${n} partidas`
    );
    const rows = balanceCheck(n, mode, region);
    for (const r of rows) {
      const rate = parseInt(r.sobrevivencia, 10);
      const verdict =
        rate >= 95
          ? "talvez demasiado fácil"
          : rate <= 5
          ? "quase impossível"
          : "com risco real";
      console.log(
        `  ${r.estrategia.padEnd(13)} sobrevive ${r.sobrevivencia.padStart(
          4
        )} (${verdict}, deadlocks: ${r.deadlocks})`
      );
    }
    console.table(rows);
  }
}
