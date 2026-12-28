/* Tela da calculadora de juros compostos: lê os campos, simula e desenha. */
import * as J from '../lib/juros-compostos.js';
import * as F from '../lib/formato.js';
import { criarGrafico } from '../lib/graficos.js';
import { anualParaMensal } from '../lib/taxas.js';
import { criarFormulario, MAX_REAIS, ERRO_REAIS } from '../lib/formulario.js';
import { $, el, tabela, frases, graficoMensal, baixarCsv, marcarDesatualizado, aoEscolher } from '../lib/tela.js';

const PRAZOS = [5, 10, 20, 30, 40];

const estado = {
  inicial: 1000, aporte: 300,
  fonte: 'taxaAno', taxa: 10, // o campo digitado manda; o outro é derivado
  prazo: 10, unidade: 'a', inflacao: null, variacao: 2, grupo: 'a',
};
let atual = null; // última simulação válida

const graficoEvolucao = criarGrafico($('grafico-evolucao'));
const graficoCenarios = criarGrafico($('grafico-cenarios'));

const form = criarFormulario(estado, calcular);
const reais = { max: MAX_REAIS, erroMax: ERRO_REAIS, moeda: true };
form.campo('inicial', { ...reais, chave: 'vi' });
form.campo('aporte', { ...reais, chave: 'am' });
form.campo('inflacao', { chave: 'inf', taxa: true, opcional: true, max: 1000, erroMax: 'Use uma inflação de até 1.000% ao ano.' });
form.campo('variacao', {
  chave: 'var', omitir: 2, taxa: true, max: 100,
  erroMax: 'Use uma diferença de até 100 pontos.', erroZero: 'Use uma diferença maior que zero.',
});

function calcular() {
  const invalido = form.temErro();
  marcarDesatualizado(invalido);
  if (invalido) return;

  const { inicial, aporte } = estado, n = form.meses(), base = { inicial, aporte, meses: n };
  const linhas = J.simular({ ...base, taxaMensal: form.taxaMensal() });
  const anual = form.taxaAnual(), delta = estado.variacao / 100;
  const cenarios = [
    { nome: 'Taxa maior', anual: anual + delta, classe: 's-neutra' },
    { nome: 'Sua taxa', anual, classe: 's-destaque', linhas },
    { nome: 'Taxa menor', anual: Math.max(0, anual - delta), classe: 's-apagada' },
  ];
  for (const c of cenarios) c.linhas ??= J.simular({ ...base, taxaMensal: anualParaMensal(c.anual) });
  atual = { linhas, cenarios, n };

  const fim = linhas[n];
  $('rotulo-final').textContent = 'Valor final após ' + F.prazo(n);
  $('final').textContent = F.moeda(fim.saldo);
  $('investido').textContent = F.moeda(fim.investido);
  $('juros').textContent = F.moeda(fim.juros);
  $('bloco-hoje').hidden = estado.inflacao === null;
  if (estado.inflacao !== null) $('hoje').textContent = F.moeda(J.valorDeHoje(fim.saldo, estado.inflacao / 100, n));

  desenharMarcos(linhas, aporte);
  graficoEvolucao({
    ...graficoMensal, empilhado: true, nomeTotal: 'Saldo',
    rotulo: `Evolução do saldo em ${F.prazo(n)}: ${F.moeda(fim.investido)} investidos e ${F.moeda(fim.juros)} em juros. Use as setas para percorrer os meses.`,
    series: [
      { nome: 'Investido', valores: linhas.map((l) => l.investido), classe: 's-neutra' },
      { nome: 'Juros', valores: linhas.map((l) => l.juros), classe: 's-destaque' },
    ],
  });
  graficoCenarios({
    ...graficoMensal,
    rotulo: 'Saldo em três cenários de taxa: ' + cenarios.map((c) => `${c.nome}, ${F.moeda(c.linhas[n].saldo)}`).join('; ') + '. Use as setas para percorrer os meses.',
    series: cenarios.map((c) => ({ nome: c.nome, valores: c.linhas.map((l) => l.saldo), classe: c.classe })),
  });

  const diferenca = (v) => (Math.abs(v) < 0.005 ? '–' : (v > 0 ? '+' : '−') + F.moeda(Math.abs(v)));
  tabela($('tabela-cenarios'), ['Cenário', 'Valor final', 'Diferença', 'Ao ano', 'Ao mês'],
    cenarios.map((c) => [c.nome, F.moeda(c.linhas[n].saldo), diferenca(c.linhas[n].saldo - fim.saldo),
      F.porcento(c.anual), F.porcento(anualParaMensal(c.anual), 4)]), 1);

  const longa = J.simular({ inicial, aporte, taxaMensal: form.taxaMensal(), meses: PRAZOS.at(-1) * 12 });
  tabela($('tabela-prazos'), ['Prazo', 'Saldo', 'Investido', 'Juros', 'Parte em juros', ''],
    PRAZOS.map((a) => {
      const l = longa[a * 12], parte = l.saldo > 0 ? l.juros / l.saldo : 0;
      const barra = el('div', null, 'barra');
      barra.setAttribute('aria-hidden', 'true');
      for (const f of [1 - parte, parte]) {
        const i = el('i');
        i.style.flex = `${f} 0 0`;
        if (f > 0.001) barra.append(i);
      }
      return [a + ' anos', F.moeda(l.saldo), F.moeda(l.investido), F.moeda(l.juros), F.porcento(parte, 0), barra];
    }), 1);

  desenharPeriodos();
  form.salvarEndereco();
}

function desenharMarcos(linhas, aporte) {
  const itens = [];
  const a = J.mesJurosSuperamAporte(linhas, aporte), b = J.mesJurosSuperamInvestido(linhas);
  if (a) itens.push(['Após ' + F.prazo(a), ', os juros de um mês passam o seu aporte mensal.']);
  if (b) itens.push(['Após ' + F.prazo(b), ', os juros acumulados passam tudo o que você investiu.']);
  frases($('marcos'), itens);
}

/** Mesmas linhas para a tela e para o CSV, em números. */
function periodos() {
  const { linhas, cenarios } = atual;
  const grupo = estado.grupo === 'a' ? J.porAno(linhas) : linhas.slice(1).map((l) => ({ ...l, jurosPeriodo: l.jurosMes }));
  return grupo.map((l) => [l.mes, l.saldo, l.investido, l.jurosPeriodo, l.juros, cenarios[2].linhas[l.mes].saldo, cenarios[0].linhas[l.mes].saldo]);
}
const colunasPeriodo = () => ['Prazo', 'Saldo', 'Total investido', estado.grupo === 'a' ? 'Juros no ano' : 'Juros no mês',
  'Juros acumulados', 'Saldo, taxa menor', 'Saldo, taxa maior'];

function desenharPeriodos() {
  tabela($('tabela-periodos'), colunasPeriodo(),
    periodos().map(([mes, ...v]) => [estado.grupo === 'a' ? F.prazo(mes) : 'Mês ' + mes, ...v.map(F.moeda)]), 1);
}

aoEscolher('grupo', (v) => { estado.grupo = v; if (atual) desenharPeriodos(); });
$('baixar').addEventListener('click', () =>
  baixarCsv('juros-compostos.csv', ['Mês', ...colunasPeriodo().slice(1)], periodos()));

form.iniciar();
