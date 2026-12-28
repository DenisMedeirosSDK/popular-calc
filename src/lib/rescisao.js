/* Rescisão do empregado com carteira assinada, contrato por prazo indeterminado ou no fim do contrato de experiência.
   Datas em texto "AAAA-MM-DD"; as contas usam dias em UTC, sem fuso. As regras por tipo ficam em TIPOS. */
import { TABELAS } from '../data/tabelas-trabalho.js';
import { inss, irrf, centavos } from './salario.js';

/** aviso: parte do aviso que a empresa paga quando a pessoa não trabalha nele; multa: sobre os depósitos do FGTS;
    saque: parte do FGTS liberada; proporcionais: décimo terceiro e férias proporcionais. */
export const TIPOS = {
  semjusta: { nome: 'Demissão sem justa causa', curto: 'Sem justa causa', aviso: 1, multa: 0.4, saque: 1, proporcionais: true },
  pedido: { nome: 'Pedido de demissão', curto: 'Pedido', aviso: 0, multa: 0, saque: 0, proporcionais: true },
  acordo: { nome: 'Acordo com a empresa', curto: 'Acordo', aviso: 0.5, multa: 0.2, saque: 0.8, proporcionais: true },
  justa: { nome: 'Demissão por justa causa', curto: 'Justa causa', aviso: 0, multa: 0, saque: 0, proporcionais: false },
  termo: { nome: 'Fim do contrato de experiência', curto: 'Experiência', aviso: 0, multa: 0, saque: 1, proporcionais: true },
};

/* ---------- Datas ---------- */

const DIA = 86400000;
const partes = (iso) => iso.split('-').map(Number);
const deIso = (iso) => { const [a, m, d] = partes(iso); return Date.UTC(a, m - 1, d); };
const paraIso = (t) => new Date(t).toISOString().slice(0, 10);
export const somarDias = (iso, n) => paraIso(deIso(iso) + n * DIA);
const diasNoMes = (ano, mes) => new Date(Date.UTC(ano, mes, 0)).getUTCDate();

/** Mesmo dia, n meses depois; se o mês for curto, usa o último dia. */
export function somarMeses(iso, n) {
  const [a, m, d] = partes(iso), total = a * 12 + m - 1 + n, ano = Math.floor(total / 12), mes = (total % 12) + 1;
  return paraIso(Date.UTC(ano, mes - 1, Math.min(d, diasNoMes(ano, mes))));
}

/** Meses completos entre o início e o fim, com os dois dias incluídos, e os dias que sobram. */
export function mesesEntre(inicio, fim) {
  const depois = somarDias(fim, 1);
  let n = 0;
  while (somarMeses(inicio, n + 1) <= depois) n++;
  return { meses: n, dias: Math.round((deIso(depois) - deIso(somarMeses(inicio, n))) / DIA) };
}

/** Meses do calendário com 15 dias ou mais de contrato, do começo do ano até o fim. */
export function avosDecimo(admissao, ano, fim) {
  let avos = 0;
  const [af, mf] = partes(fim);
  for (let a = ano, m = 1; a < af || (a === af && m <= mf); m === 12 ? (a++, m = 1) : m++) {
    const de = Math.max(Date.UTC(a, m - 1, 1), deIso(admissao)), ate = Math.min(Date.UTC(a, m - 1, diasNoMes(a, m)), deIso(fim));
    if ((ate - de) / DIA + 1 >= 15) avos++;
  }
  return avos;
}

/** Tempo de casa e contagens que não dependem do dinheiro. */
export function contagem({ tipo, admissao, saida, aviso = 'indenizado' }) {
  const anos = Math.floor(mesesEntre(admissao, saida).meses / 12);
  const diasAviso = TIPOS[tipo].aviso ? Math.min(90, 30 + 3 * anos) : 0;
  const indenizado = diasAviso > 0 && aviso === 'indenizado';
  const fim = indenizado ? somarDias(saida, diasAviso) : saida; // o aviso indenizado conta como tempo de casa
  const [ano] = partes(saida);
  const desde = mesesEntre(somarMeses(admissao, anos * 12), fim);
  return {
    anos, diasAviso, indenizado, fim,
    avosFerias: TIPOS[tipo].proporcionais ? desde.meses + (desde.dias >= 15 ? 1 : 0) : 0,
    avosDecimo: TIPOS[tipo].proporcionais ? avosDecimo(admissao, ano, fim) : 0,
    avosTrabalhados: TIPOS[tipo].proporcionais ? avosDecimo(admissao, ano, saida) : 0,
  };
}

/** Dias de salário no mês da saída. O mês inteiro vale 30, com qualquer número de dias. */
export function diasDeSaldo(admissao, saida) {
  const [a, m, d] = partes(saida), [aa, ma, da] = partes(admissao);
  const primeiro = a === aa && m === ma ? da : 1;
  return primeiro === 1 && d === diasNoMes(a, m) ? 30 : Math.min(30, d - primeiro + 1);
}

/** Estimativa do FGTS já depositado, sem juros: 8% do salário atual nos meses anteriores e nos décimos terceiros pagos. */
export function estimarFgts({ remuneracao, admissao, saida, decimoRecebido = 0 }) {
  const [ano, mes] = partes(saida), [ai, mi, di] = partes(admissao);
  const inicioDoMes = `${saida.slice(0, 8)}01`;
  const meses = admissao >= inicioDoMes ? 0 : (ano - ai) * 12 + mes - mi - (di - 1) / 30;
  let decimos = 0;
  for (let a = ai; a < ano; a++) decimos += avosDecimo(admissao, a, `${a}-12-31`) / 12;
  return centavos((remuneracao * (Math.max(0, meses) + decimos) + decimoRecebido) * TABELAS.fgts);
}

/* ---------- Valores ---------- */

/** vencidas: períodos completos de férias não tiradas; só o mais recente é simples, os anteriores são em dobro.
    fgts: saldo dos depósitos, ou null para estimar; avisoPedido: 'naocumprido' desconta 30 dias no pedido de demissão. */
export function calcular(e) {
  const { tipo, salario, variaveis = 0, admissao, saida, vencidas = 0, decimoRecebido = 0, avisoPedido = 'cumprido',
    dependentes = 0, outros = 0, fgts = null, aniversario = false } = e;
  const regra = TIPOS[tipo], c = contagem(e), remuneracao = salario + variaveis;
  const comTerco = (v) => centavos(v + centavos(v / 3));

  const dias = diasDeSaldo(admissao, saida), saldo = centavos((salario * dias) / 30);
  const aviso = c.indenizado ? centavos((remuneracao * c.diasAviso * regra.aviso) / 30) : 0;
  const decimo = centavos((remuneracao * c.avosDecimo) / 12);
  const feriasVencidas = vencidas ? comTerco(remuneracao) : 0;
  const feriasDobro = vencidas > 1 ? centavos(comTerco(remuneracao) * 2 * (vencidas - 1)) : 0;
  const feriasProporcionais = comTerco(centavos((remuneracao * c.avosFerias) / 12));
  const verbas = centavos(saldo + aviso + decimo + feriasVencidas + feriasDobro + feriasProporcionais);

  // Só o saldo de salário e o décimo terceiro têm INSS e imposto, cada um calculado em separado.
  const tributos = (valor) => { const i = inss(valor); return { inss: i.valor, irrf: irrf({ salario: valor, inss: i.valor, dependentes }).valor }; };
  const doSaldo = tributos(saldo), doDecimo = tributos(decimo);
  const descontoAviso = tipo === 'pedido' && avisoPedido === 'naocumprido' ? salario : 0;
  const descontos = centavos(doSaldo.inss + doSaldo.irrf + doDecimo.inss + doDecimo.irrf + descontoAviso + decimoRecebido + outros);
  const empresa = centavos(verbas - descontos);

  // FGTS: o aviso indenizado gera depósito, mas não entra na multa (Tema 255 do TST).
  const depositado = fgts ?? estimarFgts({ remuneracao, admissao, saida, decimoRecebido });
  const faltaDecimo = (avos) => Math.max(0, (remuneracao * avos) / 12 - decimoRecebido);
  const depositoFinal = centavos((saldo + aviso + faltaDecimo(c.avosDecimo)) * TABELAS.fgts);
  const baseMulta = centavos(depositado + (saldo + faltaDecimo(c.avosTrabalhados)) * TABELAS.fgts);
  const multa = centavos(baseMulta * regra.multa), contaFgts = centavos(depositado + depositoFinal);
  const saque = centavos((aniversario ? 0 : contaFgts * regra.saque) + multa);

  return {
    ...c, dias, saldo, aviso, decimo, feriasVencidas, feriasDobro, feriasProporcionais, verbas,
    doSaldo, doDecimo, descontoAviso, decimoRecebido, outros, descontos, empresa, receber: Math.max(0, empresa),
    depositado, depositoFinal, baseMulta, multa, contaFgts, saque, total: centavos(Math.max(0, empresa) + saque),
  };
}
