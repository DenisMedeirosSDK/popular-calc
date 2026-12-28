/* Tela da calculadora de meta financeira. Dois modos: descobrir o aporte ou descobrir o tempo. */
import * as M from '../lib/meta.js';
import { simular, porAno } from '../lib/juros-compostos.js';
import { anualParaMensal } from '../lib/taxas.js';
import * as F from '../lib/formato.js';
import { criarGrafico } from '../lib/graficos.js';
import { criarFormulario, MAX_REAIS, ERRO_REAIS } from '../lib/formulario.js';
import { $, el, tabela, frases, graficoMensal, baixarCsv, marcarDesatualizado, aoEscolher } from '../lib/tela.js';

const estado = {
  meta: 50000, inicial: 5000, aporte: 600, modo: 'aporte',
  fonte: 'taxaAno', taxa: 10, prazo: 5, unidade: 'a', inflacao: null, variacao: 2, grupo: 'a',
};
let atual = null; // última simulação válida

const grafico = criarGrafico($('grafico-meta'));
const form = criarFormulario(estado, calcular, { escolhas: { modo: ['aporte', 'tempo'] } });
const reais = { max: MAX_REAIS, erroMax: ERRO_REAIS, moeda: true };
form.campo('meta', { ...reais, chave: 'mt', erroZero: 'Informe o valor da meta.', reler: ['inicial'] });
form.campo('inicial', {
  ...reais, chave: 'vi',
  validar: (v) => (v >= estado.meta ? 'O valor guardado já alcança a meta.' : ''),
});
form.campo('aporte', { ...reais, chave: 'am' });
form.campo('inflacao', { chave: 'inf', taxa: true, opcional: true, max: 1000, erroMax: 'Use uma inflação de até 1.000% ao ano.' });
form.campo('variacao', {
  chave: 'var', omitir: 2, taxa: true, max: 100,
  erroMax: 'Use uma diferença de até 100 pontos.', erroZero: 'Use uma diferença maior que zero.',
});

const MAIS_QUE_O_LIMITE = `Mais de ${F.prazo(M.MAX_MESES)}`;
const tempo = (n) => (n === null ? MAIS_QUE_O_LIMITE : F.prazo(n));

/** Resolve a meta mudando o que for passado: { taxaMensal, meses, aporte }. */
function resolver(mudancas = {}) {
  const p = {
    meta: estado.meta, inicial: estado.inicial, inflacaoAnual: (estado.inflacao ?? 0) / 100,
    taxaMensal: form.taxaMensal(), meses: form.meses(), aporte: estado.aporte, ...mudancas,
  };
  if (estado.modo === 'aporte') p.aporte = M.aporteNecessario(p);
  else p.meses = M.tempoNecessario(p);
  const linhas = simular({ ...p, meses: p.meses ?? M.MAX_MESES });
  return { ...p, linhas, fim: linhas.at(-1) };
}

function calcular() {
  const porAporte = estado.modo === 'aporte';
  $('bloco-prazo').hidden = !porAporte;
  $('bloco-aporte').hidden = porAporte;
  const invalido = form.temErro();
  marcarDesatualizado(invalido);
  if (invalido) return;

  const r = atual = resolver(), n = r.linhas.length - 1;
  const alvo = r.linhas.map((l) => M.metaCorrigida(r.meta, r.inflacaoAnual, l.mes));
  r.alvo = alvo;

  $('rotulo-principal').textContent = porAporte ? `Guarde por mês, durante ${F.prazo(n)}` : 'Tempo até a meta';
  $('principal').textContent = porAporte ? F.moeda(r.aporte) : tempo(r.meses);
  $('investido').textContent = F.moeda(r.fim.investido);
  $('juros').textContent = F.moeda(r.fim.juros);
  $('bloco-corrigida').hidden = estado.inflacao === null;
  $('corrigida').textContent = F.moeda(alvo[n]);
  desenharFrases(r);

  grafico({
    ...graficoMensal, empilhado: true, nomeTotal: 'Saldo',
    rotulo: `Saldo em ${F.prazo(n)}: ${F.moeda(r.fim.saldo)}, para uma meta de ${F.moeda(alvo[n])}. Use as setas para percorrer os meses.`,
    referencia: { nome: 'Meta', valores: alvo },
    series: [
      { nome: 'Investido', valores: r.linhas.map((l) => l.investido), classe: 's-neutra' },
      { nome: 'Juros', valores: r.linhas.map((l) => l.juros), classe: 's-destaque' },
    ],
  });

  desenharAlternativas(r);
  desenharTaxas(r);
  desenharPeriodos();
  form.salvarEndereco();
}

function desenharFrases(r) {
  const itens = [];
  if (estado.modo === 'aporte') {
    if (r.aporte === 0) {
      itens.push(['Você não precisa guardar mais nada', `: o que já tem alcança a meta em ${tempo(M.tempoNecessario({ ...r, aporte: 0 }))}.`]);
    } else {
      const semJuros = M.aporteNecessario({ ...r, taxaMensal: 0 });
      if (semJuros - r.aporte >= 0.005)
        itens.push([`Os juros poupam ${F.moeda(semJuros - r.aporte)} por mês`, `. Sem render nada, seriam ${F.moeda(semJuros)}.`]);
    }
  } else if (r.meses === null) {
    itens.push(['Com este aporte, a meta fica longe demais', `. Em ${F.prazo(M.MAX_MESES)}, você teria ${F.moeda(r.fim.saldo)}. Aumente o aporte ou reduza a meta.`]);
  } else {
    const semJuros = M.tempoNecessario({ ...r, taxaMensal: 0 });
    if (semJuros === null) itens.push(['Os juros fazem a diferença', `: sem render nada, levaria mais de ${F.prazo(M.MAX_MESES)}.`]);
    else if (semJuros > r.meses) itens.push([`Os juros adiantam a meta em ${F.prazo(semJuros - r.meses)}`, `. Sem render nada, levaria ${F.prazo(semJuros)}.`]);
  }
  frases($('frases'), itens);
}

/** Totais de uma alternativa; sem valores quando a meta não é alcançada. */
const totais = (r) => (r.meses === null ? ['–', '–'] : [F.moeda(r.fim.investido), F.moeda(r.fim.juros)]);

function desenharAlternativas(r) {
  const porAporte = estado.modo === 'aporte';
  $('titulo-alternativas').textContent = porAporte ? 'E se o prazo mudar?' : 'E se o aporte mudar?';
  $('apoio-alternativas').textContent = porAporte
    ? 'Mais tempo pede menos por mês, porque há mais aportes e os juros trabalham por mais tempo.'
    : 'Veja quanto o tempo encurta quando você guarda mais, e quanto aumenta quando guarda menos.';
  $('rotulo-alternativas').textContent = porAporte ? 'Aporte necessário por prazo' : 'Tempo necessário por aporte';

  const centavos = (v) => Math.round(v * 100) / 100;
  const opcoes = porAporte
    ? M.alternativas(r.meses, Math.round, M.MAX_MESES).map((meses) => resolver({ meses }))
    : M.alternativas(r.aporte, centavos, MAX_REAIS).map((aporte) => resolver({ aporte }));
  const medida = (o) => (porAporte ? o.aporte : o.meses ?? M.MAX_MESES);
  const maior = Math.max(...opcoes.map(medida), 0);

  tabela($('tabela-alternativas'),
    porAporte ? ['Prazo', 'Guardar por mês', '', 'Total investido', 'Total em juros'] : ['Aporte por mês', 'Tempo', '', 'Total investido', 'Total em juros'],
    opcoes.map((o) => {
      const escolhida = porAporte ? o.meses === r.meses : o.aporte === r.aporte;
      const barra = el('div', null, 'barra unica' + (escolhida ? ' escolhida' : ''));
      barra.setAttribute('aria-hidden', 'true');
      barra.append(el('i'));
      barra.firstChild.style.width = (maior ? (medida(o) / maior) * 100 : 0) + '%';
      const nome = porAporte ? F.prazo(o.meses) : F.moeda(o.aporte);
      return [nome + (escolhida ? ' (atual)' : ''), porAporte ? F.moeda(o.aporte) : tempo(o.meses), barra, ...totais(o)];
    }), 1);
  $('tabela-alternativas').hidden = !opcoes.length;
}

function desenharTaxas(r) {
  const anual = form.taxaAnual(), delta = estado.variacao / 100;
  tabela($('tabela-taxas'), ['Cenário', estado.modo === 'aporte' ? 'Guardar por mês' : 'Tempo', 'Ao ano', 'Total investido', 'Total em juros'],
    [['Rende menos', Math.max(0, anual - delta)], ['Sua taxa', anual], ['Rende mais', anual + delta]].map(([nome, a]) => {
      const o = a === anual ? r : resolver({ taxaMensal: anualParaMensal(a) });
      return [nome, estado.modo === 'aporte' ? F.moeda(o.aporte) : tempo(o.meses), F.porcento(a), ...totais(o)];
    }), 1);
}

/** Mesmas linhas para a tela e para o CSV, em números. */
function periodos() {
  const { linhas, alvo } = atual;
  const grupo = estado.grupo === 'a' ? porAno(linhas) : linhas.slice(1).map((l) => ({ ...l, jurosPeriodo: l.jurosMes }));
  return grupo.map((l) => [l.mes, l.saldo, Math.max(0, alvo[l.mes] - l.saldo), l.investido, l.jurosPeriodo, l.juros]);
}
const colunas = () => ['Prazo', 'Saldo', 'Falta para a meta', 'Total investido', estado.grupo === 'a' ? 'Juros no ano' : 'Juros no mês', 'Juros acumulados'];

function desenharPeriodos() {
  tabela($('tabela-periodos'), colunas(),
    periodos().map(([mes, ...v]) => [estado.grupo === 'a' ? F.prazo(mes) : 'Mês ' + mes, ...v.map(F.moeda)]), 1);
}

aoEscolher('grupo', (v) => { estado.grupo = v; if (atual) desenharPeriodos(); });
$('baixar').addEventListener('click', () => baixarCsv('meta-financeira.csv', ['Mês', ...colunas().slice(1)], periodos()));

form.iniciar();
