import { AUTH_API } from "@/core/config/endpoints"

export const LOGIN_URL = `${AUTH_API}/login/suap`

export const LOGIN_ERROR_MESSAGES: Record<string, string> = {
  state_invalido:
    "O pedido de entrada expirou. Comece de novo pelo SUAP.",
  login_falhou: "O SUAP não confirmou sua conta. Se você tem vínculo ativo com o IFRN, tente de novo em instantes.",
  sessao_nao_recuperada:
    "Sua conta foi confirmada, mas a entrada não terminou. Tente de novo em instantes.",
}
export const GENERIC_LOGIN_ERROR = LOGIN_ERROR_MESSAGES.login_falhou
