import {
  INDICATORS_META,
  IndicatorKey,
  SCENARIOS,
  ScenarioCard,
} from "@/data/scenarios";

export interface IndicatorsState {
  budget: number;
  energy: number;
  waterCoast: number;
  social: number;
}

export type Impacts = ScenarioCard["options"][number]["impacts"];
export type Mode = "short" | "annual";

export type PlayOption = Pick<
  ScenarioCard["options"][number],
  "id" | "label" | "impacts" | "explanation"
> & {
  deferredImpacts?: Partial<Impacts>;
  deferredDelay?: number;
  deferredNote?: string;
};

export type DeckCard = Pick<ScenarioCard, "theme" | "headline" | "context"> & {
  options: PlayOption[];
  light?: boolean;
};

export interface PendingEffect {
  applyAtRound: number;
  source: string;
  theme: ScenarioCard["theme"];
  impacts: Impacts;
  note: string;
}

export interface DecisionLogEntry {
  heavy?: boolean;
  triggers?: string[];
  light?: boolean;
  deferred?: boolean;
  year: number;
  round: number;
  theme: ScenarioCard["theme"];
  headline: string;
  choiceLabel: string;
  impacts: Impacts;
}

export const INDICATOR_KEYS: IndicatorKey[] = [
  "budget",
  "energy",
  "waterCoast",
  "social",
];

export const INITIAL_INDICATORS: IndicatorsState = {
  budget: 60,
  energy: 60,
  waterCoast: 60,
  social: 60,
};

export const ROUND_YEARS = [
  2025, 2028, 2031, 2034, 2037, 2040, 2043, 2045, 2048, 2050,
];
export const ANNUAL_YEARS = Array.from({ length: 25 }, (_, i) => 2025 + i);
export const TOTAL_ROUNDS = ROUND_YEARS.length;

export const REGIONS = [
  {
    id: "litoral",
    name: "Litoral Urbano & Estuário",
    note: "Mais orçamento, costa e coesão sob pressão",
    start: { budget: 70, energy: 60, waterCoast: 45, social: 50 },
  },
  {
    id: "interior",
    name: "Interior Hespérico & Albufeiras",
    note: "Energia e água são o desafio",
    start: { budget: 55, energy: 50, waterCoast: 50, social: 60 },
  },
  {
    id: "arquipelago",
    name: "Arquipélago Vulcânico",
    note: "Geotermia por explorar e uma ZEE extensa",
    start: { budget: 55, energy: 45, waterCoast: 65, social: 55 },
  },
] as const;

export type RegionId = (typeof REGIONS)[number]["id"];
export type RegionProfile = (typeof REGIONS)[number];

export const POLICIES = [
  {
    id: "satelite",
    name: "Fiscalização Satélite da ZEE",
    impacts: { budget: -2, energy: 0, waterCoast: 2, social: 0 },
  },
  {
    id: "agua",
    name: "Eficiência Hídrica Contínua",
    impacts: { budget: -2, energy: 0, waterCoast: 1, social: 1 },
  },
  {
    id: "rede",
    name: "Reserva Estratégica de Rede",
    impacts: { budget: -2, energy: 2, waterCoast: 0, social: 0 },
  },
] as const;

export type PolicyId = (typeof POLICIES)[number]["id"] | "";

export interface Snapshot {
  roundIdx: number;
  indicators: IndicatorsState;
  history: DecisionLogEntry[];
  pending: PendingEffect[];
  applied: PendingEffect[];
  series: IndicatorsState[];
  policy: PolicyId;
}

export function createRng(seed: string) {
  let a = 2166136261;
  for (const c of seed) a = Math.imul(a ^ c.charCodeAt(0), 16777619);
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const randomSeed = () =>
  `2025-B1-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;

export function clamp(v: number) {
  return Math.max(0, Math.min(100, v));
}

function dampGain(current: number, delta: number) {
  if (delta <= 0 || current < 80) return delta;
  const factor = current >= 92 ? 0.35 : 0.65;
  return Math.max(1, Math.round(delta * factor));
}

export function shuffle<T>(arr: T[], rng: () => number = Math.random): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export const imp = (
  budget: number,
  energy: number,
  waterCoast: number,
  social: number
): Impacts => ({
  budget,
  energy,
  waterCoast,
  social,
});

const micro = (
  id: string,
  label: string,
  impacts: Impacts,
  explanation: string,
  later?: Partial<PlayOption>
): PlayOption => ({
  id,
  label,
  impacts,
  explanation,
  ...later,
});

const light = (
  theme: ScenarioCard["theme"],
  headline: string,
  context: string,
  options: PlayOption[]
): DeckCard => ({
  theme,
  headline,
  context,
  options,
  light: true,
});

export const LIGHT_YEARS: DeckCard[] = [
  light(
    "Relevo & Hidrografia",
    "Manutenção da rede de água",
    "Há perdas nas condutas e o orçamento anual é curto.",
    [
      micro(
        "a1",
        "Reparar as fugas prioritárias",
        imp(-4, 0, 4, 1),
        "Menos perdas significam mais água disponível."
      ),
      micro(
        "a2",
        "Adiar a manutenção",
        imp(3, 0, -2, 0),
        "A poupança imediata agrava as perdas.",
        {
          deferredImpacts: { budget: -5, waterCoast: -4 },
          deferredDelay: 3,
          deferredNote: "Roturas em condutas não reparadas",
        }
      ),
      micro(
        "a3",
        "Campanha de poupança de água",
        imp(-1, 0, 2, -1),
        "O efeito é modesto, mas barato."
      ),
    ]
  ),
  light(
    "Litoral & ZEE",
    "Quotas de pesca do ano",
    "É preciso fixar o esforço de pesca na ZEE.",
    [
      micro(
        "b1",
        "Reduzir a quota",
        imp(-1, 0, 4, -3),
        "Protege os recursos e pesa no rendimento das comunidades."
      ),
      micro(
        "b2",
        "Manter a quota",
        imp(1, 0, -1, 1),
        "Mantém a atividade, com ligeira pressão sobre os recursos."
      ),
      micro(
        "b3",
        "Aumentar a quota",
        imp(4, 0, -3, 3),
        "Ganho imediato à custa do futuro.",
        {
          deferredImpacts: { waterCoast: -4, social: -4 },
          deferredDelay: 2,
          deferredNote: "Recursos pesqueiros em quebra",
        }
      ),
    ]
  ),
  light(
    "Energia & Geologia",
    "Plano anual da rede elétrica",
    "Há linhas envelhecidas no interior.",
    [
      micro(
        "c1",
        "Modernizar um troço",
        imp(-5, 2, 0, 1),
        "O benefício cresce com a entrada em serviço.",
        {
          deferredImpacts: { energy: 6 },
          deferredDelay: 2,
          deferredNote: "Novo troço da rede em serviço",
        }
      ),
      micro(
        "c2",
        "Fazer só reparações urgentes",
        imp(-1, -1, 0, 0),
        "Controla a despesa sem resolver o problema."
      ),
      micro(
        "c3",
        "Incentivar o autoconsumo solar",
        imp(-3, 3, 0, 2),
        "Alivia a rede e envolve as famílias."
      ),
    ]
  ),
  light(
    "Litoral & ZEE",
    "Fiscalização costeira",
    "Há construção irregular junto às dunas.",
    [
      micro(
        "d1",
        "Reforçar a fiscalização",
        imp(-3, 0, 4, -1),
        "Trava a degradação do cordão dunar."
      ),
      micro(
        "d2",
        "Apostar na sensibilização",
        imp(-1, 0, 1, 1),
        "Efeito lento e pouco intenso."
      ),
      micro(
        "d3",
        "Tolerar as ocupações",
        imp(2, 0, -4, 2),
        "Agrada no curto prazo e fragiliza a costa."
      ),
    ]
  ),
  light(
    "Relevo & Hidrografia",
    "Limpeza das faixas florestais",
    "O verão aproxima-se na serra.",
    [
      micro(
        "e1",
        "Limpar as faixas de gestão",
        imp(-4, 0, 2, 2),
        "Reduz o risco de incêndio e de erosão."
      ),
      micro(
        "e2",
        "Apoiar o pastoreio extensivo",
        imp(-2, 0, 1, 3),
        "Gere o combustível vegetal e apoia o interior."
      ),
      micro(
        "e3",
        "Adiar para o próximo ano",
        imp(2, 0, 0, -1),
        "O combustível acumula-se.",
        {
          deferredImpacts: { budget: -4, waterCoast: -3, social: -4 },
          deferredDelay: 2,
          deferredNote: "Incêndio em área não limpa",
        }
      ),
    ]
  ),
  light(
    "Energia & Geologia",
    "Gestão de concessões",
    "Pedreiras e nascentes termais pedem renovação.",
    [
      micro(
        "f1",
        "Renovar com recuperação paisagística",
        imp(2, 0, 1, 0),
        "Equilibra receita e ambiente."
      ),
      micro(
        "f2",
        "Renovar sem novas exigências",
        imp(5, 0, -3, -1),
        "Mais receita, mais passivo ambiental."
      ),
      micro(
        "f3",
        "Suspender para reavaliar",
        imp(-3, -1, 3, -2),
        "Protege recursos, com custo local."
      ),
    ]
  ),
];

export function buildDeck(mode: Mode, seed: string): DeckCard[] {
  const rng = createRng(seed);
  const base: DeckCard[] = shuffle(SCENARIOS, rng);
  if (mode === "short") return base.slice(0, TOTAL_ROUNDS);
  const lights = shuffle(LIGHT_YEARS, rng);
  let full = base;
  return ANNUAL_YEARS.map((_, i) => {
    if (i % 2 === 1) return lights[((i - 1) / 2) % lights.length];
    const k = (i / 2) % base.length;
    if (k === 0 && i > 0) {
      const last = full[full.length - 1];
      full = shuffle(base, rng);
      if (full[0] === last) full = [...full.slice(1), full[0]];
    }
    return full[k];
  });
}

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
    return {
      delay: 4,
      impacts: imp(0, i.energy > 0 ? 6 : 0, i.energy > 0 ? 0 : 6, 2),
      note: "Obra estrutural concluída",
    };
  if (i.waterCoast <= -10)
    return {
      delay: 3,
      impacts: imp(-3, 0, -5, -3),
      note: "Degradação hídrica e costeira acumulada",
    };
  if (i.budget >= 10)
    return {
      delay: 2,
      impacts: imp(0, -2, -2, -5),
      note: "Efeitos dos cortes nos serviços",
    };
  return null;
}

export const describeImpacts = (impacts: Impacts) =>
  INDICATOR_KEYS.filter((k) => impacts[k] !== 0)
    .map(
      (k) =>
        `${INDICATORS_META[k].shortLabel} ${
          impacts[k] > 0 ? "+" : ""
        }${impacts[k]}`
    )
    .join(" · ");

export const applyImpacts = (
  from: IndicatorsState,
  d: Impacts
): IndicatorsState => ({
  budget: clamp(from.budget + dampGain(from.budget, d.budget)),
  energy: clamp(from.energy + dampGain(from.energy, d.energy)),
  waterCoast: clamp(from.waterCoast + dampGain(from.waterCoast, d.waterCoast)),
  social: clamp(from.social + dampGain(from.social, d.social)),
});

export const REGIMES = [
  { name: "Ano Normal", weight: 0.45, water: [1, 1], energy: [1, 1] },
  { name: "Seca Severa", weight: 0.2, water: [1.25, 0.8], energy: [1.2, 0.9] },
  {
    name: "Temporal Atlântico",
    weight: 0.2,
    water: [1.25, 0.9],
    energy: [1.1, 1],
  },
  {
    name: "Pico de Procura",
    weight: 0.15,
    water: [1, 1],
    energy: [1.25, 1.15],
  },
];

export type ClimateRegime = (typeof REGIMES)[number];

export function regimeFor(
  seed: string,
  round: number,
  year = 2025 + round
): ClimateRegime {
  const r = createRng(`${seed || "default"}:regime:${round}`)();
  const late = year >= 2040 ? 1.35 : 1;
  const weights = REGIMES.map((g) =>
    g.name === "Ano Normal" ? g.weight : g.weight * late
  );
  const total = weights.reduce((a, b) => a + b, 0);
  let cursor = r * total;
  for (let i = 0; i < REGIMES.length; i++) {
    cursor -= weights[i];
    if (cursor <= 0) return REGIMES[i];
  }
  return REGIMES[0];
}

const scale = (n: number, [loss, gain]: number[]) =>
  Math.round(n * (n < 0 ? loss : gain));

export const STAKEHOLDERS = [
  {
    id: "autarquias",
    name: "Autarquias Costeiras",
    shock: imp(-3, 0, 0, -5),
    hurt: (i: Impacts) => i.social <= -4 || i.waterCoast <= -8,
    helped: (i: Impacts) => i.social >= 3 || i.waterCoast >= 6,
  },
  {
    id: "ambiente",
    name: "Associações Ambientais",
    shock: imp(-2, 0, 0, -5),
    hurt: (i: Impacts) => i.waterCoast <= -3,
    helped: (i: Impacts) => i.waterCoast >= 3,
  },
  {
    id: "energia",
    name: "Operadores Energéticos",
    shock: imp(-2, -5, 0, 0),
    hurt: (i: Impacts) => i.energy <= -3,
    helped: (i: Impacts) => i.energy >= 3,
  },
] as const;

export function tensions(past: Impacts[]) {
  const t = { autarquias: 0, ambiente: 0, energia: 0 };
  for (const i of past)
    for (const g of STAKEHOLDERS) {
      if (g.hurt(i)) t[g.id] = (t[g.id] + 1) % 3;
      else if (g.helped(i)) t[g.id] = Math.max(0, t[g.id] - 1);
    }
  return t;
}

const option = (
  id: string,
  label: string,
  impacts: Impacts,
  explanation: string
) => micro(id, label, impacts, explanation);

export const EVENTS: { key: "waterCoast" | "energy"; card: DeckCard }[] = [
  {
    key: "waterCoast",
    card: {
      theme: "Relevo & Hidrografia",
      headline: "Intrusão salina e rutura de abastecimento",
      context:
        "A sobre-exploração dos aquíferos e as perdas na rede deixam concelhos costeiros com água salobra.",
      options: [
        option(
          "x1",
          "Limitar captações e reparar a rede",
          imp(-10, 0, 10, -3),
          "Permite a recarga e reduz a entrada de água salgada."
        ),
        option(
          "x2",
          "Instalar uma dessalinizadora",
          imp(-15, -6, 12, 3),
          "Garante água, com elevado consumo de energia."
        ),
        option(
          "x3",
          "Abrir novos furos",
          imp(-3, 0, -8, 4),
          "Alivia no imediato e agrava a intrusão salina."
        ),
      ],
    },
  },
  {
    key: "energy",
    card: {
      theme: "Energia & Geologia",
      headline: "Tensão na rede elétrica",
      context: "A margem de reserva é mínima e há cortes localizados.",
      options: [
        option(
          "y1",
          "Investir em bombagem reversível",
          imp(-12, 12, -2, 0),
          "Armazena excedentes para as horas de ponta."
        ),
        option(
          "y2",
          "Pedir redução de consumo",
          imp(-2, 6, 0, -6),
          "Rápido e barato, mas socialmente pesado."
        ),
        option(
          "y3",
          "Importar energia",
          imp(-10, 8, 0, 0),
          "Resolve o ciclo sem reforçar a autonomia."
        ),
      ],
    },
  },
];

export function cardFor(
  deck: DeckCard[],
  series: IndicatorsState[],
  history: DecisionLogEntry[],
  idx: number
) {
  const last = { waterCoast: -9, energy: -9 };
  let card = deck[idx];
  for (let i = 1; i <= idx && i < series.length; i++) {
    const delayed = history.some(
      (h) =>
        !h.deferred && h.round === i && h.choiceLabel === "Adiar a manutenção"
    );
    const event = EVENTS.find(
      (e) =>
        i - last[e.key] >= 4 &&
        (series[i][e.key] <= 35 || (e.key === "waterCoast" && delayed))
    );
    if (event) last[event.key] = i;
    if (i === idx && event) card = event.card;
  }
  return card;
}

export interface DecisionContext {
  opt: PlayOption;
  currentCard: DeckCard;
  currentYear: number;
  regime: ClimateRegime;
  indicators: IndicatorsState;
  series: IndicatorsState[];
  history: DecisionLogEntry[];
  pendingEffects: PendingEffect[];
  roundIdx: number;
  totalRounds: number;
  mode: Mode;
}

export function resolveDecision({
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
}: DecisionContext) {
  const adjusted = {
    ...opt.impacts,
    waterCoast: scale(opt.impacts.waterCoast, regime.water),
    energy: scale(opt.impacts.energy, regime.energy),
  };
  const triggers: string[] = [];
  if (
    indicators.waterCoast < 35 &&
    (series[series.length - 2]?.waterCoast ?? 100) < 35
  ) {
    adjusted.energy -= 3;
    triggers.push(
      "Défice hídrico prolongado: menos produção hídrica (Energia -3)"
    );
  }
  const source = `${currentYear} · ${currentCard.headline}`;
  const queue = [...pendingEffects];
  const enqueue = (delay: number, impacts: Impacts, note: string) => {
    if (roundIdx + delay <= totalRounds)
      queue.push({
        applyAtRound: roundIdx + delay,
        source,
        theme: currentCard.theme,
        impacts,
        note,
      });
  };
  const later = mode === "annual" ? getDeferred(opt, currentCard) : null;
  if (later) enqueue(later.delay, later.impacts, later.note);
  const heavy = !currentCard.light && opt.impacts.budget <= -14;
  if (heavy && history.some((h) => h.heavy)) {
    enqueue(
      mode === "annual" ? 3 : 1,
      imp(0, 0, -5, -1),
      "Erosão a sotamar após obras pesadas repetidas"
    );
    triggers.push("Obras pesadas repetidas: risco de erosão a sotamar");
  }

  const after = applyImpacts(indicators, adjusted);
  const real = imp(
    after.budget - indicators.budget,
    after.energy - indicators.energy,
    after.waterCoast - indicators.waterCoast,
    after.social - indicators.social
  );
  const past = history
    .filter((h) => !h.deferred)
    .map((h) => h.impacts)
    .reverse();
  const before = tensions(past);
  const now = tensions([...past, real]);
  STAKEHOLDERS.forEach((g) => {
    if (before[g.id] === 2 && now[g.id] === 0 && g.hurt(real)) {
      enqueue(1, g.shock, `Protesto: ${g.name}`);
      triggers.push(`${g.name} avançam para protesto no próximo ciclo`);
    }
  });
  return { after, real, queue, heavy, triggers };
}
