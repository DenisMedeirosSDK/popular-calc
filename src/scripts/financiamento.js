/* Tela da calculadora de financiamento: compara SAC e Price. */
import * as C from '../lib/financiamento.js';
import * as F from '../lib/formato.js';
import { criarGrafico } from '../lib/graficos.js';
import { criarFormulario, MAX_REAIS, ERRO_REAIS } from '../lib/formulario.js';
import { $, tabela, frases, eixoTempo, graficoMensal, baixarCsv, marcarDesatualizado, aoEscolher } from '../lib/tela.js';

const SISTEMAS = { sac: { nome: 'SAC', classe: 's-destaque' }, price: { nome: 'Price', classe: 's-azul' } };
const estado = {
  valor: 300000, entrada: 60000, extra: 300,
  fonte: 'taxaAno', taxa: 10.5, prazo: 30, unidade: 'a',
  sistemaExtra: 'sac', sistemaTabela: 'sac', grupo: 'a',
};
let atual = null; // última simulação válida

const graficoParcelas = criarGrafico($('grafico-parcelas'));
const graficoSaldo = criarGrafico($('grafico-saldo'));
const graficoExtra = criarGrafico($('grafico-extra'));

const form = criarFormulario(estado, calcular, { minMeses: 2 });
const reais = { max: MAX_REAIS, erroMax: ERRO_REAIS, moeda: true };
form.campo('valor', { ...reais, chave: 'v', erroZero: 'Informe o valor do bem.', reler: ['entrada'] });
form.campo('entrada', {
  ...reais, chave: 'e',
  validar: (v) => (v >= estado.valor ? 'A entrada precisa ser menor que o valor do bem.' : ''),
});
form.campo('extra', { ...reais, chave: 'x' });

/** Série que começa hoje, com a dívida cheia, e fica em zero depois da quitação. */
const saldos = (linhas, valor, n) => Array.from({ length: n + 1 }, (_, m) => (m ? linhas[m - 1]?.saldo ?? 0 : valor));

/** Eixo das parcelas: o ponto 0 é a 1ª parcela, paga no mês 1. */
const eixoParcelas = (ultimo, cabem) =>
  eixoTempo(ultimo + 1, cabem).filter((t) => t.i !== 1).map((t) => (t.i ? { ...t, i: t.i - 1 } : { i: 0, texto: '1ª' }));

function calcular() {
  $('entrada-20').disabled = form.temErro('valor');
  const invalido = form.temErro();
  marcarDesatualizado(invalido);
  if (invalido) return;

  const n = form.meses(), valor = estado.valor - estado.entrada;
  const base = { valor, taxaMensal: form.taxaMensal(), meses: n };
  atual = { n, valor };
  for (const sistema of Object.keys(SISTEMAS)) {
    const linhas = C.simular({ ...base, sistema }), comExtra = C.simular({ ...base, sistema, extra: estado.extra });
    atual[sistema] = { linhas, comExtra, resumo: C.resumir(linhas), resumoExtra: C.resumir(comExtra) };
  }
  const { sac, price } = atual;

  $('rotulo-resultado').textContent = `${F.moeda(valor)} financiados em ${F.prazo(n)}`;
  $('sac-primeira').textContent = F.moeda(sac.resumo.primeira);
  $('price-primeira').textContent = F.moeda(price.resumo.primeira);
  tabela($('tabela-resumo'), ['', 'SAC', 'Price'], [
    ['Última parcela', 'ultima'], ['Total em juros', 'juros'], ['Total das parcelas', 'total'],
  ].map(([nome, k]) => [nome, F.moeda(sac.resumo[k]), F.moeda(price.resumo[k])]));
  desenharFrases();

  graficoParcelas({
    ...graficoMensal, eixoX: eixoParcelas, tituloX: (i) => `${i + 1}ª parcela`,
    rotulo: `Valor das parcelas. SAC: de ${F.moeda(sac.resumo.primeira)} a ${F.moeda(sac.resumo.ultima)}. Price: ${F.moeda(price.resumo.primeira)} em todas. Use as setas para percorrer as parcelas.`,
    series: Object.entries(SISTEMAS).map(([k, s]) => ({ ...s, valores: atual[k].linhas.map((l) => l.parcela) })),
  });
  const metade = Math.floor(n / 2);
  graficoSaldo({
    ...graficoMensal,
    rotulo: `Saldo devedor. Após ${F.prazo(metade)}, faltam ${F.moeda(sac.linhas[metade - 1].saldo)} no SAC e ${F.moeda(price.linhas[metade - 1].saldo)} na Price. Use as setas para percorrer os meses.`,
    series: Object.entries(SISTEMAS).map(([k, s]) => ({ ...s, valores: saldos(atual[k].linhas, valor, n) })),
  });
  frases($('frase-saldo'), [[`Na metade do prazo (${F.prazo(metade)})`,
    `, você ainda deve ${F.moeda(sac.linhas[metade - 1].saldo)} no SAC e ${F.moeda(price.linhas[metade - 1].saldo)} na Price.`]]);

  desenharExtra();
  desenharPeriodos();
  form.salvarEndereco();
}

function desenharFrases() {
  const { sac, price } = atual, itens = [];
  const economia = price.resumo.juros - sac.resumo.juros, mes = C.mesSacFicaMenor(sac.linhas, price.linhas);
  if (economia >= 0.005)
    itens.push([`O SAC cobra ${F.moeda(economia)} a menos em juros`,
      `, mas a primeira parcela é ${F.moeda(sac.resumo.primeira - price.resumo.primeira)} mais alta.`]);
  else itens.push(['Os dois sistemas ficam praticamente iguais', ' com esta taxa.']);
  if (mes) itens.push([`A partir da ${mes}ª parcela`, ', o SAC fica mais barato por mês que a Price.']);
  frases($('frases'), itens);
}

function desenharExtra() {
  const { n, valor } = atual, s = SISTEMAS[estado.sistemaExtra], d = atual[estado.sistemaExtra];
  graficoExtra({
    ...graficoMensal,
    rotulo: `Saldo devedor na ${s.nome}: quitação em ${F.prazo(d.resumo.meses)} sem extra e em ${F.prazo(d.resumoExtra.meses)} com extra. Use as setas para percorrer os meses.`,
    series: [
      { nome: 'Sem extra', classe: 's-neutra', valores: saldos(d.linhas, valor, n) },
      { nome: 'Com extra', classe: s.classe, valores: saldos(d.comExtra, valor, n) },
    ],
  });
  tabela($('tabela-extra'), ['Sistema', 'Juros economizados', 'Quita em', 'Tempo a menos', 'Total em juros'],
    Object.entries(SISTEMAS).map(([k, { nome }]) => {
      const { resumo, resumoExtra } = atual[k], menos = resumo.meses - resumoExtra.meses;
      return [nome, F.moeda(resumo.juros - resumoExtra.juros), F.prazo(resumoExtra.meses), menos ? F.prazo(menos) : '–', F.moeda(resumoExtra.juros)];
    }), 1);
}

/** Mesmas linhas para a tela e para o CSV, em números. */
function periodos() {
  const { linhas } = atual[estado.sistemaTabela];
  return (estado.grupo === 'a' ? C.porAno(linhas) : linhas).map((l) => [l.mes, l.parcela, l.juros, l.amortizacao, l.saldo]);
}
const colunas = () => ['Prazo', estado.grupo === 'a' ? 'Pago no ano' : 'Parcela', 'Juros', 'Amortização', 'Saldo devedor'];

function desenharPeriodos() {
  tabela($('tabela-periodos'), colunas(),
    periodos().map(([mes, ...v]) => [estado.grupo === 'a' ? F.prazo(mes) : 'Mês ' + mes, ...v.map(F.moeda)]), 1);
}

$('entrada-20').addEventListener('click', () => form.definir('entrada', estado.valor * 0.2));
aoEscolher('sistemaExtra', (v) => { estado.sistemaExtra = v; if (atual) desenharExtra(); });
aoEscolher('sistemaTabela', (v) => { estado.sistemaTabela = v; if (atual) desenharPeriodos(); });
aoEscolher('grupo', (v) => { estado.grupo = v; if (atual) desenharPeriodos(); });
$('baixar').addEventListener('click', () =>
  baixarCsv(`financiamento-${estado.sistemaTabela}.csv`, ['Mês', ...colunas().slice(1)], periodos()));

form.iniciar();
