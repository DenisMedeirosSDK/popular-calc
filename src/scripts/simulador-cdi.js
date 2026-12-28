/* Tela do simulador do CDI: lê os campos, compara as opções e desenha. */
import * as C from '../lib/cdi.js';
import * as F from '../lib/formato.js';
import taxas from '../data/taxas-mercado.json';
import { criarGrafico } from '../lib/graficos.js';
import { criarFormulario, MAX_REAIS, ERRO_REAIS } from '../lib/formulario.js';
import { $, tabela, frases, graficoMensal, baixarCsv, marcarDesatualizado, aoEscolher } from '../lib/tela.js';

const PRAZOS = [6, 12, 24, 36, 60];
const MINIMO_LETRAS = 6; // meses
const OPCOES = [
  { id: 'cdb', nome: 'CDB', classe: 's-destaque' },
  { id: 'lci', nome: 'LCI ou LCA', classe: 's-azul' },
  { id: 'poupanca', nome: 'Poupança', classe: 's-neutra' },
];
const SELIC_MENOS_CDI = taxas.selicMeta.valor - taxas.cdi.valor;

const estado = {
  inicial: 10000, aporte: 500, prazo: 2, unidade: 'a', cdb: 100, lci: 90, emissao: 'nova',
  cdi: taxas.cdi.valor, variacao: 2, grupo: 'a',
};
let atual = null; // última simulação válida

const grafico = criarGrafico($('grafico-liquido'));
const form = criarFormulario(estado, calcular, { escolhas: { emissao: ['nova', 'antiga'] } });
const reais = { max: MAX_REAIS, erroMax: ERRO_REAIS, moeda: true };
const percentual = { taxa: true, max: 300, erroMax: 'Use até 300% do CDI.', erroZero: 'Use um percentual maior que zero.' };
form.campo('inicial', { ...reais, chave: 'vi' });
form.campo('aporte', { ...reais, chave: 'am' });
form.campo('cdb', { ...percentual, chave: 'cdb' });
form.campo('lci', { ...percentual, chave: 'lci' });
form.campo('cdi', { taxa: true, max: 100, chave: 'cdi', erroMax: 'Use um CDI de até 100% ao ano.', erroZero: 'Use um CDI maior que zero.' });
form.campo('variacao', {
  chave: 'var', omitir: 2, taxa: true, max: 100,
  erroMax: 'Use uma diferença de até 100 pontos.', erroZero: 'Use uma diferença maior que zero.',
});

/** Reais sem o "R$", para as tabelas caberem no celular; o cabeçalho informa a unidade. */
const valor = (v) => (v >= 1e12 ? F.moeda(v) : F.decimal2(v));
const inteiro = (v) => (v >= 1000 && v < 1e12 ? F.numero(v, 0) : valor(v));

/** cdi em pontos percentuais, como no campo. */
const dados = (cdi) => ({
  inicial: estado.inicial, aporte: estado.aporte, meses: form.meses(),
  cdi: cdi / 100, selic: (cdi + SELIC_MENOS_CDI) / 100, tr: taxas.tr.valor / 100,
  cdb: estado.cdb / 100, lci: estado.lci / 100, letrasAntigas: estado.emissao === 'antiga',
});
const simular = (cdi) => C.simular(dados(cdi));

function calcular() {
  const invalido = form.temErro();
  marcarDesatualizado(invalido);
  if (invalido) return;

  const n = form.meses(), r = simular(estado.cdi);
  atual = { r, n };
  // Uma LCI ou LCA antiga pode já ter passado da carência; os aportes novos, não.
  const semLetras = n < MINIMO_LETRAS && (estado.emissao === 'nova' || estado.aporte > 0);
  const investido = r.cdb.investido[n], liquido = (o) => r[o.id].liquido[n];
  const validas = OPCOES.filter((o) => !(semLetras && o.id === 'lci')).sort((a, b) => liquido(b) - liquido(a));
  const melhor = validas[0], empate = liquido(melhor) - liquido(validas[1]) < 0.005;
  const bruto = r[melhor.id].bruto[n];

  $('rotulo-final').textContent = (empate ? 'Empate' : melhor.nome + ' rende mais') + ' em ' + F.prazo(n);
  $('final').textContent = F.moeda(liquido(melhor));
  $('investido').textContent = F.moeda(investido);
  $('rendimento').textContent = F.moeda(liquido(melhor) - investido);
  $('imposto').textContent = F.moeda(bruto - liquido(melhor));

  tabela($('tabela-opcoes'), ['Opção', 'Valor líquido (R$)', 'Rendimento bruto (R$)', 'Imposto (R$)'],
    OPCOES.map((o) => !validas.includes(o) ? [o.nome, '–', '–', '–'] : [o.nome, valor(liquido(o)), valor(r[o.id].bruto[n] - investido), valor(r[o.id].bruto[n] - liquido(o))]), 1);
  desenharMarcos(n, semLetras, melhor, liquido(melhor) - liquido(OPCOES[2]));

  // Só o rendimento: com o valor investido junto, as linhas ficariam coladas.
  const ganhos = (o) => r[o.id].liquido.map((v, i) => Math.max(0, v - r.cdb.investido[i]));
  grafico({
    ...graficoMensal,
    rotulo: `Rendimento líquido após ${F.prazo(n)}: ${OPCOES.map((o) => `${o.nome}, ${F.moeda(ganhos(o)[n])}`).join('; ')}. Use as setas para percorrer os meses.`,
    series: OPCOES.map((o) => ({ nome: o.nome, valores: ganhos(o), classe: o.classe })),
  });

  const cenarios = [estado.cdi + estado.variacao, estado.cdi, Math.max(0, estado.cdi - estado.variacao)];
  tabela($('tabela-cenarios'), ['CDI ao ano', ...OPCOES.map((o) => o.nome)], cenarios.map((cdi, i) => {
    const s = simular(cdi);
    return [F.numero(cdi, 2) + '%' + (i === 1 ? ' (seu)' : ''), ...OPCOES.map((o) => inteiro(s[o.id].liquido[n]))];
  }));

  $('rotulo-empate').textContent = `CDB que empata com LCI ou LCA de ${F.numero(estado.lci, 2)}% do CDI`;
  tabela($('tabela-empate'), ['Prazo', 'Emitida a partir de 2027', 'Emitida até 2026', 'Imposto do CDB'],
    PRAZOS.map((m) => [F.prazo(m), F.porcento(equivalente(m, false), 1), F.porcento(equivalente(m, true), 1), F.porcento(C.irCdb(m), 1)]), 1);

  desenharPeriodos();
  form.salvarEndereco();
}

const equivalente = (meses, isenta) => C.cdbEquivalente({ cdi: estado.cdi / 100, lci: estado.lci / 100, meses, isenta });

function desenharMarcos(n, semLetras, melhor, sobrePoupanca) {
  const itens = [];
  if (semLetras) itens.push(['LCI e LCA ficam fora da disputa', `: o prazo mínimo delas é de ${MINIMO_LETRAS} meses.`]);
  else if (estado.inicial + estado.aporte * (n - 1) > 0) itens.push([`Um CDB de ${F.porcento(C.cdbQueEmpata(dados(estado.cdi)), 1)} do CDI`,
    ` empata com a LCI ou LCA de ${F.numero(estado.lci, 2)}% nesta simulação.`]);
  if (melhor.id !== 'poupanca' && sobrePoupanca >= 0.005) itens.push([F.moeda(sobrePoupanca) + ' a mais', ` que a poupança no mesmo prazo, escolhendo ${melhor.nome}.`]);
  frases($('marcos'), itens);
}

/** Mesmas linhas para a tela e para o CSV, em números. */
function periodos() {
  const { r, n } = atual, linhas = [];
  for (let m = 1; m <= n; m++)
    if (estado.grupo === 'm' || m % 12 === 0 || m === n) linhas.push([m, r.cdb.investido[m], ...OPCOES.map((o) => r[o.id].liquido[m])]);
  return linhas;
}
const colunas = ['Investido', 'CDB', 'LCI ou LCA', 'Poupança'];

function desenharPeriodos() {
  tabela($('tabela-periodos'), ['Prazo', ...colunas],
    periodos().map(([mes, ...v]) => [estado.grupo === 'a' ? F.prazo(mes) : 'Mês ' + mes, ...v.map(inteiro)]));
}

aoEscolher('grupo', (v) => { estado.grupo = v; if (atual) desenharPeriodos(); });
$('baixar').addEventListener('click', () => baixarCsv('simulador-cdi.csv', ['Mês', ...colunas], periodos()));

form.iniciar();
