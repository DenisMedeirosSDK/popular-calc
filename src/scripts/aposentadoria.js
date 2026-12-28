/* Tela da calculadora de aposentadoria. Todos os valores são em dinheiro de hoje. */
import * as A from '../lib/aposentadoria.js';
import { anualParaMensal } from '../lib/taxas.js';
import * as F from '../lib/formato.js';
import { criarGrafico } from '../lib/graficos.js';
import { criarFormulario, MAX_REAIS, ERRO_REAIS } from '../lib/formulario.js';
import { $, tabela, frases, graficoMensal, baixarCsv, marcarDesatualizado } from '../lib/tela.js';

const estado = {
  idade: 35, aposentar: 65, ate: 90,
  patrimonio: 30000, aporte: 800, renda: 5000, outras: 0,
  fonte: 'taxaAno', taxa: 10, inflacao: 4.5, variacao: 2,
};
let atual = null; // último plano válido

const grafico = criarGrafico($('grafico-patrimonio'));
const form = criarFormulario(estado, calcular);
const reais = { max: MAX_REAIS, erroMax: ERRO_REAIS, moeda: true };
const idade = (validar) => ({
  max: 120, erroMax: 'Use uma idade de até 120 anos.', erroZero: 'Informe a idade.',
  validar: (v) => (Number.isInteger(v) ? validar(v) : 'Use uma idade em anos completos.'),
});
form.campo('idade', { ...idade(() => ''), chave: 'id', reler: ['aposentar'] });
form.campo('aposentar', {
  ...idade((v) => (v < estado.idade ? 'Use uma idade igual ou maior que a sua.' : '')), chave: 'ap', reler: ['ate'],
});
form.campo('ate', { ...idade((v) => (v <= estado.aposentar ? 'Use uma idade maior que a da aposentadoria.' : '')), chave: 'at' });
form.campo('patrimonio', { ...reais, chave: 'vi' });
form.campo('aporte', { ...reais, chave: 'am' });
form.campo('renda', { ...reais, chave: 'r', erroZero: 'Informe a renda que você deseja.', reler: ['outras'] });
form.campo('outras', {
  ...reais, chave: 'or', omitir: 0, validar: (v) => (v >= estado.renda ? 'Esta renda já cobre o que você deseja.' : ''),
});
form.campo('inflacao', { chave: 'inf', taxa: true, max: 1000, erroMax: 'Use uma inflação de até 1.000% ao ano.' });
form.campo('variacao', {
  chave: 'var', omitir: 2, taxa: true, max: 100,
  erroMax: 'Use uma diferença de até 100 pontos.', erroZero: 'Use uma diferença maior que zero.',
});

/** Plano com o que está no formulário, mudando a idade de aposentadoria ou a taxa mensal. */
const planejar = ({ aposentar = estado.aposentar, taxaMensal = form.taxaMensal(), ...resto } = {}) => A.planejar({
  patrimonio: estado.patrimonio, aporte: estado.aporte, retirada: estado.renda - estado.outras,
  taxa: A.taxaReal(taxaMensal, estado.inflacao / 100),
  mesesJuntar: (aposentar - estado.idade) * 12, mesesUsar: (estado.ate - aposentar) * 12, ...resto,
});

const idadeNoMes = (mes) => F.prazo(estado.idade * 12 + mes);
const duracao = (r) => (r.duraAte === null ? `Depois dos ${estado.ate} anos` : idadeNoMes(r.duraAte));
const aporteTexto = (r) => (r.aporteNecessario === null ? '–' : F.moeda(r.aporteNecessario));

function eixoIdade(total, cabem) {
  const anos = total / 12, passo = [1, 2, 5, 10, 20].find((p) => anos / p <= cabem) || 40, t = [];
  for (let i = Math.ceil(estado.idade / passo) * passo; i <= estado.idade + anos; i += passo)
    t.push({ i: (i - estado.idade) * 12, texto: `${i} anos` });
  return t;
}

function calcular() {
  const invalido = form.temErro();
  marcarDesatualizado(invalido);
  if (invalido) return;

  const { aposentar, ate, renda, outras } = estado, r = atual = planejar();
  const juntar = (aposentar - estado.idade) * 12;

  $('rotulo-principal').textContent = `Com renda de ${F.moeda(renda)} por mês, o dinheiro dura até`;
  $('principal').textContent = r.duraAte === juntar ? 'Nem o primeiro mês' : duracao(r);
  $('rotulo-acumulado').textContent = `Patrimônio aos ${aposentar} anos`;
  $('acumulado').textContent = F.moeda(r.acumulado);
  $('rotulo-necessario').textContent = `Necessário para durar até os ${ate}`;
  $('necessario').textContent = F.moeda(r.necessario);
  desenharFrases(r, juntar);

  const minimo = r.aporteNecessario ? planejar({ aporte: r.aporteNecessario }) : null;
  const saldos = (p) => p.linhas.map((l) => l.saldo);
  grafico({
    ...graficoMensal, eixoX: eixoIdade, tituloX: (i) => 'Aos ' + idadeNoMes(i),
    rotulo: `Patrimônio dos ${estado.idade} aos ${ate} anos: chega a ${F.moeda(r.acumulado)} aos ${aposentar} e depois é usado. Use as setas para percorrer os meses.`,
    marco: juntar ? { i: juntar, nome: `Aposentadoria, ${aposentar} anos`, nomeCurto: `Aos ${aposentar} anos` } : null,
    series: [
      { nome: 'Seu plano', classe: 's-destaque', valores: saldos(r) },
      ...(minimo ? [{ nome: `Para durar até os ${ate}`, nomeCurto: 'Mínimo', classe: 's-neutra', valores: saldos(minimo) }] : []),
    ],
  });

  desenharIdades(r);
  desenharTaxas(r);
  tabela($('tabela-periodos'), colunas, periodos().map(([i, ...v]) => [i + ' anos', ...v.map(F.moeda)]), 1);
  $('apoio-outras').textContent = outras
    ? `Do patrimônio saem ${F.moeda(renda - outras)} por mês; o resto vem das outras rendas.` : '';
  form.salvarEndereco();
}

function desenharFrases(r, juntar) {
  const { ate, aporte, outras } = estado, itens = [], retirada = estado.renda - outras;
  if (r.duraAte !== null) {
    if (juntar) itens.push([`Para durar até os ${ate} anos, guarde ${F.moeda(r.aporteNecessario)} por mês`, `, em vez de ${F.moeda(aporte)}.`]);
    itens.push([`Com o plano atual, a renda possível é ${F.moeda(r.retiradaPossivel + outras)} por mês`, ` até os ${ate} anos.`]);
  } else {
    const sobra = r.linhas.at(-1).saldo;
    if (sobra >= 1) itens.push([`Aos ${ate} anos, ainda sobram ${F.moeda(sobra)}`, '.']);
    if (r.retiradaPossivel - retirada >= 1) itens.push([`A renda poderia ser de ${F.moeda(r.retiradaPossivel + outras)} por mês`, ` até os ${ate} anos.`]);
  }
  const perpetuo = A.patrimonioPerpetuo(retirada, A.taxaReal(form.taxaMensal(), estado.inflacao / 100));
  if (perpetuo === null) itens.push(['O rendimento não passa da inflação', ', então o dinheiro parado perde ou só mantém o valor.']);
  else if (r.acumulado >= perpetuo) itens.push(['O patrimônio não acaba', ': os rendimentos cobrem a renda sem mexer no principal.']);
  else itens.push([`Para viver só dos rendimentos, seriam necessários ${F.moeda(perpetuo)}`, '.']);
  frases($('frases'), itens);
}

function desenharIdades(r) {
  const opcoes = [-10, -5, 0, 5, 10].map((d) => estado.aposentar + d).filter((i) => i >= estado.idade && i < estado.ate);
  tabela($('tabela-idades'), ['Aposentar aos', 'Dinheiro dura até', 'Patrimônio na data', `Aporte para durar até os ${estado.ate}`],
    opcoes.map((i) => {
      const o = i === estado.aposentar ? r : planejar({ aposentar: i });
      return [`${i} anos${i === estado.aposentar ? ' (atual)' : ''}`, duracao(o), F.moeda(o.acumulado), aporteTexto(o)];
    }), 1);
}

function desenharTaxas(r) {
  const anual = form.taxaAnual(), delta = estado.variacao / 100;
  tabela($('tabela-taxas'), ['Juros ao ano', 'Dinheiro dura até', 'Acima da inflação', 'Patrimônio na data', 'Aporte necessário'],
    [['menos', Math.max(0, anual - delta)], ['atual', anual], ['mais', anual + delta]].map(([nome, a]) => {
      const o = a === anual ? r : planejar({ taxaMensal: anualParaMensal(a) });
      return [`${F.porcento(a)} (${nome})`, duracao(o), F.porcento((1 + a) / (1 + estado.inflacao / 100) - 1), F.moeda(o.acumulado), aporteTexto(o)];
    }), 1);
}

/** Mesmas linhas para a tela e para o CSV, em números. */
const colunas = ['Idade', 'Patrimônio', 'Aportes no ano', 'Rendimento no ano', 'Retiradas no ano'];
const periodos = () => A.porAno(atual.linhas).map((l) => [estado.idade + l.mes / 12, l.saldo, l.aporte, l.rendimento, l.retirada]);
$('baixar').addEventListener('click', () => baixarCsv('aposentadoria.csv', colunas, periodos()));

form.iniciar();
