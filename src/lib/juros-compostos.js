/* Juros compostos: cálculo puro, sem DOM. Funciona no navegador e no Node (testes).
   Taxas são frações (0.01 = 1%). Aportes entram no fim de cada mês. */

/** Uma linha por mês, começando no mês 0 (só o valor inicial). */
function simular({ inicial, aporte, taxaMensal, meses }) {
  let saldo = inicial;
  const linhas = [{ mes: 0, investido: inicial, jurosMes: 0, juros: 0, saldo }];
  for (let mes = 1; mes <= meses; mes++) {
    const jurosMes = saldo * taxaMensal;
    saldo += jurosMes + aporte;
    const investido = inicial + aporte * mes;
    linhas.push({ mes, investido, jurosMes, juros: saldo - investido, saldo });
  }
  return linhas;
}

/** Agrupa a simulação em anos; o último período pode ter menos de 12 meses. */
function porAno(linhas) {
  const saida = [];
  let anterior = linhas[0];
  for (let m = 12; anterior.mes < linhas.length - 1; m += 12) {
    const l = linhas[Math.min(m, linhas.length - 1)];
    saida.push({ ...l, jurosPeriodo: l.juros - anterior.juros });
    anterior = l;
  }
  return saida;
}

/** Primeiro mês em que os juros acumulados passam o total investido, ou null. */
function mesJurosSuperamInvestido(linhas) {
  const l = linhas.find((x) => x.mes > 0 && x.juros > x.investido);
  return l ? l.mes : null;
}

/** Primeiro mês em que os juros do mês passam o aporte, ou null. */
function mesJurosSuperamAporte(linhas, aporte) {
  if (!(aporte > 0)) return null;
  const l = linhas.find((x) => x.jurosMes > aporte);
  return l ? l.mes : null;
}

/** Poder de compra de hoje de um valor futuro. */
const valorDeHoje = (valor, inflacaoAnual, meses) =>
  valor / Math.pow(1 + inflacaoAnual, meses / 12);

export {
  simular, porAno,
  mesJurosSuperamInvestido, mesJurosSuperamAporte, valorDeHoje,
};
