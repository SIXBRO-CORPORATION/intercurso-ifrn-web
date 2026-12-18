import type { TeamMember } from "../schemas/team-detail-schema"

/** O que o usuário pediu e ainda precisa confirmar. */
export type TeamAction =
    | { kind: "captain"; member: TeamMember }
    | { kind: "remove"; member: TeamMember }
    | { kind: "leave" }
    | { kind: "delete" }
    | { kind: "regenerate" }
    | { kind: "returnToDraft" }

export type ActionCopy = { title: string; description: string; confirm: string; danger: boolean }

export function getActionCopy(action: TeamAction, teamName: string): ActionCopy {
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
        case "leave":
            return {
                title: `Sair da ${teamName}?`,
                description: "Você deixa de ver a equipe e só volta se alguém mandar o link do convite de novo.",
                confirm: "Sair da equipe",
                danger: true,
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
                title: "Voltar a equipe para rascunho?",
                description: "A equipe sai da análise e o convite volta a funcionar. Para entrar no campeonato, você precisa enviar de novo.",
                confirm: "Voltar para rascunho",
                danger: false,
            }
    }
}

/** Sair e excluir tiram a pessoa da tela da equipe. */
export const leavesTeamPage = (action: TeamAction) => action.kind === "leave" || action.kind === "delete"
