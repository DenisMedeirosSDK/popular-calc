/* Custo da proteína de um whey. Pesos em gramas, preço em reais, cupom em fração. */
export function analisar({ peso, porcao, proteina, preco, cupom = 0 }) {
  const pago = preco * (1 - cupom), teor = proteina / porcao, total = peso * teor, doses = peso / porcao;
  return { pago, teor, total, doses, porDose: pago / doses, porQuilo: (pago / peso) * 1000, por100g: (pago / total) * 100 };
}

/** Compara dois produtos já analisados. melhor é 0 ou 1, ou null se empatam até o centavo.
    precoEmpate: quanto o pior teria que custar, já com cupom, para ter o mesmo custo de proteína. */
export function comparar(a, b) {
  const melhor = Math.abs(a.por100g - b.por100g) < 0.005 ? null : a.por100g < b.por100g ? 0 : 1;
  if (melhor === null) return { melhor };
  const [bom, ruim] = melhor ? [b, a] : [a, b];
  return {
    melhor, diferenca: ruim.por100g - bom.por100g, economia: 1 - bom.por100g / ruim.por100g,
    precoEmpate: (bom.por100g * ruim.total) / 100,
  };
}

/** Consumo de uma quantidade de proteína por dia, em gramas. */
export const consumo = (p, porDia) => ({ po: porDia / p.teor, dias: p.total / porDia, mes: (p.por100g / 100) * porDia * 30 });
