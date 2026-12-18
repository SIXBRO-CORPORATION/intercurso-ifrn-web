import { firebaseConfig } from "@/config/firebase"
import { getSnapshot } from "@/core/auth/session-store"
import { registerDevice, removeDevice } from "../repositories/notification-repository"

export type PushState = "unconfigured" | "unsupported" | "blocked" | "default" | "granted"

const KEY = "intercurso:push-token"

function stored(): { token: string; userId?: string } | null {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? "null")
  } catch {
    return null
  }
}

export function pushState(): PushState {
  if (!firebaseConfig()) return "unconfigured"
  if (typeof Notification === "undefined" || !("serviceWorker" in navigator)) return "unsupported"
  if (Notification.permission === "denied") return "blocked"
  // O token vale para quem o registrou: outra pessoa no mesmo navegador precisa ligar de novo.
  const mine = stored()?.userId === getSnapshot().user?.userId
  return Notification.permission === "granted" && stored() && mine ? "granted" : "default"
}

export async function enablePush(): Promise<PushState> {
  const config = firebaseConfig()
  if (!config || pushState() === "unsupported") return pushState()
  if ((await Notification.requestPermission()) !== "granted") return pushState()

  // Carregado só aqui: o SDK é grande e a maioria das visitas não liga avisos.
  const [{ initializeApp, getApps }, { getMessaging, getToken }] = await Promise.all([import("firebase/app"), import("firebase/messaging")])
  const app = getApps()[0] ?? initializeApp(config.options)
  await navigator.serviceWorker.register("/sw.js")
  // Sem worker ativo o navegador recusa a inscrição no push.
  const serviceWorkerRegistration = await navigator.serviceWorker.ready
  const token = await getToken(getMessaging(app), { vapidKey: config.vapidKey, serviceWorkerRegistration })
  await registerDevice(token)
  localStorage.setItem(KEY, JSON.stringify({ token, userId: getSnapshot().user?.userId }))
  return "granted"
}

export async function disablePush() {
  const token = stored()?.token
  if (!token) return
  try {
    await removeDevice(token)
  } catch {
    // Sem o servidor, cancela a inscrição neste navegador; se isso também falhar, o token fica para tentar de novo.
    const registration = await navigator.serviceWorker.getRegistration("/sw.js")
    await (await registration?.pushManager.getSubscription())?.unsubscribe()
  }
  localStorage.removeItem(KEY)
}
