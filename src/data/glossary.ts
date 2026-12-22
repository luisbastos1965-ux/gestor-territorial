import type { ScenarioCard } from "@/data/scenarios";

export const PEDAGOGICAL_NOTE =
  "Simulação didática para o Módulo B1 — os valores numéricos são ilustrativos e não correspondem a estatística oficial.";

export const DEFENSE_QUESTIONS = [
  "Porque é que uma obra rígida no litoral (como um esporão) pode transferir a erosão para sotamar?",
  "Que trade-off fiscal e social assumiste ao priorizar um indicador em detrimento dos restantes?",
  "Em que situações o armazenamento/reserva (ex.: bombagem reversível) é mais decisivo que a potência instalada?",
] as const;

export type Question = {
  q: string;
  options: string[];
  answer: number;
  why: string;
};

export const QUESTIONS: Record<ScenarioCard["theme"], Question[]> = {
  "Litoral & ZEE": [
    {
      q: "Porque pode um esporão agravar a erosão a sul?",
      options: ["Intermitência", "Retém a deriva litoral", "Infiltração"],
      answer: 1,
      why: "O esporão acumula areia a barlamar; a sotamar chega menos sedimento e a praia recua.",
    },
    {
      q: "O que torna as águas da costa ocidental ricas em peixe no verão?",
      options: ["Upwelling", "Subsidência", "Maré viva"],
      answer: 0,
      why: "A nortada afasta a água superficial e faz subir água fria, rica em nutrientes.",
    },
  ],
  "Relevo & Hidrografia": [
    {
      q: "Que processo recarrega os aquíferos?",
      options: ["Escorrência", "Evaporação", "Infiltração"],
      answer: 2,
      why: "A água que se infiltra no solo alimenta os aquíferos; solos impermeabilizados reduzem a recarga.",
    },
    {
      q: "Que efeito tem uma barragem nos sedimentos?",
      options: ["Retém-nos na albufeira", "Aumenta a carga na foz", "Nenhum"],
      answer: 0,
      why: "Os sedimentos depositam-se na albufeira e chegam menos à foz e às praias.",
    },
  ],
  "Energia & Geologia": [
    {
      q: "Qual é a principal limitação da energia eólica e solar?",
      options: ["Deriva litoral", "Intermitência", "Salinização"],
      answer: 1,
      why: "A produção varia com o vento e o sol, por isso exige armazenamento ou reserva.",
    },
    {
      q: "Como armazena energia a bombagem reversível?",
      options: [
        "Em baterias de lítio",
        "Em calor no granito",
        "Elevando água para uma albufeira",
      ],
      answer: 2,
      why: "Com excedente, bombeia-se água para montante; mais tarde volta a ser turbinada.",
    },
  ],
};

export const GLOSSARY = [
  [
    "ZEE",
    "Zona Económica Exclusiva: faixa até 200 milhas onde o Estado gere os recursos.",
  ],
  ["Upwelling", "Subida de águas profundas, frias e ricas em nutrientes."],
  [
    "Deriva litoral",
    "Transporte de areia ao longo da costa pelas ondas oblíquas.",
  ],
  ["POC", "Programa da Orla Costeira: regras de uso e proteção do litoral."],
  [
    "Bombagem reversível",
    "Bombear água para montante com excedentes, para a turbinar depois.",
  ],
] as const;
