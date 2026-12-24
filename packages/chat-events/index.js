// Os eventos do WebSocket do Full Cycle Chat (spec da F05, "Eventos"). Os tipos ficam no
// `index.d.ts`, escrito à mão; aqui fica só o que roda.

/** As duas partes de um identificador `<ms>-<seq>`, como números. */
function partsOf(id) {
  const [ms, seq] = id.split("-");
  return [Number(ms), Number(seq)];
}

/**
 * Compara dois identificadores `<ms>-<seq>` pela ordem de geração: negativo quando `a` veio antes,
 * zero quando são iguais, positivo quando veio depois. O milissegundo decide e, nele, o contador,
 * os dois como número.
 */
export function compareEventIds(a, b) {
  const [aMs, aSeq] = partsOf(a);
  const [bMs, bSeq] = partsOf(b);
  return aMs - bMs || aSeq - bSeq;
}
