/* Meta financeira: quanto guardar por mês ou em quanto tempo se chega a um valor. Cálculo puro, sem DOM.
   Taxas e inflação são frações. Aportes entram no fim de cada mês, como em juros-compostos.js.
   A inflação corrige a meta, para ela manter o poder de compra de hoje. */
export const MAX_MESES = 720;

export const metaCorrigida = (meta, inflacaoAnual, meses) => meta * Math.pow(1 + inflacaoAnual, meses / 12);

/** Aporte mensal que leva à meta no prazo; 0 se o valor já guardado chega sozinho. */
export function aporteNecessario({ meta, inicial, taxaMensal: i, meses, inflacaoAnual = 0 }) {
  const falta = metaCorrigida(meta, inflacaoAnual, meses) - inicial * Math.pow(1 + i, meses);
  if (falta <= 0) return 0;
  return i === 0 ? falta / meses : (falta * i) / Math.expm1(meses * Math.log1p(i));
}

/** Primeiro mês em que o saldo alcança a meta, ou null se passar de MAX_MESES. */
export function tempoNecessario({ meta, inicial, aporte, taxaMensal, inflacaoAnual = 0 }) {
  let saldo = inicial;
  for (let mes = 0; mes <= MAX_MESES; mes++) {
    if (saldo >= metaCorrigida(meta, inflacaoAnual, mes) - 0.005) return mes; // meio centavo de tolerância
    saldo += saldo * taxaMensal + aporte;
  }
  return null;
}

/** Prazos ou aportes alternativos em volta do escolhido, sem repetir. */
export const alternativas = (valor, arredondar, max) =>
  [...new Set([0.5, 0.75, 1, 1.5, 2].map((f) => arredondar(valor * f)))].filter((v) => v > 0 && v <= max);
