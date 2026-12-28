/* Salário líquido do empregado com carteira assinada: INSS progressivo e IRRF mensal. */
import { TABELAS } from '../data/tabelas-trabalho.js';

export const centavos = (v) => Math.round(v * 100 + 1e-6) / 100;

/** Contribuição ao INSS: { valor, faixas: [{ de, ate, aliquota, parte, valor }] }. Acima do teto, não aumenta. */
export function inss(salario, { faixas } = TABELAS.inss) {
  const partes = faixas.map(({ ate, aliquota }, i) => {
    const de = i ? faixas[i - 1].ate : 0;
    const parte = Math.max(0, Math.min(salario, ate) - de);
    return { de, ate, aliquota, parte, valor: parte * aliquota };
  });
  return { faixas: partes, valor: centavos(partes.reduce((s, f) => s + f.valor, 0)) };
}

/** IRRF do mês. Usa a dedução mais vantajosa (legais ou simplificada) e depois aplica a redução da Lei 15.270. */
export function irrf({ salario, inss: contribuicao, dependentes = 0, pensao = 0 }, t = TABELAS.irrf) {
  const legais = centavos(contribuicao + dependentes * t.dependente + pensao);
  const simplificado = t.simplificado > legais;
  const deducao = simplificado ? t.simplificado : legais;
  const base = Math.max(0, centavos(salario - deducao));
  const faixa = t.faixas.find((f) => base <= f.ate);
  const tabela = Math.max(0, centavos(base * faixa.aliquota) - faixa.deduzir);
  const r = t.reducao;
  const possivel = salario <= r.totalAte ? r.maxima
    : salario <= r.parcialAte ? Math.max(0, centavos(r.constante - r.fator * salario)) : 0;
  const reducao = Math.min(tabela, possivel);
  return {
    legais, simplificado, deducao, base, aliquota: faixa.aliquota, deduzir: faixa.deduzir,
    tabela: centavos(tabela), reducao: centavos(reducao), valor: centavos(tabela - reducao),
  };
}

/** outros: descontos que não diminuem o imposto (plano de saúde, vale-transporte...). */
export function calcular({ salario, dependentes = 0, pensao = 0, outros = 0 }) {
  const i = inss(salario), ir = irrf({ salario, inss: i.valor, dependentes, pensao });
  const descontos = centavos(i.valor + ir.valor + pensao + outros);
  return { salario, inss: i, irrf: ir, pensao, outros, descontos, liquido: centavos(salario - descontos), fgts: centavos(salario * TABELAS.fgts) };
}

/** Menor salário bruto, em centavos inteiros, que resulta em pelo menos o líquido desejado. */
export function brutoPara(liquido, descontos = {}) {
  let baixo = 0, alto = Math.ceil((liquido + (descontos.pensao ?? 0) + (descontos.outros ?? 0)) * 200 + 5e5);
  while (alto - baixo > 1) {
    const meio = Math.floor((baixo + alto) / 2);
    if (calcular({ ...descontos, salario: meio / 100 }).liquido >= liquido) alto = meio;
    else baixo = meio;
  }
  return alto / 100;
}
