/* Férias do empregado com carteira assinada, com um terço e venda de dias (abono pecuniário).
   INSS e FGTS: férias e o terço delas. Imposto: também o terço dos dias vendidos (Solução de Consulta Cosit 209/2021).
   O valor dos dias vendidos não tem desconto nenhum. O imposto é calculado separado do salário do mês. */
import { TABELAS } from '../data/tabelas-trabalho.js';
import { inss, irrf, centavos } from './salario.js';

/** direito: 30, 24, 18 ou 12 dias, conforme as faltas; vender: true para vender um terço deles;
    dias: descanso neste período, ou null para todos os que restam; adiantar13: recebe junto metade do décimo terceiro. */
export function calcular({ salario, variaveis = 0, direito = 30, vender = false, dias = null, dependentes = 0, pensao = 0, adiantar13 = false }) {
  const remuneracao = salario + variaveis, vendidos = vender ? direito / 3 : 0, restantes = direito - vendidos;
  const descanso = dias ?? restantes;
  const ferias = centavos((remuneracao * descanso) / 30), terco = centavos(ferias / 3);
  const abono = centavos((remuneracao * vendidos) / 30), tercoAbono = centavos(abono / 3);
  const base = centavos(ferias + terco), tributavel = centavos(base + tercoAbono);
  const i = inss(base), ir = irrf({ salario: tributavel, inss: i.valor, dependentes, pensao });
  const bruto = centavos(tributavel + abono), descontos = centavos(i.valor + ir.valor + pensao);
  const decimo = adiantar13 ? centavos(remuneracao / 2) : 0;
  return {
    restantes, descanso, vendidos, ferias, terco, abono, tercoAbono, salario: base, tributavel, inss: i, irrf: ir, pensao,
    bruto, descontos, liquido: centavos(bruto - descontos), decimo, total: centavos(bruto - descontos + decimo),
    fgts: centavos(base * TABELAS.fgts),
  };
}
