/* Tela da calculadora de décimo terceiro. */
import * as D from '../lib/decimo.js';
import * as F from '../lib/formato.js';
import { criarGrafico } from '../lib/graficos.js';
import { criarFormulario, MAX_REAIS, ERRO_REAIS } from '../lib/formulario.js';
import { desenharPassos, avisarAno } from '../lib/passos-salario.js';
import { $, tabela, frases, marcarDesatualizado } from '../lib/tela.js';

const estado = { salario: 4000, meses: '12', variaveis: 0, dependentes: 0, pensao: 0, primeira: null };
const grafico = criarGrafico($('grafico-meses'));
const form = criarFormulario(estado, calcular, { escolhas: { meses: Array.from({ length: 12 }, (_, i) => String(12 - i)) } });
const reais = { max: MAX_REAIS, erroMax: ERRO_REAIS, moeda: true };

const decimo = (mudancas) => D.calcular({ ...estado, meses: Number(estado.meses), ...mudancas });

form.campo('salario', { ...reais, chave: 's', erroZero: 'Informe o salário bruto.', reler: ['pensao', 'primeira'] });
form.campo('variaveis', { ...reais, chave: 'va', omitir: 0, reler: ['pensao', 'primeira'] });
form.campo('dependentes', {
  chave: 'd', omitir: 0, max: 30, erroMax: 'Use até 30 dependentes.',
  validar: (v) => (Number.isInteger(v) ? '' : 'Use um número inteiro.'), reler: ['pensao', 'primeira'],
});
form.campo('pensao', {
  ...reais, chave: 'pa', omitir: 0, reler: ['primeira'],
  validar: (v) => (decimo({ pensao: v, primeira: estado.primeira === null ? null : 0 }).segunda < 0 ? 'Este valor não cabe na segunda parcela.' : ''),
});
form.campo('primeira', {
  ...reais, chave: 'pp', opcional: true,
  validar: (v) => (v !== null && decimo({ primeira: v }).segunda < 0 ? `Passa do total líquido, de ${F.moeda(decimo().liquido)}.` : ''),
});

const nomeMeses = (m) => F.prazo(m).replace('1 ano', '12 meses');

function calcular() {
  const invalido = form.temErro();
  marcarDesatualizado(invalido);
  if (invalido) return;

  const r = decimo(), meses = Number(estado.meses);
  $('principal').textContent = F.moeda(r.liquido);
  $('frase').textContent = `De ${F.moeda(r.bruto)}${meses < 12 ? `, por ${nomeMeses(meses)} de trabalho` : ''}, saem ${F.moeda(r.descontos)} em descontos.`;
  $('primeira-valor').textContent = F.moeda(r.primeira);
  $('segunda-valor').textContent = F.moeda(r.segunda);

  tabela($('tabela-parcelas'), ['', 'Valor'], [
    [meses < 12 ? `Décimo terceiro bruto, ${meses}/12` : 'Décimo terceiro bruto', r.bruto],
    ['Primeira parcela, sem descontos', -r.primeira],
    ['INSS', -r.inss.valor], ['Imposto de renda', -r.irrf.valor],
    ...(r.pensao ? [['Pensão alimentícia', -r.pensao]] : []),
    ['Segunda parcela', r.segunda],
  ].map(([nome, v]) => [nome, F.moeda(v || 0)]), 1);

  desenharFrases(r);
  desenharMeses(meses);
  desenharPassos(r, 'Décimo terceiro bruto');
  form.salvarEndereco();
}

function desenharFrases({ irrf, descontos, fgts }) {
  const itens = [];
  if (descontos > 0) itens.push([`Os ${F.moeda(descontos)} de descontos saem só da segunda parcela`, ', calculados sobre o valor total.']);
  if (irrf.valor === 0) itens.push(['Não há imposto de renda neste valor', irrf.reducao ? `: a redução zera os ${F.moeda(irrf.reducao)} que a tabela cobraria.` : ', porque a base de cálculo está na faixa isenta.']);
  else if (irrf.reducao) itens.push([`A redução tira ${F.moeda(irrf.reducao)} do imposto`, ' do seu décimo terceiro.']);
  itens.push([`A empresa também deposita ${F.moeda(fgts)} de FGTS`, ' sobre o décimo terceiro. Esse valor não é descontado de você.']);
  frases($('frases'), itens);
}

function desenharMeses(atual) {
  // Sem pensão: ela é um valor fixo, que não acompanha os meses.
  const opcoes = Array.from({ length: 12 }, (_, i) => decimo({ meses: i + 1, pensao: 0, primeira: null }));
  tabela($('tabela-meses'), ['Meses', 'Líquido', 'Bruto', 'Descontos'],
    opcoes.map((o, i) => [`${i + 1}${i + 1 === atual ? ' (seu)' : ''}`, F.moeda(o.liquido), F.moeda(o.bruto), F.moeda(o.descontos)]), 1);
  $('nota-pensao').hidden = !estado.pensao;
  const com = (campo) => [0, ...opcoes.map((o) => o[campo])];
  grafico({
    rotulo: `Décimo terceiro por meses trabalhados: com 12 meses, ${F.moeda(opcoes[11].bruto)} brutos e ${F.moeda(opcoes[11].liquido)} líquidos. Use as setas para percorrer os meses.`,
    formatoY: F.moeda, formatoYCurto: F.moedaCurta, tituloX: (i) => (i ? nomeMeses(i) : 'Nenhum mês'),
    eixoX: (_, cabem) => {
      const passo = [1, 2, 3, 4, 6].find((p) => 12 / p < cabem) ?? 12, t = [];
      for (let i = 0; i <= 12; i += passo) t.push({ i, texto: i ? nomeMeses(i) : '0' });
      return t;
    },
    series: [
      { nome: 'Bruto', classe: 's-neutra', valores: com('bruto') },
      { nome: 'Líquido', classe: 's-destaque', valores: com('liquido') },
    ],
    marco: atual < 12 ? { i: atual, nome: `Seus ${nomeMeses(atual)}`.replace('Seus 1 mês', 'Seu 1 mês'), nomeCurto: nomeMeses(atual) } : null,
  });
}

avisarAno();
form.iniciar();
