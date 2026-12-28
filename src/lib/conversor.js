/* Conversor de taxas de juros: cálculo puro, sem DOM. Taxas são frações (0.01 = 1%). */

/** Quantas vezes cada período cabe em um ano. O dia depende da base (252, 360 ou 365). */
const POR_ANO = { mes: 12, bimestre: 6, trimestre: 4, semestre: 2, ano: 1 };
export const PERIODOS = ['dia', ...Object.keys(POR_ANO)];
export const vezesPorAno = (periodo, base) => (periodo === 'dia' ? base : POR_ANO[periodo]);

/** Só multiplica ou divide pelo número de períodos, sem juros sobre juros. */
export const proporcional = (taxa, de, para, base) => (taxa * vezesPorAno(de, base)) / vezesPorAno(para, base);

/** Taxa que rende o mesmo em outro período, com juros sobre juros. */
export const equivalente = (taxa, de, para, base) =>
  Math.expm1((Math.log1p(taxa) * vezesPorAno(de, base)) / vezesPorAno(para, base));

/** Taxa efetiva em `para`. Uma taxa nominal vira primeiro a taxa proporcional da capitalização. */
export function converter({ taxa, de, para, base, tipo = 'efetiva', capitalizacao }) {
  if (tipo === 'efetiva') return equivalente(taxa, de, para, base);
  return equivalente(proporcional(taxa, de, capitalizacao, base), capitalizacao, para, base);
}
