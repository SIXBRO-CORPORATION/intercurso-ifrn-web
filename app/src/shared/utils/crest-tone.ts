const TONES: [prefix: string, className: string][] = [
  ["quimica", "bg-crest-quimica"],
  ["informatica", "bg-crest-informatica"],
  ["edificacoes", "bg-crest-edificacoes"],
  ["eletrotecnica", "bg-crest-eletrotecnica"],
  ["administracao", "bg-crest-administracao"],
  ["mecatronica", "bg-crest-mecatronica"],
  ["geologia", "bg-crest-geologia"],
  ["mineracao", "bg-crest-mineracao"],
  ["alimentos", "bg-crest-alimentos"],
]

/** Cor do escudo pelo curso no começo do nome da equipe ("Informática A"); sem curso, fica a cor neutra. */
export function crestTone(name: string | undefined) {
  const normalized = name?.trim().normalize("NFD").replace(/\p{M}/gu, "").toLowerCase() ?? ""
  return TONES.find(([prefix]) => normalized.startsWith(prefix))?.[1]
}
