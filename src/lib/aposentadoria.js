/* Aposentadoria: juntar patrimônio e depois viver dele. Cálculo puro, sem DOM.
   Tudo em dinheiro de hoje: a taxa já desconta a inflação, e aportes e retiradas acompanham os preços.
   Aportes e retiradas acontecem no fim de cada mês. Taxas são frações. */
import { aporteNecessario } from './meta.js';

/** Taxa mensal descontada a inflação. Pode ser negativa. */
export const taxaReal = (taxaMensal, inflacaoAnual) => (1 + taxaMensal) / Math.pow(1 + inflacaoAnual, 1 / 12) - 1;

/** Quantas retiradas mensais iguais valem, hoje, um patrimônio que termina em zero. */
const fator = (i, meses) => (i === 0 ? meses : -Math.expm1(-meses * Math.log1p(i)) / i);

export const patrimonioNecessario = (retirada, i, meses) => retirada * fator(i, meses);
export const retiradaPossivel = (patrimonio, i, meses) => patrimonio / fator(i, meses);

/** Patrimônio que rende a retirada sem diminuir, ou null se a taxa real não for positiva. */
export const patrimonioPerpetuo = (retirada, i) => (i > 0 ? retirada / i : null);

/** Uma linha por mês, de hoje até o fim do plano. */
export function projetar({ patrimonio, aporte, retirada, taxa, mesesJuntar, mesesUsar }) {
  let saldo = patrimonio;
  const linhas = [{ mes: 0, aporte: 0, rendimento: 0, retirada: 0, saldo }];
  for (let mes = 1; mes <= mesesJuntar + mesesUsar; mes++) {
    const juntando = mes <= mesesJuntar, rendimento = saldo * taxa;
    const entra = juntando ? aporte : 0, sai = juntando ? 0 : Math.min(retirada, saldo + rendimento);
    saldo += rendimento + entra - sai;
    linhas.push({ mes, aporte: entra, rendimento, retirada: sai, saldo });
  }
  return linhas;
}

/** Plano completo: projeção, quanto falta e até quando o dinheiro dura. */
export function planejar(p) {
  const linhas = projetar(p);
  const necessario = patrimonioNecessario(p.retirada, p.taxa, p.mesesUsar);
  const tolerancia = Math.max(0.005, p.retirada * 1e-6);
  const falha = linhas.find((l) => l.mes > p.mesesJuntar && l.retirada < p.retirada - tolerancia);
  return {
    linhas, necessario,
    acumulado: linhas[p.mesesJuntar].saldo,
    /** Último mês com a retirada completa, ou null se o dinheiro dura até o fim do plano. */
    duraAte: falha ? falha.mes - 1 : null,
    retiradaPossivel: retiradaPossivel(linhas[p.mesesJuntar].saldo, p.taxa, p.mesesUsar),
    /** Aporte que faz o dinheiro durar exatamente até o fim; null se não há mais tempo para juntar. */
    aporteNecessario: p.mesesJuntar
      ? aporteNecessario({ meta: necessario, inicial: p.patrimonio, taxaMensal: p.taxa, meses: p.mesesJuntar })
      : null,
  };
}

/** Soma cada 12 meses. Começa no primeiro ano completo a partir de hoje. */
export function porAno(linhas) {
  const saida = [];
  for (let m = 12; m < linhas.length; m += 12) {
    const ano = linhas.slice(m - 11, m + 1), soma = (k) => ano.reduce((s, l) => s + l[k], 0);
    saida.push({ mes: m, saldo: linhas[m].saldo, aporte: soma('aporte'), rendimento: soma('rendimento'), retirada: soma('retirada') });
  }
  return saida;
}
