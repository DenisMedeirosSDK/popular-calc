/* Financiamento pelos sistemas SAC e Price: cálculo puro, sem DOM.
   Taxas são frações. A primeira parcela vence um mês depois da contratação. */

/** Parcela fixa da tabela Price. */
export function parcelaPrice(valor, taxaMensal, meses) {
  if (taxaMensal === 0) return valor / meses;
  return (valor * taxaMensal) / -Math.expm1(-meses * Math.log1p(taxaMensal));
}

/** Uma linha por parcela, do mês 1 até a quitação.
    `extra` é uma amortização mensal além da parcela, que encurta o prazo.
    O saldo da Price vem da fórmula fechada: somar mês a mês acumula erro em taxas altas. */
export function simular({ valor, taxaMensal: i, meses, sistema, extra = 0 }) {
  const price = sistema === 'price';
  const fixa = price ? parcelaPrice(valor, i, meses) : 0;
  const linhas = [];
  let saldo = valor, efeitoExtra = 0; // efeitoExtra: quanto os extras já abateram, com os juros que evitaram
  for (let mes = 1; mes <= meses && saldo > 0; mes++) {
    const faltam = meses - mes;
    const previsto = !price || i === 0
      ? valor * (faltam / meses)
      : (fixa * -Math.expm1(-faltam * Math.log1p(i))) / i;
    efeitoExtra = efeitoExtra * (price ? 1 + i : 1) + extra;
    let novo = previsto - efeitoExtra;
    if (novo < 0.005) novo = 0; // menos de meio centavo é dívida quitada

    const juros = saldo * i, total = saldo - novo;
    const normal = extra ? Math.min(total, price ? Math.max(0, fixa - juros) : valor / meses) : total;
    linhas.push({ mes, parcela: juros + normal, juros, amortizacao: normal, extra: total - normal, saldo: novo });
    saldo = novo;
  }
  return linhas;
}

export function resumir(linhas) {
  const soma = (k) => linhas.reduce((s, l) => s + l[k], 0);
  const juros = soma('juros');
  return {
    primeira: linhas[0].parcela, ultima: linhas.at(-1).parcela, meses: linhas.length,
    juros, total: juros + soma('amortizacao') + soma('extra'),
  };
}

/** Soma as parcelas de cada ano; o último período pode ter menos de 12 meses. */
export function porAno(linhas) {
  const saida = [];
  for (let k = 0; k < linhas.length; k += 12) {
    const ano = linhas.slice(k, k + 12), soma = (c) => ano.reduce((s, l) => s + l[c], 0);
    saida.push({ mes: ano.at(-1).mes, parcela: soma('parcela'), juros: soma('juros'), amortizacao: soma('amortizacao'), saldo: ano.at(-1).saldo });
  }
  return saida;
}

/** Primeiro mês em que a parcela do SAC fica menor que a da Price, ou null. */
export function mesSacFicaMenor(sac, price) {
  const l = sac.find((x, k) => price[k] && x.parcela < price[k].parcela - 0.005);
  return l ? l.mes : null;
}
