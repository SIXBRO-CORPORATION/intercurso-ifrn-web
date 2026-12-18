import { firebaseConfig } from "@/config/firebase"
import { registerDevice, removeDevice } from "../repositories/notification-repository"

export type PushState = "unconfigured" | "unsupported" | "blocked" | "default" | "granted"

const KEY = "intercurso:push-token"

function stored() {
  try {
    return localStorage.getItem(KEY)
  } catch {
    return null
  }
}

export function pushState(): PushState {
  if (!firebaseConfig()) return "unconfigured"
  if (typeof Notification === "undefined" || !("serviceWorker" in navigator)) return "unsupported"
  if (Notification.permission === "denied") return "blocked"
  return Notification.permission === "granted" && stored() ? "granted" : "default"
}

export async function enablePush(): Promise<PushState> {
  const config = firebaseConfig()
  if (!config || pushState() === "unsupported") return pushState()
  if ((await Notification.requestPermission()) !== "granted") return pushState()

  // Carregado só aqui: o SDK é grande e a maioria das visitas não liga avisos.
  const [{ initializeApp, getApps }, { getMessaging, getToken }] = await Promise.all([import("firebase/app"), import("firebase/messaging")])
  const app = getApps()[0] ?? initializeApp(config.options)
  const serviceWorkerRegistration = await navigator.serviceWorker.register("/sw.js")
  const token = await getToken(getMessaging(app), { vapidKey: config.vapidKey, serviceWorkerRegistration })
  await registerDevice(token)
  localStorage.setItem(KEY, token)
  return "granted"
}

export async function disablePush() {
  const token = stored()
  if (!token) return
  await removeDevice(token)
  localStorage.removeItem(KEY)
}
