/* Peças de tela comuns às calculadoras de trabalho: passo a passo do INSS e do imposto, e aviso de tabela antiga. */
import { TABELAS } from '../data/tabelas-trabalho.js';
import { centavos } from './salario.js';
import { moeda, porcento } from './formato.js';
import { $, tabela } from './tela.js';

export const TETO_INSS = TABELAS.inss.faixas.at(-1).ate;

/** Preenche #tabela-inss e #tabela-irrf. tributavel: valor sujeito ao imposto, quando é diferente do sujeito ao INSS. */
export function desenharPassos({ salario, tributavel = salario, inss, irrf }, nome = 'Salário bruto') {
  tabela($('tabela-inss'), ['Faixa', 'INSS', 'Alíquota', 'Parte do valor'], [
    ...inss.faixas.map((f) => [`Até ${moeda(f.ate)}`, moeda(centavos(f.valor)), porcento(f.aliquota), moeda(f.parte)]),
    ['Total', moeda(inss.valor), porcento(salario ? inss.valor / salario : 0, 1), moeda(Math.min(salario, TETO_INSS))],
  ], 1);
  tabela($('tabela-irrf'), ['Etapa', 'Valor'], [
    [nome, moeda(tributavel)],
    [irrf.simplificado ? `Desconto simplificado (maior que os ${moeda(irrf.legais)} de deduções)` : 'Deduções: INSS, dependentes e pensão', moeda(-irrf.deducao)],
    ['Base de cálculo', moeda(irrf.base)],
    [irrf.aliquota ? `Imposto pela tabela: ${porcento(irrf.aliquota)} menos ${moeda(irrf.deduzir)}` : 'Imposto pela tabela: faixa isenta', moeda(irrf.tabela)],
    ['Redução da Lei nº 15.270', moeda(irrf.reducao ? -irrf.reducao : 0)],
    ['Imposto a pagar', moeda(irrf.valor)],
  ], 1);
}

/** Mostra #aviso-ano quando o ano da conta não é o das tabelas do site. */
export function avisarAno(atual = new Date().getFullYear()) {
  $('aviso-ano').textContent = `Atenção: a conta usa as tabelas de ${TABELAS.ano}. Os valores de ${atual} podem ser diferentes.`;
  $('aviso-ano').hidden = atual === TABELAS.ano;
}
