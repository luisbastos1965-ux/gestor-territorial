export type IndicatorKey = "budget" | "energy" | "waterCoast" | "social";

export interface Impacts {
  budget: number;
  energy: number;
  waterCoast: number;
  social: number;
}

export interface DecisionOption {
  id: string;
  label: string;
  impacts: Impacts;
  explanation: string;
}

export interface ScenarioCard {
  id: number;
  theme: "Relevo & Hidrografia" | "Energia & Geologia" | "Litoral & ZEE";
  headline: string;
  context: string;
  options: DecisionOption[];
}

export interface CrisisReport {
  indicator: IndicatorKey;
  title: string;
  cause: string;
  lesson: string;
}

export const INDICATORS_META: Record<
  IndicatorKey,
  { label: string; shortLabel: string }
> = {
  budget: { label: "Orçamento Público", shortLabel: "Orçamento" },
  energy: { label: "Energia & Rede", shortLabel: "Energia" },
  waterCoast: { label: "Água & Costa", shortLabel: "Água/Costa" },
  social: { label: "Apoio Social & Stocks", shortLabel: "Social" },
};

export const CRISIS_REPORTS: Record<IndicatorKey, CrisisReport> = {
  budget: {
    indicator: "budget",
    title: "Falência Orçamental",
    cause:
      "Abusaste de obras pesadas e subsídios de curto prazo (como esporões contínuos ou alimentação artificial sem planeamento), esgotando os fundos públicos da região.",
    lesson:
      "Na gestão do território, soluções baseadas na natureza e planeamento preventivo são muito mais sustentáveis financeiramente do que combater o mar com betão todos os anos.",
  },
  energy: {
    indicator: "energy",
    title: "Apagão na Rede Elétrica",
    cause:
      "Reduziste a capacidade firme de produção sem compensar com armazenamento, hídrica reversível ou diversificação renovável. Durante um período de calmaria, a rede colapsou.",
    lesson:
      "As renováveis intermitentes (solar e eólica) precisam de fontes despacháveis (como barragens reversíveis) ou redes bem interligadas para garantir segurança energética 24h por dia.",
  },
  waterCoast: {
    indicator: "waterCoast",
    title: "Colapso Hídrico e Costeiro",
    cause:
      "Ignoraste a deriva litoral, a permeabilidade do solo ou o risco de cheia/seca extrema. A frente urbana sofreu galgamentos graves e as reservas de água atingiram níveis críticos.",
    lesson:
      "A costa e as bacias hidrográficas funcionam como sistemas dinâmicos: bloquear sedimentos ou impermeabilizar o solo agrava sempre a erosão e os extremos hídricos.",
  },
  social: {
    indicator: "social",
    title: "Demissão por Revolta Social",
    cause:
      "As decisões tomadas impuseram custos demasiado bruscos às comunidades costeiras e pesqueiras (ou permitiram o colapso dos stocks por falta de fiscalização), perdendo totalmente o apoio público.",
    lesson:
      "O ordenamento do território só resulta quando concilia ciência, economia local e transição justa para as populações.",
  },
};

export const SCENARIOS: ScenarioCard[] = [
  {
    id: 1,
    theme: "Litoral & ZEE",
    headline: "Temporal de Inverno em Espinho e Esmoriz",
    context:
      "A agitação marítima extrema provocou galgamentos e ameaça a primeira linha urbana. A câmara exige uma resposta imediata.",
    options: [
      {
        id: "1a",
        label: "Construir um novo esporão de betão e enrocamento",
        impacts: { budget: -18, energy: 0, waterCoast: +6, social: +10 },
        explanation:
          "Protege temporariamente o ponto exato da obra, mas é muito caro e agrava a erosão a sul (sotamar) ao travar a deriva litoral norte–sul.",
      },
      {
        id: "1b",
        label: "Reabilitar o cordão dunar com vegetação e passadiços",
        impacts: { budget: -6, energy: 0, waterCoast: +12, social: -4 },
        explanation:
          "É uma solução baseada na natureza de baixo custo e sem impacto negativo a sotamar, embora demore mais tempo a mostrar resultados visíveis.",
      },
      {
        id: "1c",
        label: "Iniciar plano de recuo programado com apoios às famílias",
        impacts: { budget: -14, energy: 0, waterCoast: +18, social: -12 },
        explanation:
          "Reduz o risco a longo prazo ao devolver espaço ao mar, mas gera forte contestação social e exige investimento inicial em realojamento.",
      },
    ],
  },
  {
    id: 2,
    theme: "Energia & Geologia",
    headline: "Noite de Calmaria e Pico de Consumo no Inverno",
    context:
      "Com pouco vento e sem sol após as 18h, a procura elétrica disparou devido ao frio. Há risco de instabilidade na rede.",
    options: [
      {
        id: "2a",
        label: "Acionar centrais hídricas com albufeira e bombagem",
        impacts: { budget: -6, energy: +16, waterCoast: -8, social: +6 },
        explanation:
          "A energia hídrica é despachável e funciona como bateria gigante, mas consome reservas de água importantes em anos secos.",
      },
      {
        id: "2b",
        label: "Importar eletricidade fóssil e gás natural de emergência",
        impacts: { budget: -16, energy: +12, waterCoast: -2, social: +4 },
        explanation:
          "Evita o apagão no imediato, mas agrava a fatura energética externa e a dependência de combustíveis fósseis.",
      },
      {
        id: "2c",
        label: "Impor cortes rotativos temporários à indústria e iluminação",
        impacts: { budget: -4, energy: +6, waterCoast: 0, social: -16 },
        explanation:
          "Poupa recursos e evita colapso total, mas prejudica a economia local e reduz drasticamente a confiança da população.",
      },
    ],
  },
  {
    id: 3,
    theme: "Relevo & Hidrografia",
    headline: "Seca Extrema nas Bacias a Sul do Tejo",
    context:
      "As albufeiras do Alentejo e Algarve estão abaixo de 30% devido à baixa precipitação e ao relevo aplanado com forte evaporação.",
    options: [
      {
        id: "3a",
        label: "Reforçar a eficiência hídrica e reutilizar águas tratadas (ETAR)",
        impacts: { budget: -10, energy: -4, waterCoast: +16, social: -2 },
        explanation:
          "Aposta na gestão sustentável da procura e reduz perdas na rede, protegendo os recursos hídricos sem esgotar os aquíferos.",
      },
      {
        id: "3b",
        label: "Autorizar captação intensiva de águas subterrâneas",
        impacts: { budget: -2, energy: -4, waterCoast: -14, social: +8 },
        explanation:
          "Resolve a falta de água no curto prazo para agricultores, mas sobre-explora os aquíferos e pode causar salinização junto à costa.",
      },
      {
        id: "3c",
        label: "Construir nova barragem de grande dimensão",
        impacts: { budget: -22, energy: +10, waterCoast: -6, social: -4 },
        explanation:
          "Aumenta a capacidade de reserva futura, mas tem custo elevadíssimo e retém sedimentos essenciais que deveriam alimentar o litoral.",
      },
    ],
  },
  {
    id: 4,
    theme: "Energia & Geologia",
    headline: "Proposta de Mina de Lítio a Céu Aberto no Interior",
    context:
      "Uma empresa internacional quer explorar reservas de lítio para baterias elétricas, prometendo emprego e exportações.",
    options: [
      {
        id: "4a",
        label: "Aprovar o projeto com exigências ambientais rigorosas",
        impacts: { budget: +16, energy: +10, waterCoast: -10, social: -8 },
        explanation:
          "Aumenta receitas e apoia a transição energética europeia, mas a mineração a céu aberto gera sempre forte contestação local e impactes paisagísticos.",
      },
      {
        id: "4b",
        label: "Rejeitar a mina e apostar em turismo termal e de natureza",
        impacts: { budget: -4, energy: -4, waterCoast: +10, social: +12 },
        explanation:
          "Preserva a paisagem e os recursos hidrominerais, mas mantém a dependência de matérias-primas importadas para a indústria.",
      },
      {
        id: "4c",
        label: "Investir em prospeção tecnológica e indústria transformadora local",
        impacts: { budget: -10, energy: +8, waterCoast: -4, social: +6 },
        explanation:
          "Reduz a exportação em bruto com baixo valor acrescentado e tenta conciliar inovação com menor impacte ambiental.",
      },
    ],
  },
  {
    id: 5,
    theme: "Litoral & ZEE",
    headline: "Verão de Nortada Forte e Aumento de Cardumes",
    context:
      "O upwelling trouxe águas frias ricas em nutrientes e grandes cardumes de sardinha e carapau. A frota pede aumento de quotas.",
    options: [
      {
        id: "5a",
        label: "Manter quotas científicas e modernizar a fiscalização na ZEE",
        impacts: { budget: -8, energy: 0, waterCoast: +10, social: +6 },
        explanation:
          "Garante a renovação natural dos stocks e combate a pesca ilegal, assegurando o futuro económico das comunidades piscatórias.",
      },
      {
        id: "5b",
        label: "Aumentar fortemente as quotas e autorizar cerco intensivo",
        impacts: { budget: +10, energy: 0, waterCoast: -12, social: -6 },
        explanation:
          "Gera lucro imediato, mas aumenta o risco de sobrepesca se o upwelling enfraquecer nos próximos anos.",
      },
      {
        id: "5c",
        label: "Reduzir quotas e subsidiar turismo náutico para pescadores",
        impacts: { budget: -12, energy: 0, waterCoast: +14, social: +4 },
        explanation:
          "Diversifica a economia costeira e reduz a sazonalidade do turismo balnear, protegendo os ecossistemas marinhos.",
      },
    ],
  },
  {
    id: 6,
    theme: "Relevo & Hidrografia",
    headline: "Chuva Intensa e Risco de Cheia em Encostas Impermeáveis",
    context:
      "Na região Norte, com relevo acidentado e solos graníticos impermeáveis, uma frente fria trouxe precipitação extrema.",
    options: [
      {
        id: "6a",
        label: "Limpar linhas de água e aumentar áreas verdes permeáveis",
        impacts: { budget: -8, energy: 0, waterCoast: +14, social: +8 },
        explanation:
          "Reduz a velocidade do escoamento superficial e favorece a infiltração, mitigando cheias rápidas de forma eficaz.",
      },
      {
        id: "6b",
        label: "Canalizar e betonar as margens dos rios urbanos",
        impacts: { budget: -16, energy: 0, waterCoast: -8, social: +4 },
        explanation:
          "Desvia rapidamente a água do centro, mas acelera o caudal a jusante e reduz a infiltração natural.",
      },
    ],
  },
  {
    id: 7,
    theme: "Energia & Geologia",
    headline: "Subida Abrupta do Preço do Gás Natural no Mercado Global",
    context:
      "A instabilidade internacional fez disparar o custo do gás natural importado via gasoduto e pelo terminal de Sines.",
    options: [
      {
        id: "7a",
        label: "Acelerar parque eólico offshore flutuante na ZEE",
        impacts: { budget: -14, energy: +18, waterCoast: +4, social: +6 },
        explanation:
          "Aproveita uma das maiores potencialidades da ZEE portuguesa, reduzindo a dependência energética externa a médio prazo.",
      },
      {
        id: "7b",
        label: "Subvencionar a fatura de gás com dinheiro público",
        impacts: { budget: -18, energy: +2, waterCoast: -4, social: +12 },
        explanation:
          "Alivia as famílias no imediato, mas não resolve a dependência estrutural de combustíveis fósseis.",
      },
    ],
  },
  {
    id: 8,
    theme: "Litoral & ZEE",
    headline: "Desmoronamento Parcial de Arriba no Algarve",
    context:
      "A abrasão marinha desgastou a base de uma arriba calcária sob uma zona com habitações e acessos à praia.",
    options: [
      {
        id: "8a",
        label: "Interditar a faixa de risco e criar programa de ordenamento (POC)",
        impacts: { budget: -6, energy: 0, waterCoast: +14, social: -8 },
        explanation:
          "Respeita a dinâmica natural de recuo da arriba e protege vidas humanas com baixo custo público.",
      },
      {
        id: "8b",
        label: "Reforçar a base com betão e muros de contenção",
        impacts: { budget: -16, energy: 0, waterCoast: -4, social: +8 },
        explanation:
          "Estabiliza temporariamente a encosta, mas é caro e pode alterar a dinâmica sedimentar e a paisagem.",
      },
    ],
  },
  {
    id: 9,
    theme: "Energia & Geologia",
    headline: "Expansão da Geotermia nos Açores",
    context:
      "Há oportunidade de ampliar a capacidade geotérmica para reduzir o peso do fuelóleo na produção elétrica insular.",
    options: [
      {
        id: "9a",
        label: "Investir na ampliação da central geotérmica",
        impacts: { budget: -14, energy: +20, waterCoast: -4, social: +8 },
        explanation:
          "Produz eletricidade limpa 24h por dia e reduz a dependência externa, exigindo controlo da poluição térmica e sulfureto de hidrogénio.",
      },
      {
        id: "9b",
        label: "Manter centrais térmicas a fuelóleo e poupar orçamento",
        impacts: { budget: +6, energy: -8, waterCoast: -6, social: -6 },
        explanation:
          "Evita investimento inicial elevado, mas mantém elevada poluição atmosférica e custos contínuos de importação.",
      },
    ],
  },
  {
    id: 10,
    theme: "Litoral & ZEE",
    headline: "Pressão Turística Balnear no Pico do Verão",
    context:
      "O litoral está sob forte pressão urbanística e hoteleira, gerando lixo marinho e destruição de sistemas dunares.",
    options: [
      {
        id: "10a",
        label: "Limitar construções na orla e promover turismo náutico fora do verão",
        impacts: { budget: -6, energy: 0, waterCoast: +14, social: +6 },
        explanation:
          "Diversifica a oferta, reduz a sazonalidade do turismo balnear e protege o património natural costeiro.",
      },
      {
        id: "10b",
        label: "Licenciar novos resorts sobre a linha de costa para gerar receitas",
        impacts: { budget: +14, energy: -6, waterCoast: -18, social: -4 },
        explanation:
          "Aumenta receitas fiscais no curto prazo, mas acelera a erosão e fragiliza os ecossistemas litorais.",
      },
    ],
  },
  {
    id: 11,
    theme: "Energia & Geologia",
    headline: "Requalificação de Minas e Pedreiras Abandonadas",
    context:
      "Antigas escavações no Maciço Hespérico contaminam águas superficiais e representam riscos de segurança.",
    options: [
      {
        id: "11a",
        label: "Recuperar ambientalmente e transformar em ponto turístico/museológico",
        impacts: { budget: -12, energy: 0, waterCoast: +16, social: +12 },
        explanation:
          "Elimina riscos de saúde pública e contaminação, criando novo emprego e identidade territorial no interior.",
      },
      {
        id: "11b",
        label: "Apenas vedar a zona e adiar a descontaminação",
        impacts: { budget: +2, energy: 0, waterCoast: -12, social: -8 },
        explanation:
          "Poupa verbas agora, mas a chuva continua a arrastar resíduos estéreis para os rios e solos.",
      },
    ],
  },
  {
    id: 12,
    theme: "Litoral & ZEE",
    headline: "Ameaça de Pesca Ilegal no Limite da ZEE",
    context:
      "Embarcações não autorizadas estão a capturar espécies de profundidade sem respeitar quotas na nossa área marítima.",
    options: [
      {
        id: "12a",
        label: "Modernizar meios navais e aéreos de vigilância",
        impacts: { budget: -12, energy: -2, waterCoast: +12, social: +10 },
        explanation:
          "Garante o controlo de uma das maiores ZEE da Europa, protegendo os recursos marinhos e a pesca legal.",
      },
      {
        id: "12b",
        label: "Manter a fiscalização atual para conter despesas",
        impacts: { budget: +4, energy: 0, waterCoast: -12, social: -12 },
        explanation:
          "A falta de vigilância agrava a sobrepesca, a poluição marítima e o risco de atividades ilícitas.",
      },
    ],
  },
];
