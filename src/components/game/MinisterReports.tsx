"use client";

import { useState } from "react";
import { Copy, Printer } from "lucide-react";
import { INDICATORS_META, IndicatorKey } from "@/data/scenarios";
import { DEFENSE_QUESTIONS, type Question } from "@/data/glossary";
import {
  INDICATOR_KEYS,
  type IndicatorsState,
  INITIAL_INDICATORS,
  type Mode,
  STAKEHOLDERS,
} from "@/lib/territoryEngine";

export function QuizCard({
  question,
  picked,
  onPick,
  onContinue,
}: {
  question: Question;
  picked: number | null;
  onPick: (i: number) => void;
  onContinue: () => void;
}) {
  return (
    <section className="space-y-3 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
      <p className="text-sm font-bold text-slate-900">{question.q}</p>
      <div className="grid gap-2 sm:grid-cols-3">
        {question.options.map((o, i) => (
          <button
            key={o}
            type="button"
            disabled={picked !== null}
            onClick={() => onPick(i)}
            className={`rounded-xl border p-3 text-xs font-bold ${
              picked !== null && i === question.answer
                ? "border-emerald-600 bg-emerald-50 text-emerald-900"
                : picked === i
                ? "border-rose-400 bg-rose-50 text-rose-900"
                : "border-slate-200 text-slate-700"
            }`}
          >
            {o}
          </button>
        ))}
      </div>
      {picked !== null && (
        <p
          role="status"
          className="rounded-2xl bg-slate-50 p-3 text-xs text-slate-700"
        >
          <strong>
            {picked === question.answer
              ? "Certo (+3 no indicador mais frágil). "
              : "Não é bem isso. "}
          </strong>
          {question.why}
        </p>
      )}
      <button
        type="button"
        onClick={onContinue}
        className="text-xs font-bold text-teal-800 underline"
      >
        {picked === null ? "Saltar" : "Ver balanço"}
      </button>
    </section>
  );
}

export function DefenseCard({
  title = "Questões de Defesa · Módulo B1",
}: {
  title?: string;
}) {
  return (
    <section className="rounded-2xl border border-slate-200 bg-slate-50/80 p-4 text-left">
      <h3 className="text-xs font-black uppercase tracking-wider text-slate-700">
        {title}
      </h3>
      <ol className="mt-2 list-decimal space-y-1.5 pl-4 text-xs leading-relaxed text-slate-600">
        {DEFENSE_QUESTIONS.map((q) => (
          <li key={q}>{q}</li>
        ))}
      </ol>
    </section>
  );
}

export interface ReportEntry {
  deferred?: boolean;
  year: number;
  headline: string;
  choiceLabel: string;
  impacts: IndicatorsState;
}

const entryWeight = (e: ReportEntry) =>
  INDICATOR_KEYS.reduce((t, k) => t + Math.abs(e.impacts[k]), 0);

function blindSpots(history: ReportEntry[], series: IndicatorsState[]) {
  const delayed = new Map<string, number>();
  for (const e of history.filter((h) => h.deferred)) {
    delayed.set(
      e.headline,
      (delayed.get(e.headline) ?? 0) +
        INDICATOR_KEYS.reduce((t, k) => t + Math.abs(e.impacts[k]), 0)
    );
  }
  const effect = [...delayed].sort((a, b) => b[1] - a[1])[0];
  const group = STAKEHOLDERS.map((g) => ({
    name: g.name,
    hits: history.filter((h) => !h.deferred && g.hurt(h.impacts)).length,
  })).sort((a, b) => b.hits - a.hits)[0];
  const low = INDICATOR_KEYS.map((k) => ({
    k,
    v: Math.min(...series.map((p) => p[k])),
  })).sort((a, b) => a.v - b.v)[0];

  return [
    effect
      ? `Efeito diferido mais pesado: ${effect[0].replace(
          "Efeito diferido: ",
          ""
        )} (${effect[1]} pts acumulados).`
      : "Nenhum efeito diferido chegou a ser aplicado.",
    group && group.hits
      ? `Grupo mais pressionado: ${group.name} (${group.hits} decisões desfavoráveis).`
      : "Nenhum grupo de interesse foi prejudicado de forma relevante.",
    `Menor margem: ${INDICATORS_META[low.k].label}, com um mínimo de ${low.v}%.`,
  ];
}

export function FinalReport({
  history,
  series,
  context,
}: {
  history: ReportEntry[];
  series: IndicatorsState[];
  context: string;
}) {
  const [status, setStatus] = useState<"idle" | "ok" | "manual">("idle");
  const top = [...history]
    .sort((a, b) => entryWeight(b) - entryWeight(a))
    .slice(0, 3);
  const first = series[0] ?? INITIAL_INDICATORS;
  const last = series[series.length - 1] ?? INITIAL_INDICATORS;
  const spots = blindSpots(history, series);
  const text = [
    "Gestor Territorial: resumo do mandato",
    context,
    "",
    ...INDICATOR_KEYS.map(
      (k) => `${INDICATORS_META[k].label}: ${first[k]}% → ${last[k]}%`
    ),
    "",
    "Pontos cegos:",
    ...spots,
    "",
    "Momentos de maior impacto:",
    ...top.map((e) => `- ${e.year}: ${e.headline} (${e.choiceLabel})`),
    "",
    "Para debate: que decisão mudarias e porquê?",
  ].join("\n");

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setStatus("ok");
    } catch {
      setStatus("manual");
    }
  };

  return (
    <div className="my-5 space-y-4 text-left">
      <div className="grid gap-3 sm:grid-cols-2">
        {INDICATOR_KEYS.map((k) => (
          <figure key={k} className="rounded-2xl border border-slate-200 p-3">
            <figcaption className="text-xs font-bold text-slate-700">
              {INDICATORS_META[k].shortLabel}: {first[k]}% → {last[k]}%
            </figcaption>
            <svg
              viewBox="0 0 100 40"
              preserveAspectRatio="none"
              className="mt-1 h-10 w-full"
              aria-hidden="true"
            >
              <path
                d="M0,30 H100"
                stroke="#fda4af"
                strokeDasharray="3 3"
                vectorEffect="non-scaling-stroke"
              />
              <polyline
                points={series
                  .map(
                    (p, i) =>
                      `${(i / Math.max(1, series.length - 1)) * 100},${
                        40 - p[k] * 0.4
                      }`
                  )
                  .join(" ")}
                fill="none"
                stroke="#0f766e"
                strokeWidth="2"
                vectorEffect="non-scaling-stroke"
              />
            </svg>
          </figure>
        ))}
      </div>

      <section className="rounded-2xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
        <h3 className="font-black">Pontos cegos</h3>
        {spots.map((line) => (
          <p key={line} className="mt-1">
            {line}
          </p>
        ))}
      </section>

      <DefenseCard />

      <ol className="space-y-1 text-xs text-slate-600">
        {top.map((e, i) => (
          <li key={`${e.year}-${i}`}>
            <strong>{e.year}</strong> · {e.headline}: {e.choiceLabel}
          </li>
        ))}
      </ol>

      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={copy}
          className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-xs font-bold text-slate-800 hover:border-teal-700"
        >
          <Copy className="h-4 w-4" />{" "}
          {status === "ok" ? "Resumo copiado" : "Copiar Resumo do Mandato"}
        </button>
        <button
          type="button"
          onClick={() => window.print()}
          className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-xs font-bold text-slate-800 hover:border-teal-700"
        >
          <Printer className="h-4 w-4" /> Imprimir / Guardar PDF
        </button>
      </div>

      {status === "manual" && (
        <textarea
          readOnly
          value={text}
          rows={8}
          onFocus={(e) => e.target.select()}
          className="w-full rounded-xl border border-slate-300 p-3 text-xs"
        />
      )}
    </div>
  );
}

export const RUNS_KEY = "gestor-territorial:mandatos";

export type SavedRun = {
  id: string;
  seed: string;
  mode: Mode;
  region: string;
  status: string;
  indicators: IndicatorsState;
  choices: { year: number; headline: string; label: string }[];
};

export const readSavedRuns = (): SavedRun[] => {
  try {
    const v = JSON.parse(localStorage.getItem(RUNS_KEY) ?? "[]");
    return Array.isArray(v) ? v : [];
  } catch {
    return [];
  }
};

export function CompareScreen({ onClose }: { onClose: () => void }) {
  const [runs] = useState(readSavedRuns);
  const [aId, setA] = useState(runs[0]?.id ?? "");
  const [bId, setB] = useState("");
  const a = runs.find((r) => r.id === aId);
  const peers = runs.filter(
    (r) => a && r.id !== a.id && r.seed === a.seed && r.mode === a.mode
  );
  const b = peers.find((r) => r.id === bId) ?? peers[0];
  const name = (r: SavedRun) =>
    `${r.seed} · ${r.mode === "annual" ? "25 anos" : "10 ciclos"} · ${
      r.region
    } · ${r.status} (${r.choices.length})`;
  const diverging =
    a && b
      ? a.choices.flatMap((c) => {
          const d = b.choices.find((x) => x.year === c.year);
          return d && d.label !== c.label ? [{ c, d }] : [];
        })
      : [];
  const field =
    "mt-1 w-full rounded-xl border border-slate-200 bg-white p-2 text-sm";

  return (
    <div className="min-h-[100dvh] bg-[#F4F2EC] p-5 text-slate-900">
      <div className="mx-auto max-w-2xl space-y-4 rounded-3xl border border-slate-200 bg-white p-6">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-black">Comparação de Mandatos</h2>
          <button
            type="button"
            onClick={onClose}
            className="text-sm font-bold text-teal-800 underline"
          >
            Fechar
          </button>
        </div>
        {!a ? (
          <p className="text-sm">
            Ainda não há mandatos guardados neste browser.
          </p>
        ) : (
          <>
            <label className="block text-xs font-bold">
              Mandato A
              <select
                value={aId}
                onChange={(e) => setA(e.target.value)}
                className={field}
              >
                {runs.map((r) => (
                  <option key={r.id} value={r.id}>
                    {name(r)}
                  </option>
                ))}
              </select>
            </label>
            {!b ? (
              <p className="text-sm">
                Joga outro mandato com a mesma seed e o mesmo modo para comparar.
              </p>
            ) : (
              <>
                <label className="block text-xs font-bold">
                  Mandato B
                  <select
                    value={b.id}
                    onChange={(e) => setB(e.target.value)}
                    className={field}
                  >
                    {peers.map((r) => (
                      <option key={r.id} value={r.id}>
                        {name(r)}
                      </option>
                    ))}
                  </select>
                </label>
                <table className="w-full text-sm tabular-nums">
                  <thead>
                    <tr className="text-left text-xs">
                      <th>Indicador</th>
                      <th>A</th>
                      <th>B</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(Object.keys(INDICATORS_META) as IndicatorKey[]).map(
                      (k) => (
                        <tr key={k} className="border-t border-slate-100">
                          <th className="py-1 text-left">
                            {INDICATORS_META[k].shortLabel}
                          </th>
                          <td>{a.indicators[k]}%</td>
                          <td>{b.indicators[k]}%</td>
                        </tr>
                      )
                    )}
                  </tbody>
                </table>
                <h3 className="text-sm font-black">Onde divergiram</h3>
                <ul className="space-y-2 text-xs">
                  {diverging.slice(0, 5).map(({ c, d }) => (
                    <li key={c.year} className="rounded-xl bg-slate-50 p-3">
                      <strong>
                        {c.year} · {c.headline}
                      </strong>
                      <p>A: {c.label}</p>
                      <p>
                        B: {d.label}
                        {d.headline !== c.headline && ` (${d.headline})`}
                      </p>
                    </li>
                  ))}
                </ul>
                <p className="text-xs text-slate-600">
                  Para debate: que escolha explica melhor a diferença final?
                </p>
              </>
            )}
          </>
        )}
      </div>
    </div>
  );
}
