/* Tela do conversor de taxas. */
import * as C from '../lib/conversor.js';
import * as F from '../lib/formato.js';
import { criarGrafico } from '../lib/graficos.js';
import { criarFormulario } from '../lib/formulario.js';
import { $, tabela, frases, graficoMensal, marcarDesatualizado } from '../lib/tela.js';

const NOMES = { dia: 'dia', mes: 'mês', bimestre: 'bimestre', trimestre: 'trimestre', semestre: 'semestre', ano: 'ano' };
const ADJETIVOS = { dia: 'Diária', mes: 'Mensal', bimestre: 'Bimestral', trimestre: 'Trimestral', semestre: 'Semestral', ano: 'Anual' };
const MESES_GRAFICO = 60, MAX_ANUAL = 1000; // 100.000% ao ano

const estado = { taxa: 1, de: 'mes', para: 'ano', tipo: 'efetiva', capitalizacao: 'mes', base: '365' };
const grafico = criarGrafico($('grafico-taxa'));

const padraoPrimeiro = (padrao) => [padrao, ...C.PERIODOS.filter((p) => p !== padrao)];
const form = criarFormulario(estado, calcular, {
  escolhas: {
    tipo: ['efetiva', 'nominal'], de: padraoPrimeiro('mes'), para: padraoPrimeiro('ano'),
    capitalizacao: padraoPrimeiro('mes'), base: ['365', '360', '252'],
  },
});

/** Taxa efetiva em um período, a partir do que está no formulário. */
const efetiva = (para, mudancas = {}) =>
  C.converter({ ...estado, taxa: estado.taxa / 100, base: Number(estado.base), para, ...mudancas });

form.campo('taxa', {
  chave: 't', taxa: true, max: 1e7, erroMax: 'Esta taxa é alta demais.',
  validar: (v) => (efetiva('ano', { taxa: v / 100 }) > MAX_ANUAL ? 'Passa de 100.000% ao ano. Confira o período escolhido.' : ''),
});

function calcular() {
  const nominal = estado.tipo === 'nominal';
  $('bloco-capitalizacao').hidden = !nominal;
  const invalido = form.temErro();
  marcarDesatualizado(invalido);
  if (invalido) return;

  const { de, para, capitalizacao } = estado, base = Number(estado.base), taxa = estado.taxa / 100;
  const simples = (p) => C.proporcional(taxa, de, p, base);

  $('rotulo-principal').textContent = `Taxa efetiva ao ${NOMES[para]}`;
  $('principal').textContent = F.taxa(efetiva(para));
  $('frase').textContent = nominal
    ? `${F.taxa(taxa)} ao ${NOMES[de]}, com capitalização ${ADJETIVOS[capitalizacao].toLowerCase()}, rende ${F.taxa(efetiva(para))} ao ${NOMES[para]}.`
    : `${F.taxa(taxa)} ao ${NOMES[de]} equivale a ${F.taxa(efetiva(para))} ao ${NOMES[para]}.`;

  const itens = [];
  if (nominal) itens.push([`A cada ${NOMES[capitalizacao]}, o contrato aplica ${F.taxa(simples(capitalizacao))}`, '. Os juros seguintes incidem sobre o valor já corrigido.']);
  if (de !== para && taxa > 0) {
    const conta = C.vezesPorAno(de, base) > C.vezesPorAno(para, base) ? 'multiplicar' : 'dividir';
    itens.push([`Só ${conta} daria ${F.taxa(simples(para))}`, ', porque essa conta ignora os juros sobre juros.']);
  }
  frases($('frases'), itens);

  tabela($('tabela-taxas'), ['Período', 'Taxa efetiva', 'Só multiplicando ou dividindo'],
    C.PERIODOS.map((p) => [`Ao ${NOMES[p]}${p === de ? ' (informado)' : ''}`, F.taxa(efetiva(p)), F.taxa(simples(p))]), 1);

  const anual = efetiva('ano'), anualSimples = simples('ano');
  const mensal = Array.from({ length: MESES_GRAFICO + 1 }, (_, m) => m / 12);
  const compostos = mensal.map((a) => Math.expm1(Math.log1p(anual) * a) * 100), lineares = mensal.map((a) => anualSimples * a * 100);
  grafico({
    ...graficoMensal, formatoY: (v) => F.taxa(v / 100), formatoYCurto: F.porcentoCurto,
    rotulo: `Taxa acumulada em 5 anos: ${F.taxa(compostos.at(-1) / 100)} com juros sobre juros e ${F.taxa(lineares.at(-1) / 100)} sem. Use as setas para percorrer os meses.`,
    series: [
      { nome: 'Efetiva', classe: 's-destaque', valores: compostos },
      { nome: 'Sem compor', classe: 's-neutra', valores: lineares },
    ],
  });

  $('apoio-capitalizacao').textContent =
    `Veja uma taxa nominal de ${F.taxa(anualSimples)} ao ano em cada capitalização. Quanto mais vezes os juros entram na conta, maior a taxa efetiva.`;
  tabela($('tabela-capitalizacao'), ['Capitalização', 'Efetiva ao ano', 'Aplicada a cada período'],
    [...C.PERIODOS].reverse().map((c) => [
      ADJETIVOS[c] + (nominal && c === capitalizacao ? ' (atual)' : ''),
      F.taxa(C.converter({ taxa: anualSimples, de: 'ano', para: 'ano', base, tipo: 'nominal', capitalizacao: c })),
      F.taxa(simples(c)),
    ]), 1);

  form.salvarEndereco();
}

form.iniciar();
