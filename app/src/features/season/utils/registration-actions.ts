import type { Season } from "../schemas/season-schema"

const NOT_OPENED = "As inscrições ainda não foram abertas."
const FINISHED = "Esta temporada já foi finalizada."

// Motivo do bloqueio de cada ação por status; null = disponível (mesmo contrato de getFinishBlock).
// Espelha as regras do backend (manage, close e reopen) para a UI avisar antes de enviar.
const BLOCKS = {
  DRAFT: { editDates: null, closeRegistration: NOT_OPENED, reopenRegistration: NOT_OPENED },
  REGISTRATION_OPEN: { editDates: null, closeRegistration: null, reopenRegistration: "As inscrições já estão abertas." },
  REGISTRATION_CLOSED: {
    editDates: "Com as inscrições encerradas, reabra-as para definir uma nova data de encerramento.",
    closeRegistration: "As inscrições já foram encerradas.",
    reopenRegistration: null,
  },
  IN_PROGRESS: {
    editDates: "Não é possível editar as datas de uma temporada em andamento.",
    closeRegistration: "A temporada já passou da fase de inscrições.",
    reopenRegistration: "A temporada já está em andamento.",
  },
  FINISHED: { editDates: FINISHED, closeRegistration: FINISHED, reopenRegistration: FINISHED },
} as const satisfies Record<Season["status"], Record<"editDates" | "closeRegistration" | "reopenRegistration", string | null>>

export const getRegistrationActionBlocks = (status: Season["status"]) => BLOCKS[status]
