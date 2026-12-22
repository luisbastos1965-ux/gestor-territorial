"use client";

import { useState } from "react";
import {
  FileText,
  History,
  ShieldAlert,
  Timer,
  TrendingUp,
  Wrench,
} from "lucide-react";
import { INDICATORS_META, IndicatorKey } from "@/data/scenarios";
import {
  type DecisionLogEntry,
  describeImpacts,
  INDICATOR_KEYS,
  type IndicatorsState,
  type Mode,
  POLICIES,
  type PendingEffect,
  type PolicyId,
  STAKEHOLDERS,
  tensions,
} from "@/lib/territoryEngine";

const CARD = "rounded-3xl border border-slate-200 bg-white p-5 shadow-sm";
const TITLE =
  "flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-500";
const signed = (n: number) => (n > 0 ? `+${n}` : `${n}`);
const tone = (n: number) =>
  n > 0
    ? "bg-emerald-50 text-emerald-800"
    : n < 0
    ? "bg-rose-50 text-rose-800"
    : "bg-slate-100 text-slate-500";

function StakeholderCard({ history }: { history: DecisionLogEntry[] }) {
  const t = tensions(
    history
      .filter((h) => !h.deferred)
      .map((h) => h.impacts)
      .reverse()
  );

  return (
    <section className={CARD}>
      <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
        Pressão dos grupos
      </h3>
      <ul className="mt-2 space-y-1.5">
        {STAKEHOLDERS.map((g) => (
          <li
            key={g.id}
            className="flex items-center justify-between text-xs font-bold text-slate-700"
          >
            {g.name}
            <span className={t[g.id] === 2 ? "text-rose-700" : "text-slate-500"}>
              {["Tolerante", "Desgastado", "À beira do protesto"][t[g.id]]}
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}

function AttentionCard({
  indicators,
  previous,
  start,
}: {
  indicators: IndicatorsState;
  previous?: IndicatorsState;
  start: IndicatorsState;
}) {
  const key = [...INDICATOR_KEYS].sort(
    (a, b) => indicators[a] - indicators[b]
  )[0];
  const value = indicators[key];
  const delta = value - start[key];
  const critical = value <= 25;
  const step = previous ? value - previous[key] : 0;
  const trend = critical
    ? "Risco iminente"
    : step < 0
    ? "Em queda"
    : step > 0
    ? "Em recuperação"
    : "Estável";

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
          className={`h-full rounded-full transition-all duration-700 ${
            critical
              ? "bg-rose-600"
              : value < 40
              ? "bg-amber-500"
              : "bg-teal-700"
          }`}
          style={{ width: `${value}%` }}
        />
        <span className="absolute -inset-y-1 left-1/4 w-px bg-rose-500" />
      </div>
      <p className="mt-2 text-xs font-bold text-slate-700">
        {value} pts acima da crise (0%)
      </p>
      <p
        className={`mt-1 text-xs font-bold ${
          critical || step < 0 ? "text-rose-700" : "text-teal-800"
        }`}
      >
        Tendência: {trend}
        {step !== 0 && ` (${signed(step)} desde a última decisão)`}
      </p>
      <p className="mt-1 text-xs leading-relaxed text-slate-500">
        É o eixo com menor margem
        {delta < 0
          ? `: perdeu ${-delta} pts desde o início`
          : delta > 0
          ? `: subiu ${delta} pts desde o início`
          : ""}
        .{" "}
        {critical
          ? "Já está na zona crítica."
          : `Faltam ${value - 25} pts para a zona crítica.`}
      </p>
    </section>
  );
}

function TrajectoryCard({
  indicators,
  start,
}: {
  indicators: IndicatorsState;
  start: IndicatorsState;
}) {
  const scale = Math.max(
    20,
    ...INDICATOR_KEYS.map((k) => Math.abs(indicators[k] - start[k]))
  );

  return (
    <section className={CARD}>
      <h3 className={TITLE}>
        <TrendingUp className="h-4 w-4 text-teal-700" /> Balanço de Trajetória
      </h3>
      <p className="mt-1 text-[11px] text-slate-400">
        Variação acumulada desde 2025
      </p>
      <ul className="mt-2 space-y-2">
        {INDICATOR_KEYS.map((key) => {
          const delta = indicators[key] - start[key];
          const width = `${(Math.abs(delta) / scale) * 50}%`;
          return (
            <li key={key} className="flex items-center gap-3 text-xs">
              <span className="w-20 shrink-0 font-bold text-slate-700">
                {INDICATORS_META[key].shortLabel}
              </span>
              <div
                className="relative h-2.5 flex-1 rounded-full bg-slate-100"
                aria-hidden="true"
              >
                {delta !== 0 && (
                  <span
                    className={`absolute inset-y-0 transition-all duration-500 ${
                      delta > 0
                        ? "left-1/2 rounded-r-full bg-teal-600"
                        : "right-1/2 rounded-l-full bg-rose-500"
                    }`}
                    style={{ width }}
                  />
                )}
                <span className="absolute -inset-y-1 left-1/2 w-px bg-slate-500" />
              </div>
              <span
                className={`w-10 rounded-md py-0.5 text-center font-black tabular-nums ${tone(
                  delta
                )}`}
              >
                {delta === 0 ? "±0" : signed(delta)}
              </span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

const DIARY_FILTERS = [
  ["all", "Tudo"],
  ["full", "Despachos"],
  ["light", "Gestão"],
  ["deferred", "Diferidos"],
] as const;

const kindOf = (e: DecisionLogEntry) =>
  e.deferred ? "deferred" : e.light ? "light" : "full";

const KIND_STYLE = {
  full: {
    Icon: FileText,
    label: "Despacho",
    box: "border-slate-200 bg-white",
    text: "text-teal-800",
  },
  light: {
    Icon: Wrench,
    label: "Gestão",
    box: "border-slate-100 bg-slate-50",
    text: "text-slate-500",
  },
  deferred: {
    Icon: Timer,
    label: "Diferido",
    box: "border-amber-200 bg-amber-50/60",
    text: "text-amber-800",
  },
};

function DiaryCard({
  history,
  total,
}: {
  history: DecisionLogEntry[];
  total: number;
}) {
  const [filter, setFilter] = useState<(typeof DIARY_FILTERS)[number][0]>("all");
  const [expanded, setExpanded] = useState(false);
  const matches = history.filter(
    (e) => filter === "all" || kindOf(e) === filter
  );
  const visible = expanded ? matches : matches.slice(0, 5);

  return (
    <section className={CARD}>
      <h3 className={`${TITLE} justify-between`}>
        <span className="inline-flex items-center gap-2">
          <History className="h-4 w-4 text-teal-700" /> Diário do Mandato
        </span>
        <span>
          {history.filter((h) => !h.deferred).length}/{total}
        </span>
      </h3>
      <div className="mt-3 flex flex-wrap gap-1">
        {DIARY_FILTERS.map(([value, label]) => (
          <button
            key={value}
            type="button"
            aria-pressed={filter === value}
            onClick={() => {
              setFilter(value);
              setExpanded(false);
            }}
            className={`rounded-full px-2.5 py-1 text-[11px] font-bold ${
              filter === value
                ? "bg-slate-900 text-white"
                : "bg-slate-100 text-slate-600"
            }`}
          >
            {label}
          </button>
        ))}
      </div>
      {matches.length === 0 ? (
        <p className="mt-3 rounded-2xl bg-slate-50 p-4 text-xs text-slate-500">
          Ainda não há entradas deste tipo.
        </p>
      ) : (
        <ol className="mt-3 max-h-80 space-y-2 overflow-y-auto overscroll-contain scroll-smooth pr-1">
          {visible.map((item, idx) => {
            const { Icon, label, box, text } = KIND_STYLE[kindOf(item)];
            return (
              <li
                key={`${item.year}-${item.round}-${
                  item.deferred ? "d" : "m"
                }-${idx}-${item.headline}`}
                className={`rounded-2xl border p-3 ${box}`}
              >
                <p
                  className={`flex items-center gap-1 text-[10px] font-bold ${text}`}
                >
                  <Icon className="h-3 w-3" /> {label} · {item.year}
                </p>
                <p className="mt-1 line-clamp-1 text-xs font-bold text-slate-800">
                  {item.headline}
                </p>
                <p className="line-clamp-2 text-[11px] text-slate-500">
                  {item.choiceLabel}
                </p>
                {item.triggers?.map((t) => (
                  <p
                    key={t}
                    className="mt-1 text-[11px] font-bold text-rose-700"
                  >
                    {t}
                  </p>
                ))}
                <div className="mt-1.5 flex flex-wrap gap-1">
                  {INDICATOR_KEYS.filter((k) => item.impacts[k] !== 0).map(
                    (k: IndicatorKey) => (
                      <span
                        key={k}
                        className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${tone(
                          item.impacts[k]
                        )}`}
                      >
                        {INDICATORS_META[k].shortLabel} {signed(item.impacts[k])}
                      </span>
                    )
                  )}
                </div>
              </li>
            );
          })}
        </ol>
      )}
      {matches.length > 5 && (
        <button
          type="button"
          onClick={() => setExpanded(!expanded)}
          className="mt-2 text-xs font-bold text-teal-800"
        >
          {expanded
            ? "Recolher entradas antigas"
            : `Ver ${matches.length - 5} anteriores`}
        </button>
      )}
    </section>
  );
}

export function MinisterSidebar({
  policy,
  onPolicyChange,
  disabled,
  indicators,
  previousIndicators,
  startIndicators,
  mode,
  pendingEffects,
  years,
  projector,
  history,
  totalRounds,
}: {
  policy: PolicyId;
  onPolicyChange: (policy: PolicyId) => void;
  disabled: boolean;
  indicators: IndicatorsState;
  previousIndicators?: IndicatorsState;
  startIndicators: IndicatorsState;
  mode: Mode;
  pendingEffects: PendingEffect[];
  years: number[];
  projector: boolean;
  history: DecisionLogEntry[];
  totalRounds: number;
}) {
  const activePolicy = POLICIES.find((p) => p.id === policy);

  return (
    <aside className="space-y-4 lg:col-span-4">
      <label className="block rounded-3xl border border-slate-200 bg-white p-5 text-xs font-bold uppercase tracking-wider text-slate-500 shadow-sm">
        Diretriz de mandato
        <select
          value={policy}
          disabled={disabled}
          onChange={(e) => {
            onPolicyChange(e.target.value as PolicyId);
            e.target.blur();
          }}
          className="mt-2 w-full rounded-xl border border-slate-200 bg-white p-2 text-sm normal-case text-slate-900"
        >
          <option value="">Nenhuma</option>
          {POLICIES.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </select>
        <span className="mt-2 block font-medium normal-case tracking-normal">
          {activePolicy
            ? `Por ciclo: ${describeImpacts(activePolicy.impacts)}`
            : "Um só slot, com custo e benefício em cada ciclo."}
        </span>
      </label>

      <AttentionCard
        indicators={indicators}
        previous={previousIndicators}
        start={startIndicators}
      />

      {mode === "annual" && (
        <p className="flex items-center gap-2 rounded-full border border-amber-200 bg-amber-50 px-4 py-2 text-xs font-bold text-amber-900">
          <Timer className="h-3.5 w-3.5" />
          {pendingEffects.length === 0
            ? "Sem efeitos em fila"
            : `${pendingEffects.length} ${
                pendingEffects.length === 1 ? "efeito" : "efeitos"
              } em fila · próx. ${
                years[
                  Math.min(...pendingEffects.map((e) => e.applyAtRound))
                ] ?? 2050
              }`}
        </p>
      )}

      {!projector && (
        <>
          <StakeholderCard history={history} />
          <TrajectoryCard indicators={indicators} start={startIndicators} />
          <DiaryCard history={history} total={totalRounds} />
        </>
      )}
    </aside>
  );
}
