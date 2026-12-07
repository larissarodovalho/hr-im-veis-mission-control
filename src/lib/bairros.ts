/** Prefixos que costumam ser omitidos ou abreviados ao digitar o nome de um bairro. */
const PREFIXOS = ["condominio", "edificio", "residencial", "jardim"];
const ABREVIACOES: Record<string, string> = { "cond.": "Condomínio", "ed.": "Edifício", "edif.": "Edifício", "res.": "Residencial", "jd.": "Jardim" };

/** Remove espaços sobrando e vírgulas/pontos e vírgulas nas pontas e expande abreviações do começo ("Jd." vira "Jardim"). */
export function limparBairro(texto: string | null | undefined): string {
  const limpo = String(texto ?? "").replace(/\s+/g, " ").replace(/^[\s,;]+|[\s,;]+$/g, "");
  const [primeira, ...resto] = limpo.split(" ");
  const expandida = ABREVIACOES[primeira?.toLocaleLowerCase("pt-BR")!];
  return expandida && resto.length ? [expandida, ...resto].join(" ") : limpo;
}

function chave(texto: string): string {
  return limparBairro(texto).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLocaleLowerCase("pt-BR");
}

function semPrefixo(c: string): string {
  const p = PREFIXOS.find((x) => c.startsWith(`${x} `));
  return p ? c.slice(p.length + 1) : c;
}

/**
 * Devolve o nome já cadastrado quando o texto digitado é o mesmo bairro escrito de outro jeito
 * (maiúsculas, acentos, espaços, abreviação ou sem "Condomínio/Edifício/Residencial/Jardim" na frente).
 * Um nome idêntico já cadastrado sempre vence; sem prefixo, só unifica quando há um único candidato.
 */
export function padronizarBairro(texto: string | null | undefined, existentes: string[]): string {
  const limpo = limparBairro(texto);
  if (!limpo) return "";
  const c = chave(limpo);
  const igual = existentes.find((e) => chave(e) === c);
  if (igual) return limparBairro(igual);
  if (semPrefixo(c) !== c) return limpo;
  const candidatos = [...new Set(existentes.filter((e) => semPrefixo(chave(e)) === c).map(limparBairro))];
  return candidatos.length === 1 ? candidatos[0]! : limpo;
}
