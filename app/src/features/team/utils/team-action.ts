import type { TeamMember } from "../schemas/team-detail-schema"
import { shortName } from "./team-room"

/** O que o usuário pediu e ainda precisa confirmar. */
export type TeamAction =
    | { kind: "captain"; member: TeamMember }
    | { kind: "remove"; member: TeamMember }
    | { kind: "leave" }
    | { kind: "delete" }
    | { kind: "regenerate" }
    | { kind: "returnToDraft" }

export type ActionCopy = { title: string; description: string; confirm: string; danger: boolean }

/** `owner` entra no aviso de quem sai: o responsável é avisado e a vaga volta a ficar aberta. */
export function getActionCopy(action: TeamAction, teamName: string, owner?: Pick<TeamMember, "name" | "gender"> | null): ActionCopy {
    switch (action.kind) {
        case "captain":
            return {
                title: `Tornar ${action.member.name} capitão?`,
                description: "O capitão anterior volta a ser integrante. O dono continua sendo o dono da equipe.",
                confirm: "Tornar capitão",
                danger: false,
            }
        case "remove":
            return {
                title: `Remover ${action.member.name}?`,
                description: "A pessoa sai da equipe e só volta se entrar de novo pelo link do convite.",
                confirm: "Remover da equipe",
                danger: true,
            }
        case "leave": {
            const warned = owner ? `${shortName(owner.name)} vai ser avis${owner.gender?.toUpperCase() === "FEMALE" ? "ada" : "ado"} e a` : "A"
            return {
                title: `Sair da ${teamName}?`,
                description: `${warned} sua vaga volta a ficar aberta.`,
                confirm: `Sair da ${teamName}`,
                danger: true,
            }
        }
        case "delete":
            return {
                title: `Excluir a ${teamName}?`,
                description: "A equipe e o convite deixam de existir para todos os integrantes. Não dá para desfazer.",
                confirm: "Excluir equipe",
                danger: true,
            }
        case "regenerate":
            return {
                title: "Gerar um novo convite?",
                description: "O link e o QR Code atuais param de funcionar. Quem ainda não entrou precisa do novo.",
                confirm: "Gerar novo convite",
                danger: false,
            }
        case "returnToDraft":
            return {
                title: "Reabrir o time?",
                description: "O link de convite volta a funcionar. Ajuste quem precisar e inscreva de novo: as doações voltam a pendente e são confirmadas outra vez.",
                confirm: "Reabrir o time",
                danger: false,
            }
    }
}

/** Sair e excluir tiram a pessoa da tela da equipe. */
export const leavesTeamPage = (action: TeamAction) => action.kind === "leave" || action.kind === "delete"
