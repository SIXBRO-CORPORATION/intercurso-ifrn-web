// Credenciais públicas do app web no Firebase. Sem elas os avisos no navegador ficam indisponíveis.
const env = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_SENDER_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
  vapidKey: process.env.NEXT_PUBLIC_FIREBASE_VAPID_KEY,
}

export function firebaseConfig() {
  const { vapidKey, ...options } = env
  return vapidKey && Object.values(options).every(Boolean) ? { options, vapidKey } : null
}
