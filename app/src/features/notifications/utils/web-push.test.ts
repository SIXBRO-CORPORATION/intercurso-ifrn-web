// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { disablePush, enablePush, pushState } from "./web-push"

const mocks = vi.hoisted(() => ({ userId: "u1", getToken: vi.fn(), registerDevice: vi.fn(), removeDevice: vi.fn(), order: [] as string[] }))
vi.mock("@/config/firebase", () => ({ firebaseConfig: () => ({ options: {}, vapidKey: "k" }) }))
vi.mock("@/core/auth/session-store", () => ({ getSnapshot: () => ({ user: { userId: mocks.userId } }) }))
vi.mock("firebase/app", () => ({ getApps: () => [], initializeApp: () => ({}) }))
vi.mock("firebase/messaging", () => ({ getMessaging: () => ({}), getToken: mocks.getToken }))
vi.mock("../repositories/notification-repository", () => ({ registerDevice: mocks.registerDevice, removeDevice: mocks.removeDevice }))

beforeEach(() => {
  mocks.userId = "u1"
  mocks.order.length = 0
  mocks.getToken.mockReset().mockImplementation(async () => {
    mocks.order.push("token")
    return "t1"
  })
  mocks.removeDevice.mockReset()
  vi.stubGlobal("Notification", { permission: "granted", requestPermission: async () => "granted" })
  const serviceWorker = {
    register: async () => ({}),
    get ready() {
      mocks.order.push("ready")
      return Promise.resolve({})
    },
  }
  Object.defineProperty(navigator, "serviceWorker", { configurable: true, value: serviceWorker })
})
afterEach(() => {
  localStorage.clear()
  vi.unstubAllGlobals()
})

describe("web push", () => {
  it("espera o service worker ficar ativo antes de pedir o token", async () => {
    expect(await enablePush()).toBe("granted")
    expect(mocks.order).toEqual(["ready", "token"])
  })

  it("não considera ligado o aviso registrado para outra pessoa", async () => {
    await enablePush()
    mocks.userId = "u2"
    expect(pushState()).toBe("default")
  })

  it("remove o navegador ao desligar", async () => {
    await enablePush()
    await disablePush()
    expect(mocks.removeDevice).toHaveBeenCalledWith("t1")
    expect(pushState()).toBe("default")
  })

  it("cancela a inscrição local quando o servidor não remove o navegador", async () => {
    await enablePush()
    mocks.removeDevice.mockRejectedValue(new Error("offline"))
    const unsubscribe = vi.fn(async () => true)
    Object.assign(navigator.serviceWorker, {
      getRegistration: async () => ({ pushManager: { getSubscription: async () => ({ unsubscribe }) } }),
    })
    await disablePush()
    expect(unsubscribe).toHaveBeenCalled()
    expect(pushState()).toBe("default")
  })
})
