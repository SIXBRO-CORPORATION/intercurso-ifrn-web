/** Linhas da quadra atrás do placar: a do vôlei tem as linhas de ataque; as demais, círculo central e áreas. */
export function CourtLines({ volley }: { volley: boolean }) {
  return (
    <svg aria-hidden viewBox="0 0 1000 400" preserveAspectRatio="xMidYMid slice" className="pointer-events-none absolute inset-0 size-full fill-none stroke-border stroke-2">
      <rect x="20" y="20" width="960" height="360" rx="4" />
      <path d="M500 20v360" />
      {volley ? (
        <path d="M340 20v360M660 20v360" />
      ) : (
        <>
          <circle cx="500" cy="200" r="70" />
          <path d="M20 110a120 90 0 0 1 0 180M980 110a120 90 0 0 0 0 180" />
          <circle cx="500" cy="200" r="4" className="fill-border stroke-none" />
        </>
      )}
    </svg>
  )
}
