// Service worker dos avisos: recebe o push do FCM e abre a partida no clique.
self.addEventListener("push", (event) => {
  const payload = event.data ? event.data.json() : {}
  const { title, body } = payload.notification ?? {}
  if (!title) return
  event.waitUntil(self.registration.showNotification(title, { body, data: payload.data ?? {} }))
})

self.addEventListener("notificationclick", (event) => {
  event.notification.close()
  const id = event.notification.data?.match_id
  const url = id ? `/partidas/${encodeURIComponent(id)}` : "/atividade"
  event.waitUntil(self.clients.openWindow(url))
})
