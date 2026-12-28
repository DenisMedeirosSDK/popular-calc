/* Décimo terceiro do empregado com carteira assinada.
   INSS e imposto usam só o valor do décimo terceiro, separado do salário, e saem todos da segunda parcela. */
import { calcular as descontar, centavos } from './salario.js';

/** salario: o de dezembro; variaveis: média mensal; meses: de 1 a 12;
    primeira: valor já recebido na primeira parcela, ou null para usar metade. */
export function calcular({ salario, variaveis = 0, meses = 12, dependentes = 0, pensao = 0, primeira = null }) {
  const bruto = centavos(((salario + variaveis) * meses) / 12);
  const r = descontar({ salario: bruto, dependentes, pensao });
  const adiantado = primeira ?? centavos(bruto / 2);
  return { ...r, bruto, primeira: adiantado, segunda: centavos(r.liquido - adiantado) };
}
