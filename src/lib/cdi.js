/* Investimentos que rendem um percentual do CDI, já com imposto, e poupança. Taxas em fração; prazos em meses.
   O percentual é aplicado à taxa de cada dia útil: 110% do CDI não é o mesmo que a taxa anual vezes 1,1. */
import { anualParaMensal } from './taxas.js';

const DIAS_UTEIS_ANO = 252, DIAS_UTEIS_MES = 21;
/** Imposto sobre o rendimento de CDB (Lei 11.033/2004, art. 1º), pelo número de dias corridos. */
export const FAIXAS_IR = [{ ate: 180, taxa: 0.225 }, { ate: 360, taxa: 0.2 }, { ate: 720, taxa: 0.175 }, { ate: Infinity, taxa: 0.15 }];
/** LCI e LCA emitidas a partir de 1º de janeiro de 2027 (Lei 15.588/2026, arts. 36 a 38). Antes, isentas. */
export const IR_LETRAS = 0.05;

export const cdiDiario = (cdi) => Math.expm1(Math.log1p(cdi) / DIAS_UTEIS_ANO);
export const taxaMensal = (cdi, percentual) => Math.expm1(DIAS_UTEIS_MES * Math.log1p(cdiDiario(cdi) * percentual));
export const diasCorridos = (meses) => Math.round((meses * 365) / 12);
export const irCdb = (meses) => FAIXAS_IR.find((f) => diasCorridos(meses) <= f.ate).taxa;

const SELIC_BAIXA = 0.085;
/** Poupança: TR mais 0,5% ao mês, ou mais 70% da Selic quando a meta é de até 8,5% ao ano. */
export function poupancaMensal(selic, tr) {
  const juros = selic > SELIC_BAIXA ? 0.005 : anualParaMensal(selic * 0.7);
  return (1 + tr) * (1 + juros) - 1;
}

/** Evolução mês a mês, com aportes no fim de cada mês. Cada depósito paga imposto pela idade dele.
    imposto e impostoInicial: função da idade em meses; o depósito inicial pode ter regra própria.
    Devolve listas com o valor caso o resgate fosse naquele mês. */
export function evoluir({ inicial, aporte, meses, taxa, imposto = () => 0, impostoInicial = imposto }) {
  const investido = [], bruto = [], liquido = [];
  let somaBruta = 0, somaLiquida = 0; // de um aporte de R$ 1 em cada mês passado
  for (let m = 0; m <= meses; m++) {
    const ganho = Math.expm1(m * Math.log1p(taxa));
    investido.push(inicial + aporte * m);
    bruto.push(inicial * (1 + ganho) + aporte * somaBruta);
    liquido.push(inicial * (1 + ganho * (1 - impostoInicial(m))) + aporte * somaLiquida);
    somaBruta += 1 + ganho;
    somaLiquida += 1 + ganho * (1 - imposto(m));
  }
  return { investido, bruto, liquido };
}

/** TR zerada com a Selic baixa, como de 2017 a 2021: a TR de hoje não valeria nesse cenário.
    letrasAntigas: o depósito inicial foi em LCI ou LCA emitida até 31/12/2026 e segue isento; os aportes, não. */
export function simular({ inicial, aporte, meses, cdi, selic, tr, cdb, lci, letrasAntigas = false }) {
  const base = { inicial, aporte, meses }, letras = () => IR_LETRAS;
  return {
    cdb: evoluir({ ...base, taxa: taxaMensal(cdi, cdb), imposto: irCdb }),
    lci: evoluir({ ...base, taxa: taxaMensal(cdi, lci), imposto: letras, impostoInicial: letrasAntigas ? () => 0 : letras }),
    poupanca: evoluir({ ...base, taxa: poupancaMensal(selic, selic > SELIC_BAIXA ? tr : 0) }),
  };
}

/** Percentual do CDI que um CDB precisa pagar para empatar com o líquido da LCI ou LCA, com um depósito só. */
export function cdbEquivalente({ cdi, lci, meses, isenta = false }) {
  const ganho = Math.expm1(meses * Math.log1p(taxaMensal(cdi, lci))) * (1 - (isenta ? 0 : IR_LETRAS)) / (1 - irCdb(meses));
  const mensal = Math.expm1(Math.log1p(ganho) / meses);
  return Math.expm1(Math.log1p(mensal) / DIAS_UTEIS_MES) / cdiDiario(cdi);
}

/** O mesmo empate para uma simulação com aportes, por busca. Recebe os dados de simular(). */
export function cdbQueEmpata(dados) {
  const { inicial, aporte, meses, cdi } = dados, alvo = simular(dados).lci.liquido[meses];
  let menor = 0, maior = 2 * dados.lci;
  for (let k = 0; k < 50; k++) {
    const meio = (menor + maior) / 2;
    const { liquido } = evoluir({ inicial, aporte, meses, taxa: taxaMensal(cdi, meio), imposto: irCdb });
    if (liquido[meses] < alvo) menor = meio; else maior = meio;
  }
  return maior;
}
