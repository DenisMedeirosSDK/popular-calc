/* Conversão entre taxas equivalentes. Taxas são frações (0.01 = 1%). */
export const mensalParaAnual = (i) => Math.pow(1 + i, 12) - 1;
export const anualParaMensal = (a) => Math.pow(1 + a, 1 / 12) - 1;
