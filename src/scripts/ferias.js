/* Tela da calculadora de férias. */
import * as V from '../lib/ferias.js';
import * as F from '../lib/formato.js';
import { centavos } from '../lib/salario.js';
import { criarGrafico } from '../lib/graficos.js';
import { criarFormulario, MAX_REAIS, ERRO_REAIS } from '../lib/formulario.js';
import { desenharPassos, avisarAno } from '../lib/passos-salario.js';
import { $, tabela, frases, marcarDesatualizado } from '../lib/tela.js';

const MIN_DIAS = 5;
const estado = { salario: 3000, variaveis: 0, direito: '30', vender: 'nao', dias: null, decimo: 'nao', dependentes: 0, pensao: 0 };
const grafico = criarGrafico($('grafico-dias'));
const form = criarFormulario(estado, calcular, {
  escolhas: { direito: ['30', '24', '18', '12'], vender: ['nao', 'sim'], decimo: ['nao', 'sim'] },
});
const reais = { max: MAX_REAIS, erroMax: ERRO_REAIS, moeda: true };

const ferias = (mudancas) => V.calcular({
  ...estado, direito: Number(estado.direito), vender: estado.vender === 'sim', adiantar13: estado.decimo === 'sim', ...mudancas,
});

form.campo('salario', { ...reais, chave: 's', erroZero: 'Informe o salário bruto.', reler: ['pensao'] });
form.campo('variaveis', { ...reais, chave: 'va', omitir: 0, reler: ['pensao'] });
form.campo('dias', {
  chave: 'di', opcional: true, max: 30, erroMax: 'Use até 30 dias.', reler: ['pensao'],
  validar: (v) => {
    if (v === null) return '';
    const { restantes } = ferias({ dias: null });
    if (!Number.isInteger(v)) return 'Use um número inteiro de dias.';
    if (v < MIN_DIAS) return `Cada período tem pelo menos ${MIN_DIAS} dias.`;
    return v > restantes ? `Você tem ${restantes} dias de descanso${estado.vender === 'sim' ? ' depois da venda' : ''}.` : '';
  },
});
form.campo('dependentes', {
  chave: 'd', omitir: 0, max: 30, erroMax: 'Use até 30 dependentes.',
  validar: (v) => (Number.isInteger(v) ? '' : 'Use um número inteiro.'), reler: ['pensao'],
});
form.campo('pensao', {
  ...reais, chave: 'pa', omitir: 0,
  validar: (v) => (ferias({ pensao: v }).liquido < 0 ? 'Os descontos passam do valor das férias.' : ''),
});

function calcular() {
  $('rotulo-vender').textContent = `Vender ${Number(estado.direito) / 3} dias das férias?`;
  const invalido = form.temErro();
  marcarDesatualizado(invalido);
  if (invalido) return;

  const r = ferias();
  $('principal').textContent = F.moeda(r.total);
  $('frase').textContent = `Por ${r.descanso} dias de descanso${r.vendidos ? ` e ${r.vendidos} dias vendidos` : ''}, já com ${F.moeda(r.descontos)} de descontos.`;

  tabela($('tabela-recibo'), ['', 'Valor'], [
    [`Férias, ${r.descanso} dias`, r.ferias], ['Um terço das férias', r.terco],
    ...(r.vendidos ? [[`Venda de ${r.vendidos} dias`, r.abono], ['Um terço da venda', r.tercoAbono]] : []),
    ...(r.decimo ? [['Primeira parcela do décimo terceiro', r.decimo]] : []),
    ['INSS', -r.inss.valor], ['Imposto de renda', -r.irrf.valor],
    ...(r.pensao ? [['Pensão alimentícia', -r.pensao]] : []),
    ['Total a receber', r.total],
  ].map(([nome, v]) => [nome, F.moeda(v || 0)]), 1);

  desenharFrases(r);
  desenharVenda();
  desenharDias(r);
  desenharPassos(r, r.vendidos ? 'Férias e os dois terços' : 'Férias com um terço');
  form.salvarEndereco();
}

function desenharFrases(r) {
  const itens = [], sobra = r.restantes - r.descanso;
  if (sobra) itens.push([`Ainda restam ${sobra} dias de descanso`, ' para tirar em outro período, com outro recibo.']);
  itens.push([`${F.moeda(r.ferias)} são o seu salário adiantado`, ': no mês seguinte, você recebe só pelos dias trabalhados.']);
  if (r.irrf.valor === 0) itens.push(['Não há imposto de renda neste recibo', r.irrf.reducao ? `: a redução zera os ${F.moeda(r.irrf.reducao)} que a tabela cobraria.` : ', porque a base de cálculo está na faixa isenta.']);
  else if (r.irrf.reducao) itens.push([`A redução tira ${F.moeda(r.irrf.reducao)} do imposto`, ' das suas férias.']);
  if (r.decimo) itens.push(['O décimo terceiro adiantado não tem desconto agora', ': o INSS e o imposto dele saem da segunda parcela, em dezembro.']);
  frases($('frases'), itens);
}

function desenharVenda() {
  const sem = ferias({ vender: false, dias: null, adiantar13: false, pensao: 0 }), com = ferias({ vender: true, dias: null, adiantar13: false, pensao: 0 });
  const trabalhados = centavos(((estado.salario + estado.variaveis) * com.vendidos) / 30), menos = centavos(sem.descontos - com.descontos);
  tabela($('tabela-venda'), ['', 'Sem vender', `Vendendo ${com.vendidos} dias`], [
    ['Dias de descanso', String(sem.descanso), String(com.descanso)],
    ['Recibo de férias, bruto', F.moeda(sem.bruto), F.moeda(com.bruto)],
    ['Descontos no recibo', F.moeda(-sem.descontos || 0), F.moeda(-com.descontos || 0)],
    ['Recibo de férias, líquido', F.moeda(sem.liquido), F.moeda(com.liquido)],
    ['Salário bruto dos dias trabalhados a mais', '–', F.moeda(trabalhados)],
  ], 2);
  frases($('frase-venda'), [
    [`Vender ${com.vendidos} dias rende ${F.moeda(trabalhados)} de salário`, `, antes dos descontos, porque você trabalha nesses dias.`],
    ...(menos > 0 ? [[`O recibo tem ${F.moeda(menos)} a menos de descontos`, ', porque a venda não paga INSS e o valor dos dias não paga imposto.']] : []),
  ]);
  $('titulo-venda').textContent = `Tirando todos os dias de uma vez${estado.pensao ? ', sem a pensão' : ''}`;
}

function desenharDias(r) {
  const direito = Number(estado.direito);
  const pontos = Array.from({ length: direito + 1 }, (_, dias) => ferias({ dias, vender: false, adiantar13: false, pensao: 0 }));
  grafico({
    rotulo: `Férias por dias de descanso: com ${direito} dias, ${F.moeda(pontos[direito].bruto)} brutos e ${F.moeda(pontos[direito].liquido)} líquidos. Use as setas para percorrer os dias.`,
    formatoY: F.moeda, formatoYCurto: F.moedaCurta, tituloX: (i) => (i === 1 ? '1 dia' : `${i} dias`),
    eixoX: (_, cabem) => {
      const passo = [5, 6, 10, 15].find((p) => direito % p === 0 && direito / p < cabem) ?? direito, t = [];
      for (let i = 0; i <= direito; i += passo) t.push({ i, texto: i ? `${i} dias` : '0' });
      return t;
    },
    series: [
      { nome: 'Bruto', classe: 's-neutra', valores: pontos.map((p) => p.bruto) },
      { nome: 'Líquido', classe: 's-destaque', valores: pontos.map((p) => p.liquido) },
    ],
    marco: r.descanso < direito ? { i: r.descanso, nome: `Seus ${r.descanso} dias`, nomeCurto: `${r.descanso} dias` } : null,
  });
  const linhas = [...new Set([5, 10, 14, 15, 20, direito, r.descanso])].filter((d) => d <= direito).sort((a, b) => a - b);
  tabela($('tabela-dias'), ['Dias', 'Líquido', 'Bruto', 'Descontos'],
    linhas.map((d) => [`${d}${d === r.descanso ? ' (seu)' : ''}`, F.moeda(pontos[d].liquido), F.moeda(pontos[d].bruto), F.moeda(pontos[d].descontos)]), 1);
}

avisarAno();
form.iniciar();
